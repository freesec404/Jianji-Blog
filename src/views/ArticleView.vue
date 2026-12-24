<script setup>
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { ElMessage } from 'element-plus'
import { useBlogStore } from '../stores/blog'
import { useUserStore } from '../stores/user'
import { formatCount, formatDate, toneFor } from '../utils/format'
import { countWords, readingTime, renderMarkdown } from '../utils/markdown'
import ArticleCard from '../components/ArticleCard.vue'
import CommentSection from '../components/CommentSection.vue'

const route = useRoute()
const router = useRouter()
const blog = useBlogStore()
const user = useUserStore()

const progress = ref(0)
const article = computed(() => blog.getArticle(route.params.id))
const visible = computed(() => Boolean(article.value && (article.value.status !== 'draft' || user.isAdmin)))
const rendered = computed(() => renderMarkdown(article.value?.content || ''))
const minutes = computed(() => readingTime(article.value?.content || ''))
const bannerTone = computed(() => toneFor(article.value?.category || '文章', 18))
const bannerGlyph = computed(() => String(article.value?.title || '文').trim().slice(0, 1))
const liked = computed(() => Boolean(user.isLoggedIn && article.value && blog.hasLiked(article.value.id, user.user.username)))
const favorited = computed(() => Boolean(user.isLoggedIn && article.value && blog.isFavorite(article.value.id, user.user.username)))
const commentTotal = computed(() => (article.value ? blog.commentCount(article.value.id) : 0))

const READER_FONT_KEY = 'blog-reader-font'
const pageRef = ref(null)
const mdBodyRef = ref(null)
const toc = ref([])
const tocCollapsed = ref(false)
const activeTocId = ref('')
const viewerVisible = ref(false)
const viewerList = ref([])
const viewerIndex = ref(0)
const wordCount = computed(() => countWords(article.value?.content || ''))
const fontLevel = ref(loadFontLevel())
const fontClass = computed(() => (fontLevel.value ? `md-font-${fontLevel.value}` : ''))
let tocNodes = []

const ordered = computed(() => blog.latestArticles)
const currentIndex = computed(() => ordered.value.findIndex(item => String(item.id) === String(route.params.id)))
const prevArticle = computed(() => (currentIndex.value > 0 ? ordered.value[currentIndex.value - 1] : null))
const nextArticle = computed(() => (currentIndex.value >= 0 && currentIndex.value < ordered.value.length - 1 ? ordered.value[currentIndex.value + 1] : null))

const related = computed(() => {
  if (!article.value) return []
  return blog.publishedArticles
    .filter(item => item.category === article.value.category && String(item.id) !== String(article.value.id))
    .sort((a, b) => (b.views || 0) - (a.views || 0))
    .slice(0, 3)
})

function onScroll() {
  const doc = document.documentElement
  const max = doc.scrollHeight - window.innerHeight
  progress.value = max > 0 ? Math.min(100, Math.max(0, (window.scrollY / max) * 100)) : 0
  updateActiveHeading()
}

onMounted(() => {
  window.addEventListener('scroll', onScroll, { passive: true })
  pageRef.value?.addEventListener('click', onContentClick)
  onScroll()
})
onBeforeUnmount(() => {
  window.removeEventListener('scroll', onScroll)
  pageRef.value?.removeEventListener('click', onContentClick)
})

watch(() => route.params.id, id => {
  if (blog.getPublished(id)) blog.recordView(id)
  progress.value = 0
}, { immediate: true })

watch([rendered, visible, mdBodyRef], () => {
  buildToc()
  enhanceCodeBlocks()
  updateActiveHeading()
}, { flush: 'post', immediate: true })

watch(visible, value => {
  if (!value || !article.value) return
  document.querySelector('meta[name="description"]')?.setAttribute('content', article.value.summary || article.value.title)
}, { immediate: true })

function requireLogin() {
  if (user.isLoggedIn) return true
  ElMessage.warning('请先登录后再操作')
  router.push({ path: '/login', query: { redirect: route.fullPath } })
  return false
}

function onLike() {
  if (!requireLogin()) return
  const active = blog.toggleLike(article.value.id, user.user.username)
  ElMessage.success(active ? '感谢你的喜欢' : '已取消点赞')
}

function onFavorite() {
  if (!requireLogin()) return
  const active = blog.toggleFavorite(article.value.id, user.user.username)
  ElMessage.success(active ? '已加入收藏，可在个人中心查看' : '已取消收藏')
}

