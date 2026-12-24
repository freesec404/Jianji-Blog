/** 通用格式化工具：日期、相对时间、头像渐变、数值缩写 */

import { escapeHtml } from './markdown'

export function formatDate(value) {
  if (!value) return ''
  const d = new Date(value)
  if (Number.isNaN(d.getTime())) return String(value)
  return `${d.getFullYear()}年${d.getMonth() + 1}月${d.getDate()}日`
}

export function shortDate(value) {
  if (!value) return ''
  const d = new Date(value)
  if (Number.isNaN(d.getTime())) return String(value)
  const pad = n => String(n).padStart(2, '0')
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`
}

export function monthDay(value) {
  if (!value) return ''
  const d = new Date(value)
  if (Number.isNaN(d.getTime())) return ''
  return `${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
}

export function relativeTime(value) {
  const d = new Date(value)
  if (Number.isNaN(d.getTime())) return ''
  const diff = Date.now() - d.getTime()
  if (diff < 60 * 1000) return '刚刚'
  if (diff < 60 * 60 * 1000) return `${Math.floor(diff / 60000)} 分钟前`
  if (diff < 24 * 60 * 60 * 1000) return `${Math.floor(diff / 3600000)} 小时前`
  if (diff < 7 * 24 * 60 * 60 * 1000) return `${Math.floor(diff / 86400000)} 天前`
  return formatDate(value)
}

export function todayStr() {
  const d = new Date()
  const pad = n => String(n).padStart(2, '0')
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`
}

export function initials(name) {
  const s = String(name || '访').trim()
  return s ? s.slice(0, 1).toUpperCase() : '访'
}

function hashString(input) {
  const s = String(input || '')
  let h = 0
  for (let i = 0; i < s.length; i += 1) {
    h = (h * 31 + s.charCodeAt(i)) >>> 0
  }
  return h
}

/** 根据名字生成稳定的渐变背景，用于头像和文章占位封面 */
export function toneFor(name, offset = 0, lightness = 50) {
  const hue = (hashString(name) + offset) % 360
  const from = `hsl(${hue} 58% ${lightness}%)`
  const to = `hsl(${(hue + 46) % 360} 64% ${Math.max(28, lightness - 14)}%)`
  return `linear-gradient(135deg, ${from}, ${to})`
}

export function formatCount(n) {
  const num = Number(n) || 0
  if (num >= 10000) return `${(num / 10000).toFixed(1).replace(/\.0$/, '')}w`
  if (num >= 1000) return `${(num / 1000).toFixed(1).replace(/\.0$/, '')}k`
  return String(num)
}

export function isEmail(value) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(value || '').trim())
}

export function uid(prefix = '') {
  return `${prefix}${Date.now().toString(36)}${Math.random().toString(36).slice(2, 7)}`
}

export function escapeRegExp(value = '') {
  return String(value).replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
}

/** 转义文本并把命中的关键词包上 <mark>，用于搜索关键词高亮（内容先转义，可安全 v-html） */
export function highlightKeyword(text, keyword) {
  const source = String(text ?? '')
  const key = String(keyword || '').trim()
  if (!key) return escapeHtml(source)
  const pattern = new RegExp(escapeRegExp(key), 'gi')
  let html = ''
  let lastIndex = 0
  for (const match of source.matchAll(pattern)) {
    html += escapeHtml(source.slice(lastIndex, match.index))
    html += `<mark>${escapeHtml(match[0])}</mark>`
    lastIndex = match.index + match[0].length
  }
  html += escapeHtml(source.slice(lastIndex))
  return html
}
