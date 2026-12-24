<script setup>
import { onBeforeUnmount, onMounted, ref } from 'vue'
import SiteHeader from './components/SiteHeader.vue'
import SiteFooter from './components/SiteFooter.vue'

const showTop = ref(false)
function onScroll() {
  showTop.value = window.scrollY > 480
}
function scrollTop() {
  window.scrollTo({ top: 0, behavior: 'smooth' })
}
onMounted(() => {
  window.addEventListener('scroll', onScroll, { passive: true })
  onScroll()
})
onBeforeUnmount(() => window.removeEventListener('scroll', onScroll))
</script>

<template>
  <div class="app-shell">
    <SiteHeader />
    <main class="main-container">
      <RouterView v-slot="{ Component }">
        <Transition name="page" mode="out-in">
          <component :is="Component" :key="$route.fullPath" />
        </Transition>
      </RouterView>
    </main>
    <SiteFooter />
    <Transition name="fade">
      <button v-if="showTop" class="back-top" type="button" title="回到顶部" aria-label="回到顶部" @click="scrollTop">
        <svg viewBox="0 0 24 24" width="19" height="19" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
          <path d="M12 19V5M5.5 11.5 12 5l6.5 6.5" />
        </svg>
      </button>
    </Transition>
  </div>
</template>

<style scoped>
.back-top {
  position: fixed;
  right: 26px;
  bottom: 28px;
  z-index: 40;
  width: 44px;
  height: 44px;
  display: grid;
  place-items: center;
  border: 1px solid var(--line);
  border-radius: 14px;
  background: var(--surface);
  color: var(--accent-strong);
  box-shadow: var(--shadow-md);
  cursor: pointer;
  transition: transform 0.2s ease, background-color 0.2s ease;
}
.back-top:hover { transform: translateY(-3px); background: var(--accent-soft); }
.fade-enter-active, .fade-leave-active { transition: opacity 0.2s ease; }
.fade-enter-from, .fade-leave-to { opacity: 0; }
@media (max-width: 760px) {
  .back-top { right: 14px; bottom: 18px; width: 40px; height: 40px; border-radius: 12px; }
}
</style>
