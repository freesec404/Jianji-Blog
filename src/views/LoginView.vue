<script setup>
import { reactive, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { ElMessage } from 'element-plus'
import { useUserStore } from '../stores/user'

const form = reactive({ username: 'admin', password: '123456' })
const user = useUserStore()
const router = useRouter()
const route = useRoute()
const loading = ref(false)

function fillDemo() {
  form.username = 'admin'
  form.password = '123456'
}

function submit() {
  if (loading.value) return
  loading.value = true
  try {
    user.login(form.username, form.password)
    ElMessage.success('登录成功，欢迎回来')
    const redirect = typeof route.query.redirect === 'string' && route.query.redirect.startsWith('/')
      ? route.query.redirect
      : (user.isAdmin ? '/admin' : '/')
    router.push(redirect)
  } catch (error) {
    ElMessage.error(error.message)
  } finally {
    loading.value = false
  }
}
</script>

<template>
  <div class="page auth-page">
    <div class="auth-card">
      <aside class="auth-aside">
        <span class="aside-mark">简</span>
        <div>
          <p class="aside-eyebrow">WELCOME BACK</p>
          <h1>欢迎回来，<br />继续你的记录。</h1>
          <p class="aside-desc">登录后可以点赞、收藏、参与评论，管理员还可以进入后台管理文章与备份数据。</p>
        </div>
        <ul class="aside-points">
          <li>点赞、收藏与评论互动</li>
          <li>个人资料与收藏夹</li>
          <li>管理员后台与数据备份</li>
        </ul>
      </aside>

      <section class="auth-form">
        <div class="mobile-brand"><span class="brand-mark">简</span><strong>简记 Blog</strong></div>
        <p class="eyebrow">SIGN IN</p>
        <h2>登录账号</h2>
        <p class="auth-subtitle">使用你的用户名和密码登录</p>

        <el-form :model="form" label-position="top" @submit.prevent="submit">
          <el-form-item label="用户名">
            <el-input v-model="form.username" size="large" autocomplete="username" placeholder="请输入用户名" @keyup.enter="submit">
              <template #prefix>
                <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><circle cx="12" cy="8" r="4"/><path d="M4 20c1.5-4 4.5-6 8-6s6.5 2 8 6"/></svg>
              </template>
            </el-input>
          </el-form-item>
          <el-form-item label="密码">
            <el-input v-model="form.password" size="large" type="password" show-password autocomplete="current-password" placeholder="请输入密码" @keyup.enter="submit">
              <template #prefix>
                <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><rect x="4" y="10" width="16" height="11" rx="3"/><path d="M8 10V7a4 4 0 0 1 8 0v3"/></svg>
              </template>
            </el-input>
          </el-form-item>
          <el-button type="primary" size="large" round style="width: 100%" :loading="loading" @click="submit">登录</el-button>
        </el-form>

        <div class="demo-tip">
          <span>演示账号：<strong>admin</strong> / <strong>123456</strong></span>
          <button type="button" @click="fillDemo">一键填入</button>
        </div>

        <p class="auth-switch">还没有账号？<RouterLink to="/register">立即注册 →</RouterLink></p>
      </section>
    </div>
  </div>
</template>

<style scoped>
.auth-page { display: flex; justify-content: center; padding: 26px 0 48px; }
.auth-card {
  width: min(960px, 100%);
  display: grid;
  grid-template-columns: 0.95fr 1.05fr;
  background: var(--surface);
  border: 1px solid var(--line);
  border-radius: 28px;
  overflow: hidden;
  box-shadow: var(--shadow-lg);
}
.auth-aside {
  position: relative;
  display: flex;
  flex-direction: column;
  justify-content: space-between;
  gap: 26px;
  padding: 42px 38px;
  color: #f3faf7;
  background:
    radial-gradient(360px 260px at 100% 0%, rgba(255, 190, 120, 0.35), transparent 65%),
    radial-gradient(300px 260px at 0% 100%, rgba(48, 170, 150, 0.45), transparent 70%),
    linear-gradient(150deg, #103d35 0%, #0f6b5c 58%, #2a8f7c 100%);
  overflow: hidden;
}
.auth-aside::after {
  content: "记";
  position: absolute;
  right: -18px;
  bottom: -78px;
  font-family: var(--font-serif);
  font-size: 250px;
  font-weight: 800;
  color: rgba(255, 255, 255, 0.07);
  line-height: 1;
  pointer-events: none;
}
.aside-mark {
  width: 46px;
  height: 46px;
  display: grid;
  place-items: center;
  border-radius: 14px;
  background: rgba(255, 255, 255, 0.14);
  border: 1px solid rgba(255, 255, 255, 0.25);
  font-family: var(--font-serif);
  font-size: 25px;
  font-weight: 800;
  color: #fff3df;
  position: relative;
  z-index: 1;
}
.aside-eyebrow { margin: 0 0 12px; font-size: 11px; font-weight: 700; letter-spacing: 0.24em; color: rgba(255, 255, 255, 0.6); position: relative; z-index: 1; }
.auth-aside h1 { margin: 0 0 14px; font-family: var(--font-serif); font-size: clamp(27px, 3.4vw, 36px); font-weight: 800; line-height: 1.35; color: #fbfdfb; position: relative; z-index: 1; }
.aside-desc { margin: 0; color: rgba(240, 250, 247, 0.78); font-size: 14px; line-height: 1.9; max-width: 300px; position: relative; z-index: 1; }
.aside-points { list-style: none; margin: 0; padding: 0; display: flex; flex-direction: column; gap: 10px; position: relative; z-index: 1; }
.aside-points li { display: flex; align-items: center; gap: 9px; font-size: 13px; color: rgba(240, 250, 247, 0.85); }
.aside-points li::before { content: ""; width: 6px; height: 6px; border-radius: 50%; background: #ffd9a0; flex-shrink: 0; }

.auth-form { padding: 44px 44px 34px; display: flex; flex-direction: column; justify-content: center; }
.mobile-brand { display: none; align-items: center; gap: 9px; margin-bottom: 22px; }
.mobile-brand .brand-mark { width: 34px; height: 34px; display: grid; place-items: center; border-radius: 10px; background: linear-gradient(140deg, #127c6b, #0a4f44); color: #fff6e4; font-family: var(--font-serif); font-weight: 800; }
.mobile-brand strong { font-family: var(--font-serif); font-size: 19px; }
.auth-form .eyebrow { margin: 0 0 8px; }
.auth-form h2 { margin: 0 0 6px; font-family: var(--font-serif); font-size: 28px; font-weight: 800; }
.auth-subtitle { margin: 0 0 24px; color: var(--muted); font-size: 14px; }
.demo-tip {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  flex-wrap: wrap;
  margin-top: 18px;
  padding: 11px 14px;
  border-radius: 12px;
  background: var(--surface-2);
  border: 1px dashed var(--line-strong);
  font-size: 13px;
  color: var(--muted);
}
.demo-tip strong { color: var(--ink-soft); }
.demo-tip button { border: 0; background: transparent; color: var(--accent-strong); font-weight: 700; cursor: pointer; font-size: 13px; }
.demo-tip button:hover { text-decoration: underline; }
.auth-switch { margin: 22px 0 0; text-align: center; color: var(--muted); font-size: 13.5px; }
.auth-switch a { color: var(--accent-strong); font-weight: 700; }

@media (max-width: 820px) {
  .auth-card { grid-template-columns: 1fr; max-width: 480px; border-radius: 22px; }
  .auth-aside { display: none; }
  .auth-form { padding: 30px 24px 26px; }
  .mobile-brand { display: flex; }
}
</style>
