<script setup>
import { computed, reactive, ref, watchEffect } from 'vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import { useBlogStore } from '../stores/blog'
import { useUserStore } from '../stores/user'
import { formatDate, initials, isEmail, relativeTime, toneFor } from '../utils/format'

const blog = useBlogStore()
const user = useUserStore()
const activeTab = ref('profile')
const form = reactive({ nickname: '', email: '', bio: '' })

watchEffect(() => {
  if (!user.user) return
  form.nickname = user.user.nickname || ''
  form.email = user.user.email || ''
  form.bio = user.user.bio || ''
})

const username = computed(() => user.user?.username || '')
const nickname = computed(() => user.user?.nickname || username.value)
const avatarStyle = computed(() => ({ background: toneFor(nickname.value, 25) }))
const avatarText = computed(() => initials(nickname.value))

const favorites = computed(() => blog.favoriteIds(username.value).map(id => blog.getPublished(id)).filter(Boolean))
const myComments = computed(() =>
  [...blog.comments]
    .filter(item => item.username === username.value)
    .sort((a, b) => String(b.createdAt).localeCompare(String(a.createdAt)))
)
const likedCount = computed(() =>
  blog.publishedArticles.filter(item => (item.likedBy || []).includes(username.value)).length
)

function saveProfile() {
  const name = form.nickname.trim()
  if (!name) return ElMessage.warning('昵称不能为空')
  if (name.length > 20) return ElMessage.warning('昵称不能超过 20 个字符')
  if (form.email.trim() && !isEmail(form.email)) return ElMessage.warning('邮箱格式不正确')
  user.updateProfile({ nickname: name, email: form.email.trim(), bio: form.bio.trim() })
  ElMessage.success('个人资料已保存')
}

function removeFavorite(item) {
  blog.toggleFavorite(item.id, username.value)
  ElMessage.success('已取消收藏')
}

async function removeComment(comment) {
  try {
    await ElMessageBox.confirm('确定删除这条评论吗？', '删除评论', {
      type: 'warning',
      confirmButtonText: '删除',
      cancelButtonText: '取消'
    })
    blog.deleteComment(comment.id)
    ElMessage.success('评论已删除')
  } catch { /* 用户取消 */ }
}

function articleTitle(id) {
  return blog.getArticle(id)?.title || '文章已删除'
}
</script>

<template>
  <div class="page profile-page">
    <section class="profile-hero panel">
      <div class="avatar" :style="avatarStyle">{{ avatarText }}</div>
      <div class="who">
        <div class="name-row">
          <h1>{{ nickname }}</h1>
          <span class="role" :class="{ admin: user.isAdmin }">{{ user.isAdmin ? '管理员' : '普通用户' }}</span>
        </div>
        <p class="username">@{{ username }}<span v-if="user.user?.joinedAt"> · {{ formatDate(user.user.joinedAt) }} 加入</span></p>
        <p class="bio">{{ user.user?.bio || '这个人很神秘，还没有写下个人简介。' }}</p>
      </div>
      <div class="profile-stats">
        <div><strong>{{ favorites.length }}</strong><span>收藏</span></div>
        <div><strong>{{ likedCount }}</strong><span>点赞</span></div>
        <div><strong>{{ myComments.length }}</strong><span>评论</span></div>
      </div>
    </section>

    <section class="profile-body panel">
      <el-tabs v-model="activeTab">
        <el-tab-pane label="资料设置" name="profile">
          <el-form :model="form" label-position="top" class="profile-form">
            <div class="form-grid">
              <el-form-item label="用户名">
                <el-input :model-value="username" disabled />
              </el-form-item>
              <el-form-item label="昵称">
                <el-input v-model="form.nickname" maxlength="20" show-word-limit placeholder="展示给其他读者的名字" />
              </el-form-item>
              <el-form-item label="邮箱">
                <el-input v-model="form.email" placeholder="name@example.com" />
              </el-form-item>
              <el-form-item label="加入时间">
                <el-input :model-value="formatDate(user.user?.joinedAt)" disabled />
              </el-form-item>
              <el-form-item label="个人简介" class="full">
                <el-input v-model="form.bio" type="textarea" :rows="3" maxlength="120" show-word-limit resize="none" placeholder="用一两句话介绍自己" />
              </el-form-item>
            </div>
            <div class="form-actions">
              <el-button type="primary" round @click="saveProfile">保存资料</el-button>
            </div>
          </el-form>
        </el-tab-pane>

        <el-tab-pane :label="`我的收藏 (${favorites.length})`" name="favorites">
          <div v-if="favorites.length" class="fav-list">
            <article v-for="item in favorites" :key="item.id" class="fav-item">
              <RouterLink class="fav-thumb" :to="`/article/${item.id}`" :style="{ background: toneFor(item.category, 12) }">
                <img v-if="item.cover" :src="item.cover" :alt="item.title" />
                <span v-else>{{ item.title.slice(0, 1) }}</span>
              </RouterLink>
              <div class="fav-main">
                <RouterLink class="fav-title" :to="`/article/${item.id}`">{{ item.title }}</RouterLink>
                <div class="fav-meta">
                  <span>{{ item.category }}</span>
                  <em>·</em>
                  <span>{{ formatDate(item.date) }}</span>
                  <em>·</em>
                  <span>{{ item.views }} 阅读</span>
                </div>
              </div>
              <el-button link type="danger" @click="removeFavorite(item)">取消收藏</el-button>
            </article>
          </div>
          <div v-else class="empty-box">
            <el-empty description="还没有收藏文章，遇到喜欢的就点一下收藏吧">
              <el-button type="primary" round @click="$router.push('/')">去首页看看</el-button>
            </el-empty>
          </div>
        </el-tab-pane>

        <el-tab-pane :label="`我的评论 (${myComments.length})`" name="comments">
          <div v-if="myComments.length" class="my-comments">
            <article v-for="comment in myComments" :key="comment.id" class="my-comment">
              <div class="comment-main">
                <RouterLink v-if="blog.getArticle(comment.articleId)" class="article-link" :to="`/article/${comment.articleId}`">
                  《{{ articleTitle(comment.articleId) }}》
                </RouterLink>
                <span v-else class="article-link">《{{ articleTitle(comment.articleId) }}》</span>
                <p>{{ comment.content }}</p>
                <time>{{ relativeTime(comment.createdAt) }}</time>
              </div>
              <el-button link type="danger" @click="removeComment(comment)">删除</el-button>
            </article>
          </div>
          <div v-else class="empty-box">
            <el-empty description="还没有发表过评论">
              <el-button type="primary" round @click="$router.push('/')">去读一篇文章</el-button>
            </el-empty>
          </div>
        </el-tab-pane>
      </el-tabs>
    </section>
  </div>
