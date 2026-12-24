<script setup>
import { computed } from 'vue'
import { useBlogStore } from '../stores/blog'
import { formatCount, formatDate, highlightKeyword, toneFor } from '../utils/format'
import { readingTime } from '../utils/markdown'

const props = defineProps({
  article: { type: Object, required: true },
  compact: { type: Boolean, default: false },
  keyword: { type: String, default: '' }
})

const blog = useBlogStore()
const tone = computed(() => toneFor(props.article.category || props.article.title, 12))
const glyph = computed(() => String(props.article.title || '文').trim().slice(0, 1))
const minutes = computed(() => readingTime(props.article.content))
const totalLikes = computed(() => blog.likeCount(props.article))
const totalComments = computed(() => blog.commentCount(props.article.id))
const tags = computed(() => (props.article.tags || []).slice(0, 3))
const titleHtml = computed(() => highlightKeyword(props.article.title, props.keyword))
const summaryHtml = computed(() => highlightKeyword(props.article.summary || '', props.keyword))
</script>

<template>
  <article class="article-card" :class="{ compact }">
    <RouterLink class="thumb" :to="`/article/${article.id}`" :style="{ background: tone }" tabindex="-1" aria-hidden="true">
      <img v-if="article.cover" :src="article.cover" :alt="article.title" loading="lazy" />
      <span v-else class="thumb-glyph">{{ glyph }}</span>
      <span v-if="!compact" class="thumb-category">{{ article.category }}</span>
    </RouterLink>

    <div class="body">
      <div v-if="article.pinned && !compact" class="pinned">
        <svg viewBox="0 0 24 24" width="12" height="12" fill="currentColor"><path d="m12 2 2.9 6.3 6.9.8-5.1 4.7 1.4 6.8L12 17.2 5.9 20.6l1.4-6.8L2.2 9.1l6.9-.8L12 2Z"/></svg>
        置顶
      </div>
      <h2 class="title">
        <RouterLink :to="`/article/${article.id}`"><span v-html="titleHtml"></span></RouterLink>
      </h2>
      <p v-if="!compact && article.summary" class="summary" v-html="summaryHtml"></p>

      <div class="meta">
        <span class="meta-item">
          <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="5" width="18" height="16" rx="3"/><path d="M8 3v4M16 3v4M3 10h18"/></svg>
          {{ formatDate(article.date) }}
        </span>
        <span class="meta-item">
          <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3.2 2"/></svg>
          {{ minutes }} 分钟阅读
        </span>
        <span v-if="compact" class="meta-item category-text">{{ article.category }}</span>
      </div>

      <div v-if="!compact" class="tags">
        <RouterLink v-for="tag in tags" :key="tag" class="tag-chip" :to="`/tag/${encodeURIComponent(tag)}`"># {{ tag }}</RouterLink>
      </div>

      <div v-if="!compact" class="footer">
        <div class="stats">
          <span title="阅读量">
            <svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12Z"/><circle cx="12" cy="12" r="3"/></svg>
            {{ formatCount(article.views) }}
          </span>
          <span title="点赞数">
            <svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M20.8 5.6a5.2 5.2 0 0 0-7.4 0L12 7l-1.4-1.4a5.2 5.2 0 0 0-7.4 7.4L12 21l8.8-8a5.2 5.2 0 0 0 0-7.4Z"/></svg>
            {{ formatCount(totalLikes) }}
          </span>
          <span title="评论数">
            <svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M21 12a8 8 0 0 1-8 8H4l2.2-3.6A8 8 0 1 1 21 12Z"/></svg>
            {{ totalComments }}
          </span>
        </div>
        <RouterLink class="read-more" :to="`/article/${article.id}`">
          阅读全文
          <span aria-hidden="true">→</span>
        </RouterLink>
      </div>
    </div>
  </article>
</template>

