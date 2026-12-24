<script setup>
import { computed, ref, watch } from 'vue'
import { useBlogStore } from '../stores/blog'
import ArticleCard from '../components/ArticleCard.vue'
import BlogSidebar from '../components/BlogSidebar.vue'
import { formatCount } from '../utils/format'

const blog = useBlogStore()
const keyword = ref('')
const category = ref('')
const sort = ref('latest')
const page = ref(1)
const pageSize = 6

const heroTags = ['Vue3', 'Vite', 'CSS', 'Pinia']

const filtered = computed(() => {
  const key = keyword.value.trim().toLowerCase()
  let list = [...blog.publishedArticles]
  if (category.value) list = list.filter(item => item.category === category.value)
  if (key) {
    list = list.filter(item =>
      [item.title, item.summary, item.content, item.category, ...(item.tags || [])]
        .join(' ').toLowerCase().includes(key)
    )
  }
  if (sort.value === 'views') list.sort((a, b) => (b.views || 0) - (a.views || 0))
  else if (sort.value === 'likes') list.sort((a, b) => blog.likeCount(b) - blog.likeCount(a))
  else {
    list.sort((a, b) => {
      if (a.pinned !== b.pinned) return a.pinned ? -1 : 1
      return String(b.date).localeCompare(String(a.date)) || String(b.id).localeCompare(String(a.id))
    })
  }
  return list
})

const pageArticles = computed(() => filtered.value.slice((page.value - 1) * pageSize, page.value * pageSize))
const hasFilter = computed(() => Boolean(keyword.value.trim() || category.value || sort.value !== 'latest'))

watch([keyword, category, sort], () => { page.value = 1 })
watch(filtered, list => {
  const totalPages = Math.max(1, Math.ceil(list.length / pageSize))
  if (page.value > totalPages) page.value = totalPages
})

function scrollToFeed() {
  document.querySelector('#article-list')?.scrollIntoView({ behavior: 'smooth', block: 'start' })
}
function searchFromHero() {
  page.value = 1
  scrollToFeed()
}
function useHeroTag(tag) {
  keyword.value = tag
  category.value = ''
  sort.value = 'latest'
  searchFromHero()
}
function clearFilters() {
  keyword.value = ''
  category.value = ''
  sort.value = 'latest'
  page.value = 1
}
</script>

<template>
  <div class="page home-page">
    <section class="hero">
      <div class="hero-watermark" aria-hidden="true">记</div>
      <div class="hero-content">
        <p class="hero-eyebrow">PERSONAL BLOG · 记录与分享</p>
        <h1>记录学习，<br /><em>也记录生活。</em></h1>
        <p class="hero-desc">
          把零散的思考整理成文字，把走过的路留成坐标。这里是一方安静的小天地，关于前端、工具与日常。
        </p>

        <div class="search-bar">
          <el-input
            v-model="keyword"
            class="search-input"
            clearable
            placeholder="搜索文章标题、正文或标签…"
            @keyup.enter="searchFromHero"
          >
            <template #prefix>
              <svg viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round">
                <circle cx="11" cy="11" r="7" /><path d="m20 20-3.2-3.2" />
              </svg>
            </template>
          </el-input>
          <button class="search-btn" type="button" @click="searchFromHero">搜索文章</button>
        </div>

        <div class="hero-tags">
          <span>试试：</span>
          <button v-for="tag in heroTags" :key="tag" type="button" @click="useHeroTag(tag)"># {{ tag }}</button>
        </div>

        <div class="hero-stats">
          <div><strong>{{ blog.stats.published }}</strong><span>篇文章</span></div>
          <div><strong>{{ blog.stats.categories }}</strong><span>个分类</span></div>
          <div><strong>{{ blog.stats.tags }}</strong><span>个标签</span></div>
          <div><strong>{{ formatCount(blog.stats.views) }}</strong><span>次阅读</span></div>
        </div>
      </div>
    </section>

    <div class="content-grid">
      <section id="article-list" class="feed">
        <div class="feed-head">
          <div class="feed-title">
            <h2>{{ hasFilter ? '筛选结果' : '精选文章' }}</h2>
            <span class="count">共 {{ filtered.length }} 篇</span>
          </div>
          <div class="feed-controls">
            <el-select v-model="category" placeholder="全部分类" clearable style="width: 138px" aria-label="按分类筛选">
              <el-option v-for="item in blog.categories" :key="item" :label="item" :value="item" />
            </el-select>
            <el-select v-model="sort" aria-label="排序方式" style="width: 138px">
              <el-option label="按时间排序" value="latest" />
              <el-option label="最多阅读" value="views" />
              <el-option label="最多点赞" value="likes" />
            </el-select>
          </div>
        </div>

        <div v-if="keyword.trim()" class="active-filter">
          <span>当前搜索：</span>
          <strong>「{{ keyword.trim() }}」</strong>
          <button type="button" @click="keyword = ''">清除</button>
        </div>

        <div v-if="pageArticles.length" class="article-list">
          <ArticleCard v-for="item in pageArticles" :key="item.id" :article="item" :keyword="keyword.trim()" />
        </div>
        <div v-else class="panel empty-box">
          <el-empty description="没有找到相关文章，换个关键词试试吧">
            <el-button type="primary" round @click="clearFilters">清空筛选条件</el-button>
          </el-empty>
        </div>

        <div v-if="filtered.length > pageSize" class="pagination">
          <el-pagination
            v-model:current-page="page"
            background
            layout="prev, pager, next"
            :page-size="pageSize"
            :total="filtered.length"
          />
        </div>
      </section>

      <BlogSidebar />
    </div>
  </div>
