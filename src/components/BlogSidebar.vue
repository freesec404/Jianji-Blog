<script setup>
import { computed } from 'vue'
import { useRouter } from 'vue-router'
import { useBlogStore } from '../stores/blog'
import { formatCount, toneFor } from '../utils/format'

const blog = useBlogStore()
const router = useRouter()
const maxCount = computed(() => Math.max(1, ...blog.categoryStats.map(item => item.count)))
const topTags = computed(() => blog.tagStats.slice(0, 16))
const totals = computed(() => blog.stats)

function goRandom() {
  const pick = blog.randomPublished()
  if (!pick) return
  router.push(`/article/${pick.id}`)
}
</script>

<template>
  <aside class="sidebar">
    <section class="author-card panel">
      <div class="author-avatar">简</div>
      <div>
        <h3>简记 · 站长</h3>
        <p>慢慢写，认真记。这里收集学习笔记、工具心得与生活片段。</p>
      </div>
      <div class="author-stats">
        <div><strong>{{ totals.published }}</strong><span>篇文章</span></div>
        <div><strong>{{ formatCount(totals.views) }}</strong><span>次阅读</span></div>
        <div><strong>{{ totals.categories }}</strong><span>个分类</span></div>
      </div>
    </section>

    <section class="panel side-card">
      <div class="side-head">
        <h3>文章分类</h3>
        <RouterLink class="more" to="/explore">全部</RouterLink>
      </div>
      <ul v-if="blog.categoryStats.length" class="category-list">
        <li v-for="item in blog.categoryStats" :key="item.name">
          <RouterLink class="category-row" :to="`/category/${encodeURIComponent(item.name)}`">
            <span class="category-name">
              <i class="dot" :style="{ background: toneFor(item.name, 10) }"></i>
              {{ item.name }}
            </span>
            <span class="category-count">{{ item.count }} 篇</span>
          </RouterLink>
          <div class="bar"><span :style="{ width: `${Math.round((item.count / maxCount) * 100)}%` }"></span></div>
        </li>
      </ul>
      <p v-else class="side-empty">还没有分类</p>
    </section>

    <section class="panel side-card">
      <div class="side-head">
        <h3>热门标签</h3>
      </div>
      <div v-if="topTags.length" class="tag-cloud">
        <RouterLink v-for="tag in topTags" :key="tag.name" :to="`/tag/${encodeURIComponent(tag.name)}`">
          #{{ tag.name }}<em>{{ tag.count }}</em>
        </RouterLink>
      </div>
      <p v-else class="side-empty">还没有标签</p>
    </section>

    <section class="panel side-card">
      <div class="side-head">
        <h3>热门文章</h3>
        <span class="side-hint">按阅读量</span>
      </div>
      <ol v-if="blog.popularArticles.length" class="popular-list">
        <li v-for="(item, index) in blog.popularArticles" :key="item.id">
          <span class="rank">{{ String(index + 1).padStart(2, '0') }}</span>
          <div class="popular-main">
            <RouterLink :to="`/article/${item.id}`">{{ item.title }}</RouterLink>
            <span>{{ formatCount(item.views) }} 阅读 · {{ item.category }}</span>
          </div>
        </li>
      </ol>
      <p v-else class="side-empty">还没有文章</p>
    </section>

    <section v-if="blog.recentlyViewed.length" class="panel side-card">
      <div class="side-head">
        <h3>最近浏览</h3>
        <button class="clear-btn" type="button" @click="blog.clearViewHistory()">清空</button>
      </div>
      <ul class="history-list">
        <li v-for="item in blog.recentlyViewed" :key="item.id">
          <RouterLink :to="`/article/${item.id}`">{{ item.title }}</RouterLink>
          <span>{{ item.category }}</span>
        </li>
      </ul>
    </section>

    <section v-if="blog.publishedArticles.length > 1" class="panel side-card random-card">
      <button class="random-btn" type="button" @click="goRandom">
        <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="3" width="18" height="18" rx="4.5" /><circle cx="8.6" cy="8.6" r="1.5" fill="currentColor" stroke="none" /><circle cx="15.4" cy="8.6" r="1.5" fill="currentColor" stroke="none" /><circle cx="8.6" cy="15.4" r="1.5" fill="currentColor" stroke="none" /><circle cx="15.4" cy="15.4" r="1.5" fill="currentColor" stroke="none" /></svg>
        <span class="random-text"><strong>随便看看</strong><em>随机前往一篇往期文章</em></span>
        <span class="random-arrow">→</span>
      </button>
    </section>
  </aside>
</template>