</template>

<style scoped>
.profile-hero {
  display: flex;
  align-items: center;
  gap: 24px;
  flex-wrap: wrap;
  margin-bottom: 22px;
  padding: 30px 34px;
  background:
    radial-gradient(420px 240px at 100% 0%, var(--warm-soft), transparent 70%),
    var(--surface);
}
.avatar {
  width: 84px;
  height: 84px;
  flex-shrink: 0;
  display: grid;
  place-items: center;
  border-radius: 26px;
  color: #fff;
  font-family: var(--font-serif);
  font-size: 38px;
  font-weight: 800;
  box-shadow: 0 18px 32px -18px rgba(0, 0, 0, 0.55);
}
.who { flex: 1; min-width: 200px; }
.name-row { display: flex; align-items: center; gap: 10px; flex-wrap: wrap; }
.name-row h1 { margin: 0; font-family: var(--font-serif); font-size: 28px; font-weight: 800; }
.role { padding: 2px 10px; border-radius: 999px; font-size: 12px; font-weight: 600; background: var(--surface-2); border: 1px solid var(--line); color: var(--muted); }
.role.admin { background: var(--accent-soft); color: var(--accent-strong); border-color: transparent; }
.username { margin: 4px 0 8px; font-size: 13px; color: var(--muted); }
.bio { margin: 0; color: var(--ink-soft); font-size: 14px; line-height: 1.75; }
.profile-stats { display: flex; gap: 30px; padding-left: 10px; }
.profile-stats div { display: flex; flex-direction: column; align-items: center; gap: 2px; }
.profile-stats strong { font-family: var(--font-serif); font-size: 27px; line-height: 1.2; color: var(--ink); }
.profile-stats span { font-size: 12.5px; color: var(--muted); }

.profile-body { padding: 16px 28px 28px; }
.profile-body :deep(.el-tabs__header) { margin-bottom: 22px; }
.profile-body :deep(.el-tabs__item) { font-size: 14.5px; }
.profile-form { max-width: 720px; }

.fav-list { display: flex; flex-direction: column; }
.fav-item { display: flex; align-items: center; gap: 16px; padding: 14px 0; border-bottom: 1px solid var(--line); }
.fav-item:last-child { border-bottom: 0; }
.fav-thumb {
  width: 86px;
  height: 58px;
  flex-shrink: 0;
  border-radius: 12px;
  display: grid;
  place-items: center;
  overflow: hidden;
  color: rgba(255, 250, 240, 0.92);
  font-family: var(--font-serif);
  font-size: 26px;
  font-weight: 800;
}
.fav-thumb img { width: 100%; height: 100%; object-fit: cover; }
.fav-main { flex: 1; min-width: 0; }
.fav-title { display: block; font-family: var(--font-serif); font-size: 17px; font-weight: 700; color: var(--ink); line-height: 1.5; transition: color 0.2s ease; }
.fav-title:hover { color: var(--accent-strong); }
.fav-meta { display: flex; flex-wrap: wrap; gap: 6px; margin-top: 5px; font-size: 12.5px; color: var(--muted); }
.fav-meta em { font-style: normal; opacity: 0.5; }

.my-comments { display: flex; flex-direction: column; }
.my-comment { display: flex; align-items: flex-start; justify-content: space-between; gap: 16px; padding: 16px 0; border-bottom: 1px solid var(--line); }
.my-comment:last-child { border-bottom: 0; }
.comment-main { flex: 1; min-width: 0; }
.article-link { color: var(--accent-strong); font-weight: 600; font-size: 14px; }
.article-link:hover { text-decoration: underline; }
.comment-main p { margin: 7px 0 4px; color: var(--ink-soft); font-size: 14.5px; line-height: 1.8; white-space: pre-wrap; overflow-wrap: anywhere; }
.comment-main time { font-size: 12px; color: var(--muted); }

@media (max-width: 760px) {
  .profile-hero { padding: 22px; gap: 16px; }
  .avatar { width: 64px; height: 64px; border-radius: 20px; font-size: 28px; }
  .profile-stats { width: 100%; justify-content: space-around; padding: 14px 0 0; border-top: 1px solid var(--line); }
  .profile-body { padding: 12px 16px 20px; }
  .fav-item { flex-wrap: wrap; }
}
</style>
