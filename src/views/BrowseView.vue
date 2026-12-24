<script setup>
import { computed, ref, watch } from 'vue'
import { useRoute } from 'vue-router'
import { useBlogStore } from '../stores/blog'
import ArticleCard from '../components/ArticleCard.vue'
import BlogSidebar from '../components/BlogSidebar.vue'
import { toneFor } from '../utils/format'

const props = defineProps({ mode: { type: String, required: true } })
const route = useRoute()
const blog = useBlogStore()

const page = ref(1)
const pageSize = 6
const value = computed(() => String(route.params.name || ''))
const isCategory = computed(() => props.mode === 'category')

const filtered = computed(() => {
  const list = blog.publishedArticles.filter(item =>
    isCategory.value ? item.category === value.value : (item.tags || []).includes(value.value)
  )
  return [...list].sort((a, b) => {
    if (a.pinned !== b.pinned) return a.pinned ? -1 : 1
    return String(b.date).localeCompare(String(a.date))
  })
})
const pageArticles = computed(() => filtered.value.slice((page.value - 1) * pageSize, page.value * pageSize))
const tone = computed(() => toneFor(value.value, 16))

watch(value, () => { page.value = 1 })
watch(filtered, list => {
  const max = Math.max(1, Math.ceil(list.length / pageSize))
  if (page.value > max) page.value = max
})
</script>

<template>
  <div class="page browse-page">
    <section class="browse-hero">
      <div class="hero-art" :style="{ background: tone }" aria-hidden="true">
        <span>{{ value.slice(0, 1) || '文' }}</span>
      </div>
      <div class="hero-text">
        <p class="eyebrow">{{ isCategory ? 'CATEGORY · 分类' : 'TAG · 标签' }}</p>
        <h1>{{ value }}</h1>
        <p class="page-subtitle">
          {{ isCategory ? '分类' : '标签' }}「{{ value }}」下共有 <strong>{{ filtered.length }}</strong> 篇文章
        </p>
        <RouterLink class="back-link" to="/explore">← 浏览全部分类与标签</RouterLink>
      </div>
    </section>

    <div class="content-grid">
      <section>
        <div class="section-heading">
          <h2>文章列表<span class="count">按发布时间排序</span></h2>
        </div>
        <div v-if="pageArticles.length" class="article-list">
          <ArticleCard v-for="item in pageArticles" :key="item.id" :article="item" />
        </div>
        <div v-else class="panel empty-box">
          <el-empty :description="`「${value}」下暂时还没有文章`">
            <el-button type="primary" round @click="$router.push('/explore')">去找找其他内容</el-button>
          </el-empty>
        </div>
        <div v-if="filtered.length > pageSize" class="pagination">
          <el-pagination v-model:current-page="page" background layout="prev, pager, next" :page-size="pageSize" :total="filtered.length" />
        </div>
      </section>
      <BlogSidebar />
    </div>
  </div>
</template>

<style scoped>
.browse-hero {
  display: flex;
  align-items: center;
  gap: 24px;
  padding: 30px 34px;
  margin-bottom: 26px;
  border-radius: var(--radius-xl);
  border: 1px solid var(--line);
  background:
    radial-gradient(420px 200px at 100% 0%, var(--warm-soft), transparent 70%),
    var(--surface);
  box-shadow: var(--shadow-sm);
}
.hero-art {
  flex-shrink: 0;
  width: 94px;
  height: 94px;
  border-radius: 24px;
  display: grid;
  place-items: center;
  font-family: var(--font-serif);
  font-size: 48px;
  font-weight: 800;
  color: rgba(255, 250, 240, 0.92);
  box-shadow: 0 16px 30px -18px rgba(0, 0, 0, 0.5);
}
.hero-text .eyebrow { margin: 0 0 8px; }
.hero-text h1 { margin: 0 0 6px; font-family: var(--font-serif); font-size: clamp(27px, 3.6vw, 38px); font-weight: 800; line-height: 1.3; overflow-wrap: anywhere; }
.hero-text .page-subtitle { margin: 0 0 12px; }
.hero-text .page-subtitle strong { color: var(--accent-strong); }
.back-link { color: var(--accent-strong); font-size: 13.5px; font-weight: 600; }
.back-link:hover { text-decoration: underline; }
.article-list { display: flex; flex-direction: column; gap: 18px; }

@media (max-width: 600px) {
  .browse-hero { padding: 22px 20px; gap: 16px; align-items: flex-start; }
  .hero-art { width: 64px; height: 64px; border-radius: 18px; font-size: 32px; }
}
</style>
