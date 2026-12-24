<script setup>
import { computed } from 'vue'
import { useBlogStore } from '../stores/blog'
import { formatCount, monthDay } from '../utils/format'

const blog = useBlogStore()

const grouped = computed(() => {
  const map = new Map()
  const sorted = [...blog.publishedArticles].sort((a, b) => String(b.date).localeCompare(String(a.date)))
  for (const item of sorted) {
    const year = String(item.date || '').slice(0, 4) || '未归档'
    if (!map.has(year)) map.set(year, [])
    map.get(year).push(item)
  }
  return [...map.entries()].map(([year, items]) => ({ year, items }))
})

const yearSpan = computed(() => {
  const years = grouped.value.map(group => group.year).filter(year => /^\d{4}$/.test(year))
  if (!years.length) return ''
  return years[years.length - 1] === years[0] ? years[0] : `${years[years.length - 1]} — ${years[0]}`
})
</script>

<template>
  <div class="page archive-page">
    <header class="archive-head panel">
      <div>
        <p class="eyebrow">ARCHIVE · 归档</p>
        <h1 class="page-title">时间会留下痕迹。</h1>
        <p class="page-subtitle">这里按时间顺序收藏了所有公开文章，共 {{ blog.stats.published }} 篇。</p>
      </div>
      <div class="archive-years">
        <strong>{{ yearSpan || '—' }}</strong>
        <span>时间跨度</span>
      </div>
    </header>

    <div v-if="grouped.length" class="archive-body">
      <section v-for="group in grouped" :key="group.year" class="year-block">
        <div class="year-label">
          <span class="year">{{ group.year }}</span>
          <span class="year-count">{{ group.items.length }} 篇</span>
        </div>
        <ol class="timeline">
          <li v-for="item in group.items" :key="item.id">
            <span class="date">{{ monthDay(item.date) }}</span>
            <span class="node" aria-hidden="true"></span>
            <div class="entry">
              <RouterLink class="entry-title" :to="`/article/${item.id}`">{{ item.title }}</RouterLink>
              <span v-if="item.pinned" class="pin">置顶</span>
              <span class="entry-meta">
                <RouterLink :to="`/category/${encodeURIComponent(item.category)}`">{{ item.category }}</RouterLink>
                <em>·</em>
                <span>{{ formatCount(item.views) }} 阅读</span>
              </span>
            </div>
          </li>
        </ol>
      </section>
    </div>
    <div v-else class="panel empty-box">
      <el-empty description="还没有可以归档的文章" />
    </div>
  </div>
</template>

<style scoped>
.archive-head { display: flex; align-items: flex-end; justify-content: space-between; gap: 24px; flex-wrap: wrap; margin-bottom: 28px; padding: 34px 36px; }
.archive-head .eyebrow { margin: 0 0 8px; }
.archive-head .page-subtitle { margin: 0; }
.archive-years { display: flex; flex-direction: column; align-items: flex-end; gap: 2px; }
.archive-years strong { font-family: var(--font-serif); font-size: 26px; font-weight: 800; color: var(--accent-strong); letter-spacing: 0.02em; }
.archive-years span { font-size: 12px; color: var(--muted); letter-spacing: 0.08em; }

.archive-body { display: flex; flex-direction: column; gap: 34px; }
.year-block { display: grid; grid-template-columns: 150px minmax(0, 1fr); gap: 20px; }
.year-label { display: flex; flex-direction: column; gap: 2px; padding-top: 2px; }
.year-label .year { font-family: var(--font-serif); font-size: 38px; font-weight: 800; line-height: 1.1; color: var(--ink); letter-spacing: 0.02em; }
.year-label .year-count { font-size: 12.5px; color: var(--muted); }

.timeline { list-style: none; margin: 0; padding: 0 0 0 24px; border-left: 1px solid var(--line-strong); display: flex; flex-direction: column; gap: 6px; }
.timeline li { position: relative; display: flex; align-items: baseline; gap: 14px; padding: 12px 0; }
.timeline .date { width: 44px; flex-shrink: 0; font-family: var(--font-serif); font-size: 13px; color: var(--muted); letter-spacing: 0.03em; }
.timeline .node {
  position: absolute;
  left: -29px;
  top: 19px;
  width: 9px;
  height: 9px;
  border-radius: 50%;
  background: var(--surface);
  border: 2px solid var(--accent);
  transition: background-color 0.2s ease, transform 0.2s ease;
}
.timeline li:hover .node { background: var(--accent); transform: scale(1.2); }
.entry { flex: 1; min-width: 0; display: flex; flex-direction: column; gap: 4px; }
.entry-title { font-family: var(--font-serif); font-size: 18px; font-weight: 700; color: var(--ink); line-height: 1.5; transition: color 0.2s ease; }
.entry-title:hover { color: var(--accent-strong); }
.pin { align-self: flex-start; font-size: 11px; font-weight: 700; color: var(--warm); background: var(--warm-soft); padding: 1px 8px; border-radius: 999px; position: absolute; right: 0; top: 14px; }
.entry-meta { display: flex; flex-wrap: wrap; align-items: center; gap: 6px; font-size: 12.5px; color: var(--muted); }
.entry-meta a { color: var(--accent-strong); font-weight: 600; }
.entry-meta em { font-style: normal; opacity: 0.5; }

@media (max-width: 700px) {
  .archive-head { padding: 24px 20px; }
  .archive-years { align-items: flex-start; }
  .year-block { grid-template-columns: 1fr; gap: 6px; }
  .year-label { flex-direction: row; align-items: baseline; gap: 10px; }
  .year-label .year { font-size: 28px; }
  .timeline { padding-left: 18px; }
  .timeline .node { left: -23px; }
  .timeline li { gap: 10px; flex-wrap: wrap; }
  .entry { min-width: 60%; }
  .pin { position: static; align-self: flex-start; width: fit-content; }
}
</style>
