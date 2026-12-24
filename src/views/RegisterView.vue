<script setup>
import { computed, reactive } from 'vue'
import { useRouter } from 'vue-router'
import { ElMessage } from 'element-plus'
import { useUserStore } from '../stores/user'

const form = reactive({ username: '', email: '', password: '', confirm: '' })
const user = useUserStore()
const router = useRouter()

const strength = computed(() => {
  const pwd = form.password
  if (!pwd) return 0
  let score = 0
  if (pwd.length >= 6) score += 1
  if (pwd.length >= 10) score += 1
  if (/[A-Za-z]/.test(pwd) && /\d/.test(pwd)) score += 1
  if (/[^A-Za-z0-9]/.test(pwd)) score += 1
  return Math.min(3, score)
})
const strengthLabel = computed(() => ['', '较弱', '中等', '较强'][strength.value])

function submit() {
  if (!form.username.trim()) return ElMessage.warning('请输入用户名')
  if (form.password.length < 6) return ElMessage.warning('密码至少需要 6 位')
  if (form.password !== form.confirm) return ElMessage.warning('两次输入的密码不一致')
  try {
    user.register(form)
    ElMessage.success('注册成功，已自动登录')
    router.push('/profile')
  } catch (error) {
    ElMessage.error(error.message)
  }
}
</script>

<template>
  <div class="page auth-page">
    <div class="auth-card">
      <aside class="auth-aside">
        <span class="aside-mark">简</span>
        <div>
          <p class="aside-eyebrow">JOIN US</p>
          <h1>写下第一行，<br />就从这里开始。</h1>
          <p class="aside-desc">创建一个本地账号，加入简记 Blog 的读者与作者们，收藏喜欢的文章，分享你的想法。</p>
        </div>
        <ul class="aside-points">
          <li>账号数据仅保存在当前浏览器</li>
          <li>无需邮箱验证，注册即可使用</li>
          <li>支持点赞、收藏、评论与资料编辑</li>
        </ul>
      </aside>

      <section class="auth-form">
        <div class="mobile-brand"><span class="brand-mark">简</span><strong>简记 Blog</strong></div>
        <p class="eyebrow">SIGN UP</p>
        <h2>创建账号</h2>
        <p class="auth-subtitle">只需几秒钟，开启你的阅读与记录之旅</p>

        <el-form :model="form" label-position="top" @submit.prevent="submit">
          <el-form-item label="用户名">
            <el-input v-model="form.username" size="large" maxlength="20" placeholder="2-20 个字符，支持中英文、数字、下划线" />
          </el-form-item>
          <el-form-item label="邮箱（可选）">
            <el-input v-model="form.email" size="large" placeholder="name@example.com" />
          </el-form-item>
          <el-form-item label="密码">
            <el-input v-model="form.password" size="large" type="password" show-password autocomplete="new-password" placeholder="至少 6 位" />
            <div class="strength-row">
              <div class="strength-bars">
                <span v-for="n in 3" :key="n" :class="{ on: strength >= n, level: strength }"></span>
              </div>
              <span class="strength-label">{{ form.password ? `密码强度：${strengthLabel}` : '建议混合字母与数字' }}</span>
            </div>
          </el-form-item>
          <el-form-item label="确认密码">
            <el-input v-model="form.confirm" size="large" type="password" show-password autocomplete="new-password" placeholder="再输入一次密码" @keyup.enter="submit" />
          </el-form-item>
          <el-button type="primary" size="large" round style="width: 100%" @click="submit">注册并登录</el-button>
        </el-form>

        <p class="auth-switch">已经有账号了？<RouterLink to="/login">返回登录 →</RouterLink></p>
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
  content: "写";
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

.auth-form { padding: 38px 44px 30px; display: flex; flex-direction: column; justify-content: center; }
.mobile-brand { display: none; align-items: center; gap: 9px; margin-bottom: 20px; }
.mobile-brand .brand-mark { width: 34px; height: 34px; display: grid; place-items: center; border-radius: 10px; background: linear-gradient(140deg, #127c6b, #0a4f44); color: #fff6e4; font-family: var(--font-serif); font-weight: 800; }
.mobile-brand strong { font-family: var(--font-serif); font-size: 19px; }
.auth-form .eyebrow { margin: 0 0 8px; }
.auth-form h2 { margin: 0 0 6px; font-family: var(--font-serif); font-size: 28px; font-weight: 800; }
.auth-subtitle { margin: 0 0 20px; color: var(--muted); font-size: 14px; }
.auth-form :deep(.el-form-item) { margin-bottom: 16px; }
.auth-form :deep(.el-form-item__label) { margin-bottom: 4px; }

.strength-row { display: flex; align-items: center; gap: 10px; width: 100%; margin-top: 8px; }
.strength-bars { display: flex; gap: 4px; flex: 1; }
.strength-bars span { height: 4px; flex: 1; border-radius: 99px; background: var(--surface-3); transition: background-color 0.25s ease; }
.strength-bars span.on.level { background: #d97757; }
.strength-bars span.on.level.level-2 { background: #d9a441; }
.strength-bars span.on.level.level-3 { background: var(--success); }
.strength-label { font-size: 12px; color: var(--muted); white-space: nowrap; }
.auth-switch { margin: 20px 0 0; text-align: center; color: var(--muted); font-size: 13.5px; }
.auth-switch a { color: var(--accent-strong); font-weight: 700; }

@media (max-width: 820px) {
  .auth-card { grid-template-columns: 1fr; max-width: 480px; border-radius: 22px; }
  .auth-aside { display: none; }
  .auth-form { padding: 28px 24px 24px; }
  .mobile-brand { display: flex; }
}
</style>