async function copyText(text) {
  if (navigator.clipboard && window.isSecureContext) {
    await navigator.clipboard.writeText(text)
    return
  }
  const helper = document.createElement('textarea')
  helper.value = text
  helper.style.position = 'fixed'
  helper.style.opacity = '0'
  document.body.appendChild(helper)
  helper.select()
  const ok = document.execCommand('copy')
  helper.remove()
  if (!ok) throw new Error('copy failed')
}

async function copyLink() {
  try {
    await copyText(window.location.href)
    ElMessage.success('文章链接已复制')
  } catch {
    ElMessage.info('请手动复制浏览器地址栏中的链接')
  }
}

function copyCode(button) {
  const code = button.parentElement?.querySelector('pre code') || button.parentElement?.querySelector('pre')
  const text = (code?.innerText || '').replace(/\n+$/, '')
  copyText(text)
    .then(() => {
      button.classList.add('copied')
      button.textContent = '已复制'
      window.clearTimeout(button.__copyTimer)
      button.__copyTimer = window.setTimeout(() => {
        button.classList.remove('copied')
        button.textContent = '复制'
      }, 1600)
    })
    .catch(() => ElMessage.info('复制失败，请手动选择代码复制'))
}

function onContentClick(event) {
  const copyBtn = event.target.closest('.copy-code-btn')
  if (copyBtn) {
    copyCode(copyBtn)
    return
  }
  const img = event.target.closest('.markdown-body img')
  if (!img || !mdBodyRef.value) return
  const imgs = [...mdBodyRef.value.querySelectorAll('img')]
  viewerList.value = imgs.map(item => item.getAttribute('src') || '')
  viewerIndex.value = Math.max(0, imgs.indexOf(img))
  viewerVisible.value = true
}

function loadFontLevel() {
  try {
    const saved = Number(localStorage.getItem(READER_FONT_KEY))
    if (Number.isInteger(saved) && saved >= 0 && saved <= 2) return saved
  } catch { /* 忽略 */ }
  return 0
}

function setFont(next) {
  fontLevel.value = Math.min(2, Math.max(0, Math.round(Number(next) || 0)))
  try { localStorage.setItem(READER_FONT_KEY, String(fontLevel.value)) } catch { /* 忽略 */ }
}

function buildToc() {
  const body = mdBodyRef.value
  if (!body) {
    toc.value = []
    tocNodes = []
    return
  }
  const list = []
  tocNodes = []
  body.querySelectorAll('h2, h3, h4').forEach((el, index) => {
    const id = `md-heading-${index}`
    el.id = id
    list.push({ id, level: Number(el.tagName.slice(1)), text: el.textContent.trim() })
    tocNodes.push({ id, el })
  })
  toc.value = list
}

function enhanceCodeBlocks() {
  const body = mdBodyRef.value
  if (!body) return
  for (const pre of [...body.querySelectorAll('pre')]) {
    if (pre.parentElement?.classList.contains('code-block')) continue
    const wrap = document.createElement('div')
    wrap.className = 'code-block'
    pre.before(wrap)
    wrap.appendChild(pre)
    const button = document.createElement('button')
    button.type = 'button'
    button.className = 'copy-code-btn'
    button.textContent = '复制'
    wrap.appendChild(button)
  }
}

function updateActiveHeading() {
  if (!tocNodes.length) return
  let current = ''
  for (const node of tocNodes) {
    if (node.el.getBoundingClientRect().top <= 120) current = node.id
    else break
  }
  activeTocId.value = current || tocNodes[0].id
}

function scrollToHeading(id) {
  document.getElementById(id)?.scrollIntoView({ behavior: 'smooth', block: 'start' })
}

function downloadMarkdown() {
  const item = article.value
  if (!item) return
  const blob = new Blob([`# ${item.title}\n\n${item.content}\n`], { type: 'text/markdown;charset=utf-8' })
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = `${item.title || 'article'}.md`
  document.body.appendChild(link)
  link.click()
  link.remove()
  URL.revokeObjectURL(url)
  ElMessage.success('Markdown 文件已开始下载')
}

function goRandom() {
  const pool = blog.publishedArticles.filter(item => String(item.id) !== String(article.value?.id))
  if (!pool.length) {
    ElMessage.info('暂时没有其他文章')
    return
  }
  const pick = pool[Math.floor(Math.random() * pool.length)]
  router.push(`/article/${pick.id}`)
}

