<script setup>
import { computed } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { ElMessage } from 'element-plus'
import { useUserStore } from '../stores/user'
import { useUiStore } from '../stores/ui'
import { initials, toneFor } from '../utils/format'

const router = useRouter()
const route = useRoute()
const user = useUserStore()
const ui = useUiStore()

const navItems = [
  { label: '首页', to: '/' },
  { label: '探索', to: '/explore' },
  { label: '归档', to: '/archive' }
]

const nickname = computed(() => user.user?.nickname || '')
const avatarStyle = computed(() => ({ background: toneFor(nickname.value || '访客', 24) }))

function isActive(to) {
  if (to === '/') return route.path === '/'
  if (to === '/explore') return ['/explore', '/category', '/tag'].some(prefix => route.path.startsWith(prefix))
  return route.path.startsWith(to)
}

function handleCommand(command) {
  if (command === 'profile') router.push('/profile')
  else if (command === 'admin') router.push('/admin')
  else if (command === 'logout') {
    user.logout()
    ElMessage.success('已退出登录，期待下次再见')
    if (route.meta.requiresAuth) router.push('/')
  }
}
</script>

<template>
  <header class="site-header">
    <div class="container header-inner">
      <RouterLink class="brand" to="/" aria-label="简记 Blog 首页">
        <span class="brand-mark">简</span>
        <span class="brand-text">
          <strong>简记</strong>
          <small>JIANJI · BLOG</small>
        </span>
      </RouterLink>

      <nav class="nav-links" aria-label="主导航">
        <RouterLink
          v-for="item in navItems"
          :key="item.to"
          :to="item.to"
          :class="{ active: isActive(item.to) }"
        >
          {{ item.label }}
        </RouterLink>
      </nav>

      <div class="header-actions">
        <button
          class="icon-btn"
          type="button"
          :title="ui.theme === 'dark' ? '切换到浅色模式' : '切换到深色模式'"
          :aria-label="ui.theme === 'dark' ? '切换到浅色模式' : '切换到深色模式'"
          @click="ui.toggleTheme"
        >
          <svg v-if="ui.theme === 'dark'" viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round">
            <circle cx="12" cy="12" r="4.2" />
            <path d="M12 2.5v2M12 19.5v2M4.6 4.6l1.4 1.4M18 18l1.4 1.4M2.5 12h2M19.5 12h2M4.6 19.4L6 18M18 6l1.4-1.4" />
          </svg>
          <svg v-else viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
            <path d="M20 14.5A8.5 8.5 0 0 1 9.5 4a8.5 8.5 0 1 0 10.5 10.5Z" />
          </svg>
        </button>

        <el-dropdown v-if="user.isLoggedIn" trigger="click" @command="handleCommand">
          <button class="user-trigger" type="button">
            <span class="avatar" :style="avatarStyle">{{ initials(nickname) }}</span>
            <span class="user-name">{{ nickname }}</span>
            <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
              <path d="m6 9 6 6 6-6" />
            </svg>
          </button>
          <template #dropdown>
            <el-dropdown-menu>
              <el-dropdown-item command="profile">个人中心</el-dropdown-item>
              <el-dropdown-item v-if="user.isAdmin" command="admin">后台管理</el-dropdown-item>
              <el-dropdown-item divided command="logout">退出登录</el-dropdown-item>
            </el-dropdown-menu>
          </template>
        </el-dropdown>

        <template v-else>
          <el-button text @click="router.push('/login')">登录</el-button>
          <el-button type="primary" round @click="router.push('/register')">注册</el-button>
        </template>
      </div>
    </div>
  </header>
</template>

<style scoped>
.site-header {
  position: sticky;
  top: 0;
  z-index: 50;
  background: color-mix(in srgb, var(--bg) 82%, transparent);
  backdrop-filter: saturate(1.4) blur(16px);
  -webkit-backdrop-filter: saturate(1.4) blur(16px);
  border-bottom: 1px solid var(--line);
}
.header-inner {
  min-height: var(--header-height);
  display: flex;
  align-items: center;
  gap: 30px;
}
.brand { display: flex; align-items: center; gap: 11px; flex-shrink: 0; }
.brand-mark {
  width: 38px;
  height: 38px;
  display: grid;
  place-items: center;
  border-radius: 12px;
  background: linear-gradient(140deg, #127c6b, #0a4f44);
  color: #fff6e4;
  font-family: var(--font-serif);
  font-size: 21px;
  font-weight: 800;
  box-shadow: 0 8px 18px -8px rgba(15, 107, 92, 0.65);
}
.brand-text { display: flex; flex-direction: column; line-height: 1.1; }
.brand-text strong { font-family: var(--font-serif); font-size: 21px; letter-spacing: 0.08em; color: var(--ink); }
.brand-text small { margin-top: 4px; font-size: 9px; letter-spacing: 0.2em; color: var(--muted); font-weight: 600; }

.nav-links { display: flex; align-items: center; gap: 6px; flex: 1; }
.nav-links a {
  position: relative;
  padding: 8px 14px;
  border-radius: 999px;
  font-size: 14.5px;
  font-weight: 500;
  color: var(--ink-soft);
  transition: color 0.2s ease, background-color 0.2s ease;
}
.nav-links a:hover { color: var(--ink); background: var(--surface-2); }
.nav-links a.active { color: var(--accent-strong); font-weight: 700; background: var(--accent-soft); }

.header-actions { display: flex; align-items: center; gap: 10px; margin-left: auto; }
.icon-btn {
  width: 38px;
  height: 38px;
  display: grid;
  place-items: center;
  border-radius: 12px;
  border: 1px solid var(--line);
  background: var(--surface);
  color: var(--ink-soft);
  cursor: pointer;
  transition: color 0.2s ease, border-color 0.2s ease, transform 0.25s ease, background-color 0.2s ease;
}
.icon-btn:hover { color: var(--accent-strong); border-color: var(--accent); transform: rotate(-12deg); background: var(--accent-soft); }

.user-trigger {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 4px 8px 4px 4px;
  border: 1px solid var(--line);
  border-radius: 999px;
  background: var(--surface);
  color: var(--ink-soft);
  cursor: pointer;
  transition: border-color 0.2s ease, box-shadow 0.2s ease;
}
.user-trigger:hover { border-color: var(--accent); box-shadow: 0 6px 16px -10px var(--accent); }
.avatar {
  width: 30px;
  height: 30px;
  display: grid;
  place-items: center;
  border-radius: 50%;
  color: #fff;
  font-size: 13px;
  font-weight: 700;
}
.user-name { max-width: 96px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; font-size: 13.5px; font-weight: 600; }

@media (max-width: 760px) {
  .header-inner { flex-wrap: wrap; gap: 4px 12px; padding: 10px 0 8px; min-height: 0; }
  .brand-text small { display: none; }
  .brand-mark { width: 34px; height: 34px; font-size: 19px; border-radius: 10px; }
  .brand-text strong { font-size: 19px; }
  .header-actions { margin-left: auto; gap: 6px; }
  .nav-links {
    order: 3;
    flex: 0 0 100%;
    width: 100%;
    gap: 4px;
    overflow-x: auto;
    padding-bottom: 2px;
    scrollbar-width: none;
  }
  .nav-links::-webkit-scrollbar { display: none; }
  .nav-links a { padding: 6px 12px; font-size: 14px; white-space: nowrap; }
  .user-name { display: none; }
  .user-trigger { padding: 3px; }
}
</style>
