<script setup>
import { computed, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { ElMessage, ElMessageBox } from 'element-plus'
import { useBlogStore } from '../stores/blog'
import { useUserStore } from '../stores/user'
import { initials, relativeTime, toneFor } from '../utils/format'

const props = defineProps({ articleId: { type: [String, Number], required: true } })

const blog = useBlogStore()
const user = useUserStore()
const route = useRoute()
const router = useRouter()
const draft = ref('')
const submitting = ref(false)

const comments = computed(() => blog.commentsFor(props.articleId))
const nickname = computed(() => user.user?.nickname || user.user?.username || '')

function canDelete(comment) {
  return user.isLoggedIn && (user.isAdmin || comment.username === user.user?.username)
}

function goLogin() {
  router.push({ path: '/login', query: { redirect: route.fullPath } })
}

function submit() {
  if (!user.isLoggedIn) {
    goLogin()
    return
  }
  const text = draft.value.trim()
  if (!text) {
    ElMessage.warning('先写点评论内容吧')
    return
  }
  submitting.value = true
  try {
    blog.addComment(props.articleId, user.user, text)
    draft.value = ''
    ElMessage.success('评论已发布')
  } catch (error) {
    ElMessage.error(error.message)
  } finally {
    submitting.value = false
  }
}

async function remove(comment) {
  try {
    await ElMessageBox.confirm('确定删除这条评论吗？', '删除评论', {
      type: 'warning',
      confirmButtonText: '删除',
      cancelButtonText: '再想想'
    })
    blog.deleteComment(comment.id)
    ElMessage.success('评论已删除')
  } catch { /* 用户取消 */ }
}
</script>

<template>
  <section class="comments panel">
    <div class="comments-head">
      <h3>评论区</h3>
      <span class="count">{{ comments.length }} 条讨论</span>
    </div>

    <div v-if="user.isLoggedIn" class="comment-form">
      <div class="form-avatar" :style="{ background: toneFor(nickname, 25) }">{{ initials(nickname) }}</div>
      <div class="form-main">
        <el-input
          v-model="draft"
          type="textarea"
          :rows="3"
          maxlength="500"
          show-word-limit
          resize="none"
          placeholder="写下你的想法，友善交流～（支持纯文本）"
        />
        <div class="form-foot">
          <span>以 <strong>{{ nickname }}</strong> 的身份发表</span>
          <el-button type="primary" :loading="submitting" @click="submit">发表评论</el-button>
        </div>
      </div>
    </div>
    <div v-else class="login-prompt">
      <span>登录后即可参与讨论，留下你的想法。</span>
      <el-button type="primary" round @click="goLogin">登录后评论</el-button>
    </div>

    <div v-if="comments.length" class="comment-list">
      <article v-for="comment in comments" :key="comment.id" class="comment-item">
        <div class="avatar" :style="{ background: toneFor(comment.nickname, 32) }">{{ initials(comment.nickname) }}</div>
        <div class="comment-body">
          <div class="comment-top">
            <strong>{{ comment.nickname }}</strong>
            <span class="role" :class="{ admin: comment.username === 'admin' }">{{ comment.username === 'admin' ? '站长' : '读者' }}</span>
            <span class="time">{{ relativeTime(comment.createdAt) }}</span>
            <button v-if="canDelete(comment)" class="delete" type="button" @click="remove(comment)">删除</button>
          </div>
          <p>{{ comment.content }}</p>
        </div>
      </article>
    </div>
    <div v-else class="empty">
      <div class="empty-icon">“</div>
      <p>还没有评论，来写第一条吧。</p>
    </div>
  </section>
</template>

<style scoped>
.comments { margin-top: 22px; }
.comments-head { display: flex; align-items: baseline; gap: 10px; margin-bottom: 18px; }
.comments-head h3 { margin: 0; font-family: var(--font-serif); font-size: 22px; font-weight: 800; }
.comments-head .count { font-size: 13px; color: var(--muted); }

.comment-form { display: flex; gap: 12px; padding-bottom: 22px; border-bottom: 1px solid var(--line); }
.form-avatar,
.avatar {
  flex-shrink: 0;
  display: grid;
  place-items: center;
  border-radius: 50%;
  color: #fff;
  font-weight: 700;
}
.form-avatar { width: 38px; height: 38px; font-size: 15px; }
.form-main { flex: 1; min-width: 0; }
.form-foot { display: flex; align-items: center; justify-content: space-between; gap: 12px; flex-wrap: wrap; margin-top: 10px; font-size: 12.5px; color: var(--muted); }
.form-foot strong { color: var(--ink-soft); }

.login-prompt {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 14px;
  flex-wrap: wrap;
  padding: 16px 18px;
  margin-bottom: 20px;
  border-radius: 14px;
  border: 1px dashed var(--line-strong);
  background: var(--surface-2);
  color: var(--muted);
  font-size: 14px;
}

.comment-list { display: flex; flex-direction: column; }
.comment-item { display: flex; gap: 12px; padding: 18px 0; border-bottom: 1px solid var(--line); }
.comment-item:last-child { border-bottom: 0; padding-bottom: 4px; }
.avatar { width: 38px; height: 38px; font-size: 15px; margin-top: 2px; }
.comment-body { flex: 1; min-width: 0; }
.comment-top { display: flex; align-items: center; gap: 8px; flex-wrap: wrap; font-size: 13px; }
.comment-top strong { font-size: 14px; color: var(--ink); }
.role { padding: 1px 7px; border-radius: 999px; background: var(--surface-2); border: 1px solid var(--line); color: var(--muted); font-size: 11px; }
.role.admin { color: var(--accent-strong); background: var(--accent-soft); border-color: transparent; }
.time { color: var(--muted); font-size: 12px; }
.delete {
  margin-left: auto;
  border: 0;
  background: transparent;
  color: var(--muted);
  font-size: 12px;
  cursor: pointer;
  padding: 2px 4px;
  transition: color 0.2s ease;
}
.delete:hover { color: var(--danger); }
.comment-body p { margin: 7px 0 0; color: var(--ink-soft); font-size: 14.5px; line-height: 1.8; white-space: pre-wrap; overflow-wrap: anywhere; }

.empty { text-align: center; padding: 22px 0 12px; color: var(--muted); font-size: 14px; }
.empty-icon { font-family: var(--font-serif); font-size: 42px; line-height: 1; color: var(--line-strong); margin-bottom: 8px; }
.empty p { margin: 0; }

@media (max-width: 600px) {
  .comment-form { gap: 8px; }
  .form-avatar { display: none; }
}
</style>
