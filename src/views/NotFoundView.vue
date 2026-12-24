<script setup>
import { useRouter } from 'vue-router'
const router = useRouter()
</script>

<template>
  <div class="page not-found-page">
    <div class="panel not-found">
      <p class="code">404</p>
      <h1>这一页好像去散步了。</h1>
      <p>你访问的地址不存在，或者内容已经搬走了。不如回到首页，看看最近写了什么。</p>
      <div class="actions">
        <el-button type="primary" round @click="router.push('/')">回到首页</el-button>
        <el-button round @click="router.push('/explore')">探索内容</el-button>
      </div>
    </div>
  </div>
</template>

<style scoped>
.not-found { text-align: center; padding: 70px 24px; background: radial-gradient(420px 240px at 50% 0%, var(--accent-soft), transparent 70%), var(--surface); }
.code { margin: 0; font-family: var(--font-serif); font-size: clamp(72px, 14vw, 130px); font-weight: 800; line-height: 1; color: var(--accent); opacity: 0.85; letter-spacing: 0.04em; }
.not-found h1 { margin: 18px 0 10px; font-family: var(--font-serif); font-size: clamp(22px, 3vw, 30px); font-weight: 800; }
.not-found p { color: var(--muted); margin: 0 auto 26px; max-width: 440px; line-height: 1.9; }
.actions { display: flex; justify-content: center; gap: 10px; flex-wrap: wrap; }
</style>
