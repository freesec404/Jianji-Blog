<script setup>
const year = new Date().getFullYear()
</script>

<template>
  <footer class="site-footer">
    <div class="container footer-inner">
      <div class="footer-brand">
        <div class="footer-logo">
          <span class="brand-mark">简</span>
          <strong>简记 Blog</strong>
        </div>
        <p>记录学习，也记录生活。一个基于 Vue3 的轻量个人博客，文章与互动数据保存在当前浏览器中。</p>
      </div>
      <div class="footer-col">
        <h4>快速导航</h4>
        <RouterLink to="/">首页</RouterLink>
        <RouterLink to="/explore">探索</RouterLink>
        <RouterLink to="/archive">归档</RouterLink>
      </div>
      <div class="footer-col">
        <h4>关于本站</h4>
        <span>Vue3 · Vite · Element Plus</span>
        <span>纯前端演示 · 无需后端</span>
        <span>深色模式 · 响应式布局</span>
      </div>
    </div>
    <div class="container footer-bottom">
      <span>© {{ year }} 简记 Blog · 前端课程设计</span>
      <span>Made with care, written in Markdown.</span>
    </div>
  </footer>
</template>

<style scoped>
.site-footer {
  margin-top: 20px;
  border-top: 1px solid var(--line);
  background: color-mix(in srgb, var(--surface) 60%, transparent);
  padding: 44px 0 22px;
}
.footer-inner { display: grid; grid-template-columns: 1.6fr 1fr 1fr; gap: 36px; }
.footer-brand p { margin: 14px 0 0; max-width: 360px; color: var(--muted); font-size: 13.5px; line-height: 1.85; }
.footer-logo { display: flex; align-items: center; gap: 10px; }
.footer-logo strong { font-family: var(--font-serif); font-size: 18px; letter-spacing: 0.04em; }
.brand-mark {
  width: 32px;
  height: 32px;
  display: grid;
  place-items: center;
  border-radius: 10px;
  background: linear-gradient(140deg, #127c6b, #0a4f44);
  color: #fff6e4;
  font-family: var(--font-serif);
  font-size: 18px;
  font-weight: 800;
}
.footer-col { display: flex; flex-direction: column; align-items: flex-start; gap: 9px; font-size: 13.5px; color: var(--muted); }
.footer-col h4 { margin: 0 0 4px; font-size: 13px; letter-spacing: 0.08em; color: var(--ink); }
.footer-col a { color: var(--muted); transition: color 0.2s ease; }
.footer-col a:hover { color: var(--accent-strong); }
.footer-bottom {
  display: flex;
  justify-content: space-between;
  gap: 12px;
  flex-wrap: wrap;
  margin-top: 34px;
  padding-top: 18px;
  border-top: 1px solid var(--line);
  font-size: 12.5px;
  color: var(--muted);
}
@media (max-width: 760px) {
  .footer-inner { grid-template-columns: 1fr; gap: 24px; }
  .footer-bottom { margin-top: 24px; }
}
</style>