<style scoped>
.sidebar { display: flex; flex-direction: column; gap: 18px; position: sticky; top: calc(var(--header-height) + 18px); }
.panel { padding: 22px; }
.author-card {
  display: grid;
  grid-template-columns: 56px 1fr;
  gap: 14px;
  background:
    radial-gradient(300px 160px at 100% 0%, var(--warm-soft), transparent 70%),
    var(--surface);
}
.author-avatar {
  width: 56px;
  height: 56px;
  border-radius: 18px;
  display: grid;
  place-items: center;
  font-family: var(--font-serif);
  font-size: 28px;
  font-weight: 800;
  color: #fff6e4;
  background: linear-gradient(140deg, #127c6b, #0a4f44);
  box-shadow: 0 12px 22px -12px rgba(15, 107, 92, 0.8);
}
.author-card h3 { margin: 2px 0 6px; font-family: var(--font-serif); font-size: 18px; font-weight: 800; }
.author-card p { margin: 0; color: var(--muted); font-size: 13px; line-height: 1.75; }
.author-stats {
  grid-column: 1 / -1;
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  margin-top: 6px;
  padding-top: 16px;
  border-top: 1px solid var(--line);
}
.author-stats div { display: flex; flex-direction: column; align-items: center; gap: 2px; }
.author-stats div + div { border-left: 1px solid var(--line); }
.author-stats strong { font-family: var(--font-serif); font-size: 21px; color: var(--ink); line-height: 1.2; }
.author-stats span { font-size: 12px; color: var(--muted); }

.side-head { display: flex; align-items: baseline; justify-content: space-between; margin-bottom: 16px; }
.side-head h3 { margin: 0; font-family: var(--font-serif); font-size: 18px; font-weight: 800; }
.more { font-size: 12.5px; color: var(--accent-strong); font-weight: 600; }
.side-hint { font-size: 12px; color: var(--muted); }
.side-empty { margin: 0; color: var(--muted); font-size: 13.5px; }

.category-list { list-style: none; margin: 0; padding: 0; display: flex; flex-direction: column; gap: 13px; }
.category-row { display: flex; justify-content: space-between; align-items: center; gap: 10px; font-size: 14px; }
.category-name { display: inline-flex; align-items: center; gap: 8px; color: var(--ink-soft); font-weight: 500; transition: color 0.2s ease; }
.category-row:hover .category-name { color: var(--accent-strong); }
.dot { width: 8px; height: 8px; border-radius: 50%; flex-shrink: 0; }
.category-count { font-size: 12px; color: var(--muted); white-space: nowrap; }
.bar { height: 4px; margin-top: 6px; border-radius: 99px; background: var(--surface-3); overflow: hidden; }
.bar span { display: block; height: 100%; border-radius: 99px; background: linear-gradient(90deg, var(--accent), color-mix(in srgb, var(--accent) 55%, var(--warm))); transition: width 0.4s ease; }

.tag-cloud { display: flex; flex-wrap: wrap; gap: 8px; }
.tag-cloud a {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  padding: 5px 11px;
  border-radius: 999px;
  background: var(--surface-2);
  border: 1px solid var(--line);
  font-size: 12.5px;
  color: var(--ink-soft);
  transition: border-color 0.2s ease, color 0.2s ease, background-color 0.2s ease;
}
.tag-cloud a:hover { border-color: var(--accent); color: var(--accent-strong); background: var(--accent-soft); }
.tag-cloud em { font-style: normal; font-size: 11px; color: var(--muted); }

.popular-list { list-style: none; margin: 0; padding: 0; display: flex; flex-direction: column; gap: 15px; }
.popular-list li { display: flex; gap: 12px; align-items: flex-start; }
.rank { font-family: var(--font-serif); font-style: italic; font-size: 19px; font-weight: 800; color: var(--warm); line-height: 1.3; flex-shrink: 0; }
.popular-main { display: flex; flex-direction: column; gap: 3px; min-width: 0; }
.popular-main a { font-size: 14px; font-weight: 600; line-height: 1.55; color: var(--ink); display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden; transition: color 0.2s ease; }
.popular-main a:hover { color: var(--accent-strong); }
.popular-main span { font-size: 12px; color: var(--muted); }

.clear-btn { border: 0; background: transparent; color: var(--muted); font-size: 12px; cursor: pointer; padding: 2px 4px; }
.clear-btn:hover { color: var(--warm); }
.history-list { list-style: none; margin: 0; padding: 0; display: flex; flex-direction: column; gap: 11px; }
.history-list li { display: flex; flex-direction: column; gap: 2px; }
.history-list a {
  font-size: 13.5px;
  font-weight: 600;
  color: var(--ink-soft);
  line-height: 1.5;
  display: -webkit-box;
  -webkit-line-clamp: 1;
  -webkit-box-orient: vertical;
  overflow: hidden;
  transition: color 0.2s ease;
}
.history-list a:hover { color: var(--accent-strong); }
.history-list span { font-size: 11.5px; color: var(--muted); }

.random-card { padding: 14px; }
.random-btn {
  display: flex;
  align-items: center;
  gap: 12px;
  width: 100%;
  padding: 11px 14px;
  border: 1px dashed color-mix(in srgb, var(--accent) 45%, var(--line));
  border-radius: 14px;
  background: var(--accent-soft);
  color: var(--accent-strong);
  cursor: pointer;
  transition: transform 0.2s ease, background-color 0.2s ease;
}
.random-btn:hover { transform: translateY(-1px); background: color-mix(in srgb, var(--accent) 14%, transparent); }
.random-text { display: flex; flex-direction: column; align-items: flex-start; gap: 2px; flex: 1; min-width: 0; }
.random-text strong { font-family: var(--font-serif); font-size: 14.5px; font-weight: 800; }
.random-text em { font-style: normal; font-size: 11.5px; color: var(--muted); }
.random-arrow { font-weight: 700; transition: transform 0.2s ease; }
.random-btn:hover .random-arrow { transform: translateX(3px); }

@media (max-width: 960px) {
  .sidebar { position: static; }
}
</style>
