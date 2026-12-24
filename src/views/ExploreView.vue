<script setup>
import { computed } from 'vue'
import { useBlogStore } from '../stores/blog'
import { formatDate, formatCount, toneFor } from '../utils/format'

const blog = useBlogStore()
const totals = computed(() => blog.stats)

const categoryCards = computed(() =>
  blog.categoryStats.map(cat => {
    const items = blog.publishedArticles
      .filter(item => item.category === cat.name)
      .sort((a, b) => String(b.date).localeCompare(String(a.date)))
    return { ...cat, latest: items[0], tone: toneFor(cat.name, 18) }
  })
)

const tags = computed(() => blog.tagStats)
const maxTagCount = computed(() => Math.max(1, ...tags.value.map(item => item.count)))
</script>

<template>
  <div class="page explore-page">
    <header class="explore-head">
      <div>
        <p class="eyebrow">EXPLORE · 探索</p>
        <h1 class="page-title">在分类与标签之间，<br />找到下一条想读的线索。</h1>
        <p class="page-subtitle">目前共有 {{ totals.published }} 篇文章，分布在 {{ totals.categories }} 个分类、{{ totals.tags }} 个标签中。</p>
      </div>
      <div class="head-stats panel">
        <div><strong>{{ totals.published }}</strong><span>篇文章</span></div>
        <div><strong>{{ formatCount(totals.views) }}</strong><span>累计阅读</span></div>
        <div><strong>{{ totals.comments }}</strong><span>条讨论</span></div>
      </div>
    </header>

    <section class="section">
      <div class="section-heading">
        <h2>浏览分类<span class="count">{{ categoryCards.length }} 个分类</span></h2>
      </div>
      <div v-if="categoryCards.length" class="category-grid">
        <RouterLink v-for="cat in categoryCards" :key="cat.name" class="cat-card" :to="`/category/${encodeURIComponent(cat.name)}`">
          <div class="cat-top">
            <span class="cat-icon" :style="{ background: cat.tone }">{{ cat.name.slice(0, 1) }}</span>
            <span class="cat-count">{{ cat.count }} 篇</span>
          </div>
          <h3>{{ cat.name }}</h3>
          <p v-if="cat.latest" class="cat-latest">
            最新 · {{ cat.latest.title }}
          </p>
          <span class="cat-arrow">进入分类 <b>→</b></span>
        </RouterLink>
      </div>
      <div v-else class="panel empty-box"><el-empty description="还没有分类，等待第一篇文章" /></div>
    </section>

    <section class="section">
      <div class="section-heading">
        <h2>标签云<span class="count">{{ tags.length }} 个标签</span></h2>
      </div>
      <div v-if="tags.length" class="panel tag-panel">
        <RouterLink
          v-for="tag in tags"
          :key="tag.name"
          class="tag-item"
          :class="{ hot: tag.count >= maxTagCount && tag.count > 1 }"
          :to="`/tag/${encodeURIComponent(tag.name)}`"
        >
          # {{ tag.name }}<em>{{ tag.count }}</em>
        </RouterLink>
      </div>
      <div v-else class="panel empty-box"><el-empty description="还没有标签" /></div>
    </section>

    <section class="section">
      <div class="section-heading">
        <h2>最近更新</h2>
        <RouterLink to="/archive" class="text-link">查看全部归档 →</RouterLink>
      </div>
      <div class="panel recent-list">
        <RouterLink v-for="(item, index) in blog.latestArticles.slice(0, 5)" :key="item.id" class="recent-item" :to="`/article/${item.id}`">
          <span class="recent-index">{{ String(index + 1).padStart(2, '0') }}</span>
          <div class="recent-main">
            <h3>{{ item.title }}</h3>
            <span>{{ formatDate(item.date) }} · {{ item.category }} · {{ formatCount(item.views) }} 阅读</span>
          </div>
          <span class="recent-arrow" aria-hidden="true">→</span>
        </RouterLink>
      </div>
    </section>
  </div>
</template>