<style scoped>
.article-card {
  position: relative;
  display: grid;
  grid-template-columns: 200px minmax(0, 1fr);
  gap: 22px;
  padding: 18px;
  background: var(--surface);
  border: 1px solid var(--line);
  border-radius: var(--radius-lg);
  box-shadow: var(--shadow-sm);
  transition: transform 0.25s ease, box-shadow 0.25s ease, border-color 0.25s ease;
}
.article-card:hover {
  transform: translateY(-3px);
  box-shadow: var(--shadow-md);
  border-color: color-mix(in srgb, var(--accent) 40%, var(--line));
}
.thumb {
  position: relative;
  display: block;
  min-height: 158px;
  border-radius: 14px;
  overflow: hidden;
  isolation: isolate;
}
.thumb img { position: absolute; inset: 0; width: 100%; height: 100%; object-fit: cover; transition: transform 0.5s ease; }
.article-card:hover .thumb img { transform: scale(1.05); }
.thumb-glyph {
  position: absolute;
  inset: 0;
  display: grid;
  place-items: center;
  font-family: var(--font-serif);
  font-size: 66px;
  font-weight: 800;
  color: rgba(255, 250, 240, 0.92);
  text-shadow: 0 8px 24px rgba(0, 0, 0, 0.25);
}
.thumb::after {
  content: "";
  position: absolute;
  width: 130px;
  height: 130px;
  right: -45px;
  bottom: -55px;
  border-radius: 50%;
  border: 1.5px solid rgba(255, 255, 255, 0.28);
  box-shadow: 0 0 0 18px rgba(255, 255, 255, 0.08);
  pointer-events: none;
}
.thumb-category {
  position: absolute;
  top: 10px;
  left: 10px;
  z-index: 1;
  padding: 3px 9px;
  border-radius: 999px;
  font-size: 11px;
  font-weight: 600;
  letter-spacing: 0.04em;
  color: #fff;
  background: rgba(12, 22, 20, 0.38);
  backdrop-filter: blur(6px);
}
.body { display: flex; flex-direction: column; min-width: 0; }
.pinned {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  align-self: flex-start;
  margin-bottom: 4px;
  padding: 2px 9px;
  border-radius: 999px;
  font-size: 11.5px;
  font-weight: 700;
  color: #92550f;
  background: var(--warm-soft);
}
html.dark .pinned { color: var(--warm); }
.title { margin: 2px 0 8px; font-family: var(--font-serif); font-size: 21px; line-height: 1.45; font-weight: 800; }
.title a { transition: color 0.2s ease; }
.title a:hover { color: var(--accent-strong); }
.summary {
  margin: 0 0 12px;
  color: var(--ink-soft);
  font-size: 14.5px;
  line-height: 1.8;
  display: -webkit-box;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
  overflow: hidden;
}
.meta { display: flex; flex-wrap: wrap; align-items: center; gap: 6px 14px; color: var(--muted); font-size: 12.5px; }
.meta-item { display: inline-flex; align-items: center; gap: 5px; }
.meta-item svg { opacity: 0.8; }
.category-text { color: var(--accent-strong); font-weight: 600; }
.tags { display: flex; flex-wrap: wrap; gap: 8px; margin-top: 14px; }
.tag-chip {
  padding: 3px 10px;
  border-radius: 999px;
  background: var(--surface-2);
  border: 1px solid var(--line);
  color: var(--ink-soft);
  font-size: 12px;
  transition: color 0.2s ease, border-color 0.2s ease, background-color 0.2s ease;
}
.tag-chip:hover { color: var(--accent-strong); border-color: var(--accent); background: var(--accent-soft); }
.footer { margin-top: auto; padding-top: 14px; display: flex; align-items: center; justify-content: space-between; gap: 10px; flex-wrap: wrap; }
.stats { display: flex; gap: 15px; color: var(--muted); font-size: 12.5px; }
.stats span { display: inline-flex; align-items: center; gap: 5px; }
.read-more { color: var(--accent-strong); font-size: 13.5px; font-weight: 700; display: inline-flex; align-items: center; gap: 6px; }
.read-more span { transition: transform 0.2s ease; }
.article-card:hover .read-more span { transform: translateX(3px); }

.compact { grid-template-columns: 116px minmax(0, 1fr); gap: 14px; padding: 12px; border-radius: 16px; box-shadow: none; }
.compact .thumb { min-height: 92px; border-radius: 11px; }
.compact .thumb-glyph { font-size: 36px; }
.compact .title { font-size: 15.5px; margin: 0 0 8px; display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden; }
.compact .meta { gap: 4px 8px; font-size: 11.5px; }
.compact .meta-item:first-child { display: none; }

@media (max-width: 640px) {
  .article-card { grid-template-columns: 1fr; gap: 14px; padding: 14px; }
  .thumb { min-height: 0; aspect-ratio: 16 / 7.5; }
  .thumb-glyph { font-size: 54px; }
  .title { font-size: 19px; }
  .compact { grid-template-columns: 104px minmax(0, 1fr); gap: 12px; padding: 10px; }
  .compact .thumb { aspect-ratio: auto; min-height: 86px; }
}
</style>