</template>

<style scoped>
.hero {
  position: relative;
  overflow: hidden;
  border-radius: var(--radius-xl);
  padding: 56px 52px 46px;
  margin-bottom: 30px;
  color: #f4faf7;
  background:
    radial-gradient(600px 360px at 92% 0%, rgba(255, 190, 120, 0.35), transparent 65%),
    radial-gradient(500px 340px at 0% 100%, rgba(48, 170, 150, 0.45), transparent 70%),
    linear-gradient(135deg, #103d35 0%, #0f6b5c 56%, #2a8f7c 100%);
  box-shadow: var(--shadow-lg);
}
html.dark .hero {
  background:
    radial-gradient(600px 360px at 92% 0%, rgba(255, 160, 90, 0.18), transparent 65%),
    radial-gradient(500px 340px at 0% 100%, rgba(48, 170, 150, 0.22), transparent 70%),
    linear-gradient(135deg, #0c2a25 0%, #0d443c 58%, #155f53 100%);
}
.hero::before {
  content: "";
  position: absolute;
  inset: 0;
  background-image: radial-gradient(rgba(255, 255, 255, 0.14) 1px, transparent 1px);
  background-size: 22px 22px;
  mask-image: linear-gradient(100deg, transparent 20%, #000 95%);
  opacity: 0.5;
  pointer-events: none;
}
.hero-watermark {
  position: absolute;
  right: 28px;
  bottom: -70px;
  font-family: var(--font-serif);
  font-size: 310px;
  font-weight: 800;
  line-height: 1;
  color: rgba(255, 255, 255, 0.06);
  pointer-events: none;
  user-select: none;
}
.hero-content { position: relative; z-index: 1; max-width: 720px; }
.hero-eyebrow {
  margin: 0;
  font-size: 12px;
  font-weight: 700;
  letter-spacing: 0.22em;
  color: rgba(255, 255, 255, 0.68);
}
.hero h1 {
  margin: 16px 0 16px;
  font-family: var(--font-serif);
  font-size: clamp(34px, 5vw, 56px);
  font-weight: 800;
  line-height: 1.22;
  letter-spacing: 0.01em;
  color: #fbfdfb;
}
.hero h1 em { font-style: normal; color: #ffdca8; }
.hero-desc {
  margin: 0;
  max-width: 540px;
  font-size: 15.5px;
  line-height: 1.9;
  color: rgba(240, 250, 247, 0.8);
}

.search-bar {
  display: flex;
  align-items: center;
  gap: 8px;
  max-width: 620px;
  margin-top: 30px;
  padding: 7px;
  border-radius: 18px;
  background: rgba(255, 255, 255, 0.13);
  border: 1px solid rgba(255, 255, 255, 0.24);
  backdrop-filter: blur(10px);
  transition: background-color 0.2s ease, border-color 0.2s ease;
}
.search-bar:focus-within { background: rgba(255, 255, 255, 0.18); border-color: rgba(255, 255, 255, 0.45); }
.search-input { flex: 1; min-width: 0; }
.search-input :deep(.el-input__wrapper) {
  background: transparent !important;
  box-shadow: none !important;
  padding: 4px 10px;
}
.search-input :deep(.el-input__inner) { color: #fff; font-size: 15px; height: 36px; }
.search-input :deep(.el-input__inner::placeholder) { color: rgba(255, 255, 255, 0.62); }
.search-input :deep(.el-input__prefix) { color: rgba(255, 255, 255, 0.75); }
.search-input :deep(.el-input__clear) { color: rgba(255, 255, 255, 0.75); }
.search-btn {
  flex-shrink: 0;
  height: 40px;
  padding: 0 20px;
  border: 0;
  border-radius: 12px;
  background: linear-gradient(135deg, #ffe2b0, #ffc987);
  color: #143f36;
  font-weight: 700;
  font-size: 14px;
  cursor: pointer;
  box-shadow: 0 8px 18px -10px rgba(0, 0, 0, 0.45);
  transition: transform 0.15s ease, box-shadow 0.2s ease;
}
.search-btn:hover { transform: translateY(-1px); box-shadow: 0 12px 22px -10px rgba(0, 0, 0, 0.5); }

.hero-tags { display: flex; flex-wrap: wrap; align-items: center; gap: 8px; margin-top: 14px; font-size: 12.5px; color: rgba(255, 255, 255, 0.62); }
.hero-tags button {
  padding: 3px 11px;
  border-radius: 999px;
  border: 1px solid rgba(255, 255, 255, 0.22);
  background: rgba(255, 255, 255, 0.07);
  color: rgba(255, 255, 255, 0.86);
  font-size: 12.5px;
  cursor: pointer;
  transition: background-color 0.2s ease, border-color 0.2s ease;
}
.hero-tags button:hover { background: rgba(255, 255, 255, 0.18); border-color: rgba(255, 255, 255, 0.4); }

.hero-stats { display: flex; flex-wrap: wrap; gap: 14px 40px; margin-top: 34px; }
.hero-stats div { display: flex; flex-direction: column; }
.hero-stats strong { font-family: var(--font-serif); font-size: 27px; line-height: 1.2; color: #fff; }
.hero-stats span { margin-top: 4px; font-size: 12px; letter-spacing: 0.06em; color: rgba(255, 255, 255, 0.62); }

.feed-head { display: flex; align-items: center; justify-content: space-between; gap: 14px; flex-wrap: wrap; margin-bottom: 18px; }
.feed-title { display: flex; align-items: baseline; gap: 10px; }
.feed-title h2 { margin: 0; font-family: var(--font-serif); font-size: 26px; font-weight: 800; }
.feed-title .count { font-size: 13px; color: var(--muted); }
.feed-controls { display: flex; gap: 10px; flex-wrap: wrap; }

.active-filter {
  display: flex;
  align-items: center;
  gap: 6px;
  flex-wrap: wrap;
  margin-bottom: 16px;
  padding: 10px 16px;
  border-radius: 12px;
  background: var(--accent-soft);
  border: 1px solid color-mix(in srgb, var(--accent) 24%, transparent);
  color: var(--ink-soft);
  font-size: 13.5px;
}
.active-filter strong { color: var(--accent-strong); }
.active-filter button { margin-left: auto; border: 0; background: transparent; color: var(--accent-strong); font-weight: 600; cursor: pointer; font-size: 13px; }

.article-list { display: flex; flex-direction: column; gap: 18px; }

@media (max-width: 760px) {
  .hero { padding: 34px 22px 30px; border-radius: 22px; margin-bottom: 22px; }
  .hero-watermark { font-size: 200px; right: -10px; bottom: -40px; }
  .hero-desc { font-size: 14px; }
  .search-bar { padding: 5px; border-radius: 15px; margin-top: 22px; }
  .search-btn { padding: 0 14px; font-size: 13.5px; }
  .hero-stats { gap: 12px 26px; margin-top: 26px; }
  .hero-stats strong { font-size: 23px; }
  .feed-title h2 { font-size: 22px; }
  .feed-controls { width: 100%; }
  .feed-controls :deep(.el-select) { flex: 1; width: auto !important; }
}
</style>