function goBack() {
  if (window.history.length > 1) router.back()
  else router.push('/')
}
</script>

<template>
  <div ref="pageRef" class="page article-page">
    <div class="reading-progress" :style="{ width: `${progress}%` }"></div>

    <template v-if="visible">
      <nav class="crumbs" aria-label="面包屑">
        <RouterLink to="/">首页</RouterLink>
        <span>/</span>
        <RouterLink :to="`/category/${encodeURIComponent(article.category)}`">{{ article.category }}</RouterLink>
        <span>/</span>
        <span class="current">阅读正文</span>
      </nav>

      <article class="panel article-panel">
        <header class="article-head">
          <div class="head-top">
            <RouterLink class="category-pill" :to="`/category/${encodeURIComponent(article.category)}`">{{ article.category }}</RouterLink>
            <span v-if="article.status === 'draft'" class="draft-pill">草稿预览 · 仅管理员可见</span>
            <span v-if="article.pinned" class="pin-pill">置顶文章</span>
          </div>
          <h1>{{ article.title }}</h1>
          <p v-if="article.summary" class="summary">{{ article.summary }}</p>

          <div class="article-meta">
            <span class="author">
              <span class="author-avatar">简</span>
              <span><strong>简记站长</strong><em>作者</em></span>
            </span>
            <button class="meta-btn" type="button" title="返回上一页" @click="goBack">← 返回</button>
            <span class="dot">·</span>
            <span>{{ formatDate(article.date) }}</span>
            <span class="dot">·</span>
            <span>{{ minutes }} 分钟阅读</span>
            <span class="dot">·</span>
            <span>{{ wordCount }} 字</span>
            <span class="dot">·</span>
            <span>{{ formatCount(article.views) }} 次阅读</span>
          </div>
        </header>

        <img v-if="article.cover" class="article-cover" :src="article.cover" :alt="article.title" />
        <div v-else class="article-banner" :style="{ background: bannerTone }" aria-hidden="true">
          <span class="banner-glyph">{{ bannerGlyph }}</span>
          <span class="banner-label">{{ article.category }} · NOTES</span>
        </div>

        <div class="article-actions">
          <button class="action-btn" :class="{ active: liked }" type="button" :aria-pressed="liked" @click="onLike">
            <svg viewBox="0 0 24 24" width="17" height="17" :fill="liked ? 'currentColor' : 'none'" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M20.8 5.6a5.2 5.2 0 0 0-7.4 0L12 7l-1.4-1.4a5.2 5.2 0 0 0-7.4 7.4L12 21l8.8-8a5.2 5.2 0 0 0 0-7.4Z"/></svg>
            {{ liked ? '已点赞' : '点赞' }} <span>{{ formatCount(blog.likeCount(article)) }}</span>
          </button>
          <button class="action-btn" :class="{ active: favorited }" type="button" :aria-pressed="favorited" @click="onFavorite">
            <svg viewBox="0 0 24 24" width="17" height="17" :fill="favorited ? 'currentColor' : 'none'" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="m12 3 2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1L3.2 9.5l6.1-.9L12 3Z"/></svg>
            {{ favorited ? '已收藏' : '收藏' }}
          </button>
          <button class="action-btn" type="button" @click="copyLink">
            <svg viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M10 13a5 5 0 0 0 7.1.4l3-3a5 5 0 0 0-7.1-7.1L11 5.4"/><path d="M14 11a5 5 0 0 0-7.1-.4l-3 3a5 5 0 0 0 7.1 7.1l1.9-1.9"/></svg>
            复制链接
          </button>
          <button class="action-btn" type="button" title="随机阅读另一篇文章" @click="goRandom">
            <svg viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="3" width="18" height="18" rx="4.5"/><circle cx="8.6" cy="8.6" r="1.5" fill="currentColor" stroke="none"/><circle cx="15.4" cy="8.6" r="1.5" fill="currentColor" stroke="none"/><circle cx="8.6" cy="15.4" r="1.5" fill="currentColor" stroke="none"/><circle cx="15.4" cy="15.4" r="1.5" fill="currentColor" stroke="none"/></svg>
            随便看看
          </button>
          <button class="action-btn" type="button" title="导出本文为 Markdown 文件" @click="downloadMarkdown">
            <svg viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3v10m0 0 4-4m-4 4-4-4"/><path d="M4 17v2a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-2"/></svg>
            下载 .md
          </button>
          <el-button v-if="user.isAdmin" round @click="router.push({ path: '/admin', query: { edit: article.id } })">编辑文章</el-button>
          <div class="reader-tools">
            <span class="tool-label">字号</span>
            <button class="font-btn" type="button" title="减小字号" :disabled="fontLevel <= 0" @click="setFont(fontLevel - 1)">A－</button>
            <button class="font-btn" type="button" title="增大字号" :disabled="fontLevel >= 2" @click="setFont(fontLevel + 1)">A＋</button>
          </div>
        </div>

        <div v-if="toc.length" class="toc-card" :class="{ collapsed: tocCollapsed }">
          <button class="toc-toggle" type="button" @click="tocCollapsed = !tocCollapsed">
            <svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M8 6h13M8 12h13M8 18h13M3.5 6h.01M3.5 12h.01M3.5 18h.01"/></svg>
            目录
            <span class="toc-count">{{ toc.length }} 个小节</span>
            <svg class="chev" viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="m6 9 6 6 6-6"/></svg>
          </button>
          <ul v-show="!tocCollapsed" class="toc-list">
            <li v-for="item in toc" :key="item.id">
              <a :href="`#${item.id}`" class="toc-link" :class="[`lv-${item.level}`, { active: activeTocId === item.id }]" @click.prevent="scrollToHeading(item.id)">{{ item.text }}</a>
            </li>
          </ul>
        </div>

        <div ref="mdBodyRef" class="markdown-body" :class="fontClass" v-html="rendered"></div>

        <footer v-if="article.tags?.length" class="article-tags">
          <span class="tags-label">标签</span>
          <RouterLink v-for="tag in article.tags" :key="tag" :to="`/tag/${encodeURIComponent(tag)}`"># {{ tag }}</RouterLink>
        </footer>
      </article>

      <nav v-if="prevArticle || nextArticle" class="post-nav" aria-label="上下篇导航">
        <RouterLink v-if="prevArticle" class="nav-card" :to="`/article/${prevArticle.id}`">
          <small>← 上一篇</small>
          <strong>{{ prevArticle.title }}</strong>
        </RouterLink>
        <span v-else></span>
        <RouterLink v-if="nextArticle" class="nav-card next" :to="`/article/${nextArticle.id}`">
          <small>下一篇 →</small>
          <strong>{{ nextArticle.title }}</strong>
        </RouterLink>
      </nav>

      <CommentSection v-if="article.status !== 'draft'" :article-id="article.id" />

      <section v-if="related.length" class="related">
        <div class="related-head">
          <h2>相关文章</h2>
          <RouterLink :to="`/category/${encodeURIComponent(article.category)}`">更多「{{ article.category }}」→</RouterLink>
        </div>
        <div class="related-list">
          <ArticleCard v-for="item in related" :key="item.id" :article="item" compact />
        </div>
      </section>

      <el-image-viewer v-if="viewerVisible" :url-list="viewerList" :initial-index="viewerIndex" hide-on-click-modal @close="viewerVisible = false" />
    </template>

    <div v-else class="panel empty-box">
      <el-empty description="文章不存在、尚未发布或已被删除">
        <el-button type="primary" round @click="router.push('/')">返回首页</el-button>
      </el-empty>
    </div>
  </div>