<style scoped>
.explore-head { display: flex; align-items: flex-end; justify-content: space-between; gap: 28px; flex-wrap: wrap; margin-bottom: 34px; }
.explore-head .eyebrow { margin: 0 0 10px; }
.explore-head .page-title { margin-bottom: 12px; }
.explore-head .page-subtitle { margin: 0; }
.head-stats { display: flex; gap: 26px; padding: 20px 26px; }
.head-stats div { display: flex; flex-direction: column; align-items: center; gap: 2px; }
.head-stats strong { font-family: var(--font-serif); font-size: 26px; line-height: 1.2; color: var(--ink); }
.head-stats span { font-size: 12px; color: var(--muted); }

.section { margin-bottom: 34px; }
.category-grid { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 18px; }
.cat-card {
  display: flex;
  flex-direction: column;
  padding: 22px;
  background: var(--surface);
  border: 1px solid var(--line);
  border-radius: var(--radius-lg);
  box-shadow: var(--shadow-sm);
  transition: transform 0.25s ease, box-shadow 0.25s ease, border-color 0.25s ease;
}
.cat-card:hover { transform: translateY(-4px); box-shadow: var(--shadow-md); border-color: color-mix(in srgb, var(--accent) 40%, var(--line)); }
.cat-top { display: flex; align-items: center; justify-content: space-between; margin-bottom: 16px; }
.cat-icon {
  width: 46px;
  height: 46px;
  display: grid;
  place-items: center;
  border-radius: 14px;
  color: rgba(255, 250, 240, 0.94);
  font-family: var(--font-serif);
  font-size: 23px;
  font-weight: 800;
}
.cat-count { font-size: 12.5px; color: var(--muted); padding: 3px 10px; border-radius: 999px; background: var(--surface-2); border: 1px solid var(--line); }
.cat-card h3 { margin: 0 0 8px; font-family: var(--font-serif); font-size: 21px; font-weight: 800; }
.cat-latest { margin: 0 0 16px; color: var(--muted); font-size: 13px; line-height: 1.7; display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden; }
.cat-arrow { margin-top: auto; color: var(--accent-strong); font-size: 13px; font-weight: 700; }
.cat-arrow b { display: inline-block; transition: transform 0.2s ease; font-weight: 400; margin-left: 2px; }
.cat-card:hover .cat-arrow b { transform: translateX(4px); }

.tag-panel { display: flex; flex-wrap: wrap; gap: 10px; padding: 24px; }
.tag-item {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 7px 15px;
  border-radius: 999px;
  background: var(--surface-2);
  border: 1px solid var(--line);
  color: var(--ink-soft);
  font-size: 14px;
  transition: color 0.2s ease, border-color 0.2s ease, background-color 0.2s ease, transform 0.2s ease;
}
.tag-item em { font-style: normal; font-size: 11.5px; color: var(--muted); }
.tag-item:hover { color: var(--accent-strong); border-color: var(--accent); background: var(--accent-soft); transform: translateY(-2px); }
.tag-item.hot { color: var(--accent-strong); border-color: color-mix(in srgb, var(--accent) 35%, transparent); background: var(--accent-soft); font-weight: 600; }

.recent-list { padding: 10px 24px; }
.recent-item { display: flex; align-items: center; gap: 16px; padding: 16px 0; border-bottom: 1px solid var(--line); }
.recent-item:last-child { border-bottom: 0; }
.recent-index { font-family: var(--font-serif); font-style: italic; font-size: 20px; font-weight: 800; color: var(--warm); width: 30px; flex-shrink: 0; }
.recent-main { flex: 1; min-width: 0; }
.recent-main h3 { margin: 0 0 4px; font-family: var(--font-serif); font-size: 17.5px; font-weight: 700; line-height: 1.45; transition: color 0.2s ease; }
.recent-item:hover .recent-main h3 { color: var(--accent-strong); }
.recent-main span { font-size: 12.5px; color: var(--muted); }
.recent-arrow { color: var(--muted); transition: transform 0.2s ease, color 0.2s ease; }
.recent-item:hover .recent-arrow { transform: translateX(4px); color: var(--accent-strong); }

@media (max-width: 900px) {
  .category-grid { grid-template-columns: repeat(2, minmax(0, 1fr)); }
}
@media (max-width: 560px) {
  .category-grid { grid-template-columns: 1fr; }
  .head-stats { width: 100%; justify-content: space-between; gap: 10px; }
  .recent-list { padding: 6px 16px; }
}
</style>
