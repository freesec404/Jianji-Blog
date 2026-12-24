import { ref } from 'vue'
import { defineStore } from 'pinia'

const THEME_KEY = 'blog-theme'

function initialTheme() {
  try {
    const saved = localStorage.getItem(THEME_KEY)
    if (saved === 'light' || saved === 'dark') return saved
  } catch { /* localStorage 不可用时忽略 */ }
  if (typeof window !== 'undefined' && window.matchMedia?.('(prefers-color-scheme: dark)').matches) {
    return 'dark'
  }
  return 'light'
}

function applyTheme(theme) {
  if (typeof document === 'undefined') return
  document.documentElement.classList.toggle('dark', theme === 'dark')
  document.documentElement.style.colorScheme = theme
}

export const useUiStore = defineStore('ui', () => {
  const theme = ref(initialTheme())
  applyTheme(theme.value)

  function setTheme(next) {
    theme.value = next === 'dark' ? 'dark' : 'light'
    applyTheme(theme.value)
    try { localStorage.setItem(THEME_KEY, theme.value) } catch { /* 忽略 */ }
  }

  function toggleTheme() {
    setTheme(theme.value === 'dark' ? 'light' : 'dark')
  }

  return { theme, setTheme, toggleTheme }
})