</template>

<style scoped>
.article-page { position: relative; }
.reading-progress {
  position: fixed;
  top: 0;
  left: 0;
  height: 3px;
  z-index: 70;
  background: linear-gradient(90deg, var(--accent), var(--warm));
  border-radius: 0 3px 3px 0;
  pointer-events: none;
}
.crumbs { display: flex; align-items: center; gap: 8px; flex-wrap: wrap; margin-bottom: 16px; color: var(--muted); font-size: 13px; }
.crumbs a { transition: color 0.2s ease; }
.crumbs a:hover { color: var(--accent-strong); }
.crumbs .current { color: var(--ink-soft); }

.article-panel { padding: 40px 46px 36px; }
.article-head { margin-bottom: 6px; }
.head-top { display: flex; flex-wrap: wrap; gap: 8px; margin-bottom: 14px; }
.category-pill {
  display: inline-flex;
  align-items: center;
  padding: 4px 12px;
  border-radius: 999px;
  background: var(--accent-soft);
  color: var(--accent-strong);
  font-size: 12.5px;
  font-weight: 700;
  transition: background-color 0.2s ease;
}
.category-pill:hover { background: color-mix(in srgb, var(--accent) 20%, transparent); }
.draft-pill, .pin-pill { padding: 4px 12px; border-radius: 999px; font-size: 12px; font-weight: 600; }
.draft-pill { background: var(--warm-soft); color: var(--warm); }
.pin-pill { background: var(--surface-2); color: var(--muted); border: 1px solid var(--line); }
.article-head h1 {
  margin: 0 0 14px;
  font-family: var(--font-serif);
  font-size: clamp(29px, 4.2vw, 43px);
  font-weight: 800;
  line-height: 1.3;
  letter-spacing: 0.01em;
}
.summary {
  margin: 0 0 20px;
  padding-left: 16px;
  border-left: 3px solid var(--warm);
  color: var(--muted);
  font-size: 15.5px;
  line-height: 1.85;
}
.article-meta { display: flex; align-items: center; flex-wrap: wrap; gap: 8px 10px; color: var(--muted); font-size: 13px; }
.author { display: inline-flex; align-items: center; gap: 9px; margin-right: 4px; }
.author-avatar {
  width: 34px;
  height: 34px;
  display: grid;
  place-items: center;
  border-radius: 50%;
  background: linear-gradient(140deg, #127c6b, #0a4f44);
  color: #fff6e4;
  font-family: var(--font-serif);
  font-weight: 800;
  font-size: 16px;
}
.author > span:last-child { display: flex; flex-direction: column; line-height: 1.25; }
.author strong { color: var(--ink); font-size: 13.5px; }
.author em { font-style: normal; font-size: 11.5px; color: var(--muted); }
.meta-btn { border: 0; background: transparent; color: var(--accent-strong); font-weight: 600; font-size: 12.5px; cursor: pointer; padding: 2px 4px; }
.meta-btn:hover { text-decoration: underline; }
.dot { opacity: 0.55; }

.article-cover { display: block; width: 100%; max-height: 420px; object-fit: cover; border-radius: 18px; margin: 26px 0 6px; }
.article-banner {
  position: relative;
  height: 210px;
  margin: 26px 0 6px;
  border-radius: 18px;
  overflow: hidden;
  display: grid;
  place-items: center;
  isolation: isolate;
}
.article-banner::before,
.article-banner::after { content: ""; position: absolute; border-radius: 50%; border: 1.5px solid rgba(255, 255, 255, 0.25); pointer-events: none; }
.article-banner::before { width: 300px; height: 300px; right: -80px; top: -140px; box-shadow: 0 0 0 30px rgba(255, 255, 255, 0.07), 0 0 0 64px rgba(255, 255, 255, 0.04); }
.article-banner::after { width: 190px; height: 190px; left: -60px; bottom: -100px; box-shadow: 0 0 0 22px rgba(255, 255, 255, 0.07); }
.banner-glyph { font-family: var(--font-serif); font-size: 128px; font-weight: 800; color: rgba(255, 250, 240, 0.85); line-height: 1; text-shadow: 0 14px 34px rgba(0, 0, 0, 0.28); }
.banner-label { position: absolute; left: 20px; bottom: 16px; font-size: 11px; font-weight: 700; letter-spacing: 0.18em; color: rgba(255, 255, 255, 0.78); }

.article-actions { display: flex; align-items: center; flex-wrap: wrap; gap: 10px; margin: 24px 0 8px; padding-bottom: 22px; border-bottom: 1px solid var(--line); }
.action-btn {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 8px 16px;
  border-radius: 999px;
  border: 1px solid var(--line);
  background: var(--surface);
  color: var(--ink-soft);
  font-size: 13.5px;
  font-weight: 600;
  cursor: pointer;
  transition: color 0.2s ease, border-color 0.2s ease, background-color 0.2s ease, transform 0.15s ease;
}
.action-btn:hover { border-color: var(--accent); color: var(--accent-strong); background: var(--accent-soft); transform: translateY(-1px); }
.action-btn.active { color: var(--accent-strong); border-color: color-mix(in srgb, var(--accent) 50%, transparent); background: var(--accent-soft); }
.action-btn span { font-size: 12.5px; opacity: 0.8; }

.markdown-body { margin-top: 26px; }

.toc-card { margin: 18px 0 4px; border: 1px solid var(--line); border-radius: 14px; background: var(--surface-2); overflow: hidden; }
.toc-toggle {
  display: flex;
  align-items: center;
  gap: 8px;
  width: 100%;
  padding: 12px 18px;
  border: 0;
  background: transparent;
  color: var(--ink);
  font-family: inherit;
  font-weight: 700;
  font-size: 14px;
  cursor: pointer;
}
.toc-toggle svg { color: var(--accent-strong); }
.toc-count { font-weight: 500; font-size: 12px; color: var(--muted); }
.toc-toggle .chev { margin-left: auto; color: var(--muted); transition: transform 0.2s ease; }
.toc-card.collapsed .chev { transform: rotate(-90deg); }
.toc-list { list-style: none; margin: 0; padding: 2px 10px 14px; }
.toc-link {
  display: block;
  padding: 6px 12px;
  border-left: 2px solid transparent;
  border-radius: 0 8px 8px 0;
  color: var(--muted);
  font-size: 13.5px;
  line-height: 1.5;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
  transition: color 0.2s ease, background-color 0.2s ease, border-color 0.2s ease;
}
.toc-link:hover { color: var(--accent-strong); }
.toc-link.active { color: var(--accent-strong); border-left-color: var(--accent); background: var(--accent-soft); font-weight: 600; }
.toc-link.lv-3 { padding-left: 26px; font-size: 13px; }
.toc-link.lv-4 { padding-left: 40px; font-size: 12.5px; }

.reader-tools { display: inline-flex; align-items: center; gap: 6px; margin-left: auto; }
.tool-label { font-size: 12.5px; color: var(--muted); }
.font-btn {
  min-width: 38px;
  height: 34px;
  padding: 0 10px;
  border-radius: 10px;
  border: 1px solid var(--line);
  background: var(--surface);
  color: var(--ink-soft);
  font-weight: 700;
  font-size: 12.5px;
  cursor: pointer;
  transition: color 0.2s ease, border-color 0.2s ease, background-color 0.2s ease;
}
.font-btn:hover:not(:disabled) { color: var(--accent-strong); border-color: var(--accent); background: var(--accent-soft); }
.font-btn:disabled { opacity: 0.4; cursor: not-allowed; }

.article-tags { display: flex; align-items: center; flex-wrap: wrap; gap: 8px; margin-top: 30px; padding-top: 22px; border-top: 1px solid var(--line); }
.tags-label { font-size: 12.5px; color: var(--muted); letter-spacing: 0.08em; margin-right: 4px; }
.article-tags a {
  padding: 4px 12px;
  border-radius: 999px;
  background: var(--surface-2);
  border: 1px solid var(--line);
  color: var(--ink-soft);
  font-size: 12.5px;
  transition: color 0.2s ease, border-color 0.2s ease, background-color 0.2s ease;
}
.article-tags a:hover { color: var(--accent-strong); border-color: var(--accent); background: var(--accent-soft); }

.post-nav { display: grid; grid-template-columns: 1fr 1fr; gap: 14px; margin-top: 22px; }
.nav-card {
  display: flex;
  flex-direction: column;
  gap: 4px;
  padding: 16px 20px;
  border-radius: 16px;
  background: var(--surface);
  border: 1px solid var(--line);
  box-shadow: var(--shadow-sm);
  transition: border-color 0.2s ease, transform 0.2s ease, box-shadow 0.2s ease;
}
.nav-card:hover { border-color: var(--accent); transform: translateY(-2px); box-shadow: var(--shadow-md); }
.nav-card small { font-size: 12px; color: var(--muted); font-weight: 600; letter-spacing: 0.04em; }
.nav-card strong { font-family: var(--font-serif); font-size: 16px; font-weight: 700; line-height: 1.5; color: var(--ink); display: -webkit-box; -webkit-line-clamp: 1; -webkit-box-orient: vertical; overflow: hidden; }
.nav-card.next { text-align: right; }

.related { margin-top: 32px; }
.related-head { display: flex; align-items: baseline; justify-content: space-between; gap: 12px; margin-bottom: 14px; }
.related-head h2 { margin: 0; font-family: var(--font-serif); font-size: 23px; font-weight: 800; }
.related-head a { font-size: 13px; color: var(--accent-strong); font-weight: 600; }
.related-list { display: flex; flex-direction: column; gap: 12px; }

@media (max-width: 760px) {
  .article-panel { padding: 22px 18px 20px; }
  .article-banner { height: 150px; }
  .banner-glyph { font-size: 88px; }
  .summary { font-size: 14.5px; }
  .article-meta { font-size: 12.5px; }
  .post-nav { grid-template-columns: 1fr; }
  .nav-card.next { text-align: left; }
  .reader-tools { margin-left: 0; }
}
</style>
