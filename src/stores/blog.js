import { computed, ref } from 'vue'
import { defineStore } from 'pinia'
import { todayStr, uid } from '../utils/format'

const ARTICLES_KEY = 'blog-articles'
const COMMENTS_KEY = 'blog-comments'
const FAVORITES_KEY = 'blog-favorites'
const VIEWED_KEY = 'blog-viewed-ids'
const HISTORY_KEY = 'blog-view-history'

const initialArticles = [
  {
    id: 1,
    title: '从零开始认识 Vue3',
    summary: '记录 Vue3 组合式 API、响应式数据和组件开发的基础知识，以及我在这个小博客里的实践。',
    content: [
      '## 为什么选择组合式 API',
      '',
      'Vue3 是渐进式 JavaScript 框架。组合式 API 通过 `setup`、`ref`、`computed` 等功能，把同一功能的逻辑放在一起，让组件在面对复杂交互时依然清晰。',
      '',
      '## 本项目的实践',
      '',
      '- 页面拆分为独立组件，公共布局与卡片复用',
      '- 状态统一交给 Pinia 管理，组件只关心展示',
      '- 使用 Vue Router 的权限守卫保护个人中心与后台',
      '',
      '> 先写出能运行的版本，再逐步打磨结构与细节。',
      '',
      '```js',
      "import { ref, computed } from 'vue'",
      '',
      'const count = ref(0)',
      'const double = computed(() => count.value * 2)',
      '```',
      '',
      '试着把一个小功能从头到尾做完，比只阅读文档更容易形成自己的理解。'
    ].join('\n'),
    category: '前端开发',
    tags: ['Vue3', '前端', '组合式 API'],
    date: '2026-12-01',
    cover: '',
    views: 286,
    likes: 24,
    likedBy: [],
    pinned: true,
    status: 'published'
  },
  {
    id: 2,
    title: 'Vite 项目开发记录',
    summary: '使用 Vite 创建开发环境，了解依赖安装、启动、打包流程，以及几个常用的小技巧。',
    content: [
      'Vite 提供本地开发服务器和生产构建能力。项目通过 npm 管理依赖，使用 `npm run dev` 启动开发服务器，使用 `npm run build` 生成发布文件。',
      '',
      '## 一个典型的工作流',
      '',
      '1. 修改页面或组件代码',
      '2. 浏览器通过热更新即时看到变化',
      '3. 完成功能后执行构建，检查产物是否正常',
      '',
      '## 值得记住的环境变量',
      '',
      '只有以 `VITE_` 开头的变量才会暴露给客户端代码。本项目用 `VITE_API_BASE_URL` 预留了接口地址，但演示数据仍然保存在浏览器本地。',
      '',
      '```bash',
      'npm run dev',
      'npm run build',
      'npm run preview',
      '```',
      '',
      '工具的价值在于减少重复劳动，把时间留给真正需要思考的部分。'
    ].join('\n'),
    category: '工具使用',
    tags: ['Vite', '工程化', '构建'],
    date: '2026-12-05',
    cover: '',
    views: 194,
    likes: 16,
    likedBy: [],
    pinned: false,
    status: 'published'
  },
  {
    id: 3,
    title: 'CSS 响应式布局基础',
    summary: '通过 Flex、Grid 和媒体查询，让页面在不同尺寸的屏幕上都有舒适的阅读体验。',
    content: [
      '响应式布局根据视口宽度调整内容区域。桌面端可以采用多列布局，窄屏设备将侧栏调整到文章列表下方。',
      '',
      '## 三个常用的布局工具',
      '',
      '- **Flex**：适合导航、按钮组、卡片内部的一维排列',
      '- **Grid**：适合整体页面骨架和卡片网格',
      '- **媒体查询**：在关键断点处重新组织内容',
      '',
      '```css',
      '.content-grid {',
      '  display: grid;',
      '  grid-template-columns: minmax(0, 1fr) 300px;',
      '  gap: 24px;',
      '}',
      '',
      '@media (max-width: 960px) {',
      '  .content-grid { grid-template-columns: 1fr; }',
      '}',
      '```',
      '',
      '### 一点经验',
      '',
      '不要一开始就为所有设备写样式。先把内容的层级关系理顺，再让布局去适应内容，而不是反过来。',
      '',
      '这次升级中，我还用 CSS 变量统一了颜色和圆角，这样切换深色模式只需要替换一组变量。'
    ].join('\n'),
    category: '页面设计',
    tags: ['CSS', '响应式', '设计'],
    date: '2026-12-10',
    cover: '',
    views: 152,
    likes: 12,
    likedBy: [],
    pinned: false,
    status: 'published'
  },
  {
    id: 4,
    title: '用 Pinia 管理应用状态',
    summary: '什么时候需要全局状态？用 Pinia 拆分用户、文章和界面偏好，让组件保持轻量。',
    content: [
      '当多个页面需要共享同一份数据时，把状态放进 Pinia 的 Store 是一个清晰的选择。',
      '',
      '## 本项目的三个 Store',
      '',
      '1. `user`：用户登录态、资料与权限',
      '2. `blog`：文章、评论、收藏、点赞和阅读量',
      '3. `ui`：主题偏好等界面状态',
      '',
      '> 组件只负责展示和触发动作，数据规则放在 Store 中。',
      '',
      '## 保持旧数据兼容',
      '',
      '升级时我保留了原来的 `blog-articles` 存储键，并对旧文章缺少的字段补上默认值。这样已经写过的文章不会丢失，新功能也能直接使用。',
      '',
      '```js',
      "function toggleLike(id, username) {",
      '  const article = articles.value.find(item => item.id === id)',
      '  // 切换当前用户的点赞状态并持久化',
      '}',
      '```'
    ].join('\n'),
    category: '前端开发',
    tags: ['Pinia', '状态管理', 'Vue3'],
    date: '2026-12-14',
    cover: '',
    views: 118,
    likes: 9,
    likedBy: [],
    pinned: false,
    status: 'published'
  },
  {
    id: 5,
    title: 'Git 协作与分支实践',
    summary: '从一次提交到一次合并，整理我在团队协作中常用的 Git 流程与排查思路。',
    content: [
      'Git 不只是一个备份工具，更是记录思考过程的方式。一次清晰的提交，应该让后来的人看懂你改了什么、为什么改。',
      '',
      '## 日常流程',
      '',
      '- 开始新功能前，先从主分支创建自己的分支',
      '- 小步提交，提交说明写清楚动机',
      '- 合并前同步主分支，解决冲突并跑一遍测试',
      '',
      '```bash',
      'git switch -c feature/blog-upgrade',
      'git add .',
      'git commit -m "feat: 升级博客首页与文章详情"',
      '```',
      '',
      '遇到问题时，先看状态再动手：`git status` 和 `git diff` 往往比记忆更可靠。'
    ].join('\n'),
    category: '工具使用',
    tags: ['Git', '协作', '工程化'],
    date: '2026-12-18',
    cover: '',
    views: 86,
    likes: 7,
    likedBy: [],
    pinned: false,
    status: 'published'
  },
  {
    id: 6,
    title: '我的十二月阅读清单',
    summary: '记录这个月读过的几篇文章和一点读书笔记，也提醒自己把输入变成输出。',
    content: [
      '这个月给自己定了一个小目标：每周认真读完两篇长文，并写下三句话的总结。',
      '',
      '## 清单',
      '',
      '- 《设计中的设计》：重新理解「留白」不是空，而是让内容更有呼吸感',
      '- 《JavaScript 高级程序设计》：把原型与闭包再梳理一遍',
      '- MDN 的 CSS Grid 指南：边看边改这个博客的布局',
      '',
      '读书笔记不必面面俱到，能解决自己当下一个小问题就足够有价值。',
      '',
      '> 十二月的最后一周，把这个博客的首页重新设计了一遍，算是今年给自己的一个小礼物。'
    ].join('\n'),
    category: '学习笔记',
    tags: ['阅读', '随笔', '成长'],
    date: '2026-12-21',
    cover: '',
    views: 64,
    likes: 11,
    likedBy: [],
    pinned: false,
    status: 'published'
  }
]

function safeParse(key, fallback) {
  try {
    const raw = localStorage.getItem(key)
    return raw ? JSON.parse(raw) : fallback
  } catch {
    return fallback
  }
}

function normalizeArticle(item) {
  const source = item && typeof item === 'object' ? item : {}
  const tags = Array.isArray(source.tags)
    ? source.tags.map(tag => String(tag).trim()).filter(Boolean)
    : []
  return {
    id: source.id ?? uid('a'),
    title: String(source.title || '未命名文章'),
    summary: String(source.summary || ''),
    content: String(source.content || ''),
    category: String(source.category || '未分类'),
    tags: [...new Set(tags)],
    date: String(source.date || todayStr()),
    cover: String(source.cover || ''),
    views: Number.isFinite(Number(source.views)) ? Math.max(0, Math.floor(Number(source.views))) : 0,
    likes: Number.isFinite(Number(source.likes)) ? Math.max(0, Math.floor(Number(source.likes))) : 0,
    likedBy: Array.isArray(source.likedBy) ? [...new Set(source.likedBy.map(String))] : [],
    pinned: Boolean(source.pinned),
    status: source.status === 'draft' ? 'draft' : 'published',
    updatedAt: String(source.updatedAt || source.date || todayStr())
  }
}

function loadArticles() {
  const saved = safeParse(ARTICLES_KEY, null)
  if (!Array.isArray(saved)) return initialArticles.map(normalizeArticle)
  return saved.map(normalizeArticle)
}

function loadComments() {
  const saved = safeParse(COMMENTS_KEY, [])
  if (!Array.isArray(saved)) return []
  return saved
    .filter(item => item && typeof item === 'object')
    .map(item => ({
      id: item.id ?? uid('c'),
      articleId: String(item.articleId ?? ''),
      username: String(item.username || '访客'),
      nickname: String(item.nickname || item.username || '访客'),
      content: String(item.content || ''),
      createdAt: String(item.createdAt || new Date().toISOString())
    }))
}

function loadFavorites() {
  const saved = safeParse(FAVORITES_KEY, {})
  if (!saved || typeof saved !== 'object' || Array.isArray(saved)) return {}
  const result = {}
  for (const [username, ids] of Object.entries(saved)) {
    if (Array.isArray(ids)) result[username] = [...new Set(ids.map(String))]
  }
  return result
}

function loadViewHistory() {
  const saved = safeParse(HISTORY_KEY, [])
  if (!Array.isArray(saved)) return []
  return [...new Set(saved.map(String))].slice(0, 8)
}

export const useBlogStore = defineStore('blog', () => {
  const articles = ref(loadArticles())
  const comments = ref(loadComments())
  const favorites = ref(loadFavorites())
  const viewHistory = ref(loadViewHistory())

  const readViewed = () => {
    try {
      const raw = sessionStorage.getItem(VIEWED_KEY)
      const list = raw ? JSON.parse(raw) : []
      return Array.isArray(list) ? list.map(String) : []
    } catch { return [] }
  }
  const viewedIds = new Set(readViewed())
  const persistViewed = () => {
    try { sessionStorage.setItem(VIEWED_KEY, JSON.stringify([...viewedIds])) } catch { /* 忽略 */ }
  }

  function persist() {
    try { localStorage.setItem(ARTICLES_KEY, JSON.stringify(articles.value)) } catch { /* 忽略 */ }
  }
  function persistComments() {
    try { localStorage.setItem(COMMENTS_KEY, JSON.stringify(comments.value)) } catch { /* 忽略 */ }
  }
  function persistFavorites() {
    try { localStorage.setItem(FAVORITES_KEY, JSON.stringify(favorites.value)) } catch { /* 忽略 */ }
  }
  function persistHistory() {
    try { localStorage.setItem(HISTORY_KEY, JSON.stringify(viewHistory.value)) } catch { /* 忽略 */ }
  }

  const publishedArticles = computed(() => articles.value.filter(item => item.status !== 'draft'))

  const categories = computed(() => [...new Set(publishedArticles.value.map(item => item.category).filter(Boolean))])

  const tags = computed(() => [...new Set(publishedArticles.value.flatMap(item => item.tags || []))])

  const categoryStats = computed(() => {
    const map = new Map()
    for (const item of publishedArticles.value) {
      map.set(item.category, (map.get(item.category) || 0) + 1)
    }
    return [...map.entries()].map(([name, count]) => ({ name, count })).sort((a, b) => b.count - a.count || a.name.localeCompare(b.name, 'zh'))
  })

  const tagStats = computed(() => {
    const map = new Map()
    for (const item of publishedArticles.value) {
      for (const tag of item.tags || []) map.set(tag, (map.get(tag) || 0) + 1)
    }
    return [...map.entries()].map(([name, count]) => ({ name, count })).sort((a, b) => b.count - a.count || a.name.localeCompare(b.name, 'zh'))
  })

  const popularArticles = computed(() =>
    [...publishedArticles.value]
      .sort((a, b) => b.views - a.views || b.likes - a.likes)
      .slice(0, 5)
  )

  const recentlyViewed = computed(() =>
    viewHistory.value
      .map(id => getPublished(id))
      .filter(Boolean)
      .slice(0, 6)
  )

  const latestArticles = computed(() =>
    [...publishedArticles.value].sort((a, b) => {
      if (a.pinned !== b.pinned) return a.pinned ? -1 : 1
      return String(b.date).localeCompare(String(a.date)) || String(b.id).localeCompare(String(a.id))
    })
  )

  const stats = computed(() => ({
    total: articles.value.length,
    published: publishedArticles.value.length,
    drafts: articles.value.filter(item => item.status === 'draft').length,
    categories: categories.value.length,
    tags: tags.value.length,
    views: articles.value.reduce((sum, item) => sum + (item.views || 0), 0),
    likes: articles.value.reduce((sum, item) => sum + likeCount(item), 0),
    comments: comments.value.length
  }))

  function likeCount(article) {
    if (!article) return 0
    return (article.likes || 0) + (article.likedBy?.length || 0)
  }

  function hasLiked(id, username) {
    const article = getArticle(id)
    return Boolean(username && article?.likedBy?.includes(username))
  }

  function getArticle(id) {
    return articles.value.find(item => String(item.id) === String(id))
  }

  function getPublished(id) {
    const article = getArticle(id)
    return article && article.status !== 'draft' ? article : undefined
  }

  function addArticle(data) {
    const article = normalizeArticle({
      ...data,
      id: Date.now(),
      date: data.date || todayStr(),
      updatedAt: new Date().toISOString()
    })
    articles.value.unshift(article)
    persist()
    return article
  }

  function updateArticle(id, data) {
    const index = articles.value.findIndex(item => String(item.id) === String(id))
    if (index < 0) return
    const next = normalizeArticle({
      ...articles.value[index],
      ...data,
      id: articles.value[index].id,
      updatedAt: new Date().toISOString()
    })
    articles.value[index] = next
    persist()
  }

  function deleteArticle(id) {
    const key = String(id)
    articles.value = articles.value.filter(item => String(item.id) !== key)
    comments.value = comments.value.filter(item => String(item.articleId) !== key)
    for (const username of Object.keys(favorites.value)) {
      favorites.value[username] = favorites.value[username].filter(item => String(item) !== key)
    }
    persist()
    persistComments()
    persistFavorites()
  }

  function toggleLike(id, username) {
    if (!username) return false
    const article = getArticle(id)
    if (!article) return false
    if (!Array.isArray(article.likedBy)) article.likedBy = []
    const index = article.likedBy.indexOf(username)
    if (index >= 0) article.likedBy.splice(index, 1)
    else article.likedBy.push(username)
    persist()
    return index < 0
  }

  function favoriteIds(username) {
    return username ? (favorites.value[username] || []) : []
  }

  function isFavorite(id, username) {
    return favoriteIds(username).some(item => String(item) === String(id))
  }

  function toggleFavorite(id, username) {
    if (!username) return false
    if (!favorites.value[username]) favorites.value[username] = []
    const list = favorites.value[username]
    const index = list.findIndex(item => String(item) === String(id))
    if (index >= 0) list.splice(index, 1)
    else list.push(String(id))
    persistFavorites()
    return index < 0
  }

  function recordView(id) {
    const key = String(id)
    const article = getArticle(id)
    if (!article || article.status === 'draft') return
    const historyIndex = viewHistory.value.indexOf(key)
    if (historyIndex > 0) viewHistory.value.splice(historyIndex, 1)
    if (historyIndex !== 0) {
      viewHistory.value.unshift(key)
      if (viewHistory.value.length > 8) viewHistory.value.length = 8
      persistHistory()
    }
    if (viewedIds.has(key)) return
    viewedIds.add(key)
    article.views = (article.views || 0) + 1
    persist()
    persistViewed()
  }

  function commentsFor(articleId) {
    return comments.value
      .filter(item => String(item.articleId) === String(articleId))
      .sort((a, b) => String(b.createdAt).localeCompare(String(a.createdAt)))
  }

  function commentCount(articleId) {
    return comments.value.filter(item => String(item.articleId) === String(articleId)).length
  }

  function addComment(articleId, actor, content) {
    const text = String(content || '').trim()
    if (!actor?.username) throw new Error('请先登录后再评论')
    if (!text) throw new Error('评论内容不能为空')
    if (text.length > 500) throw new Error('评论不能超过 500 字')
    if (!getArticle(articleId)) throw new Error('文章不存在')
    const comment = {
      id: uid('c'),
      articleId: String(articleId),
      username: actor.username,
      nickname: actor.nickname || actor.username,
      content: text,
      createdAt: new Date().toISOString()
    }
    comments.value.unshift(comment)
    persistComments()
    return comment
  }

  function deleteComment(id) {
    comments.value = comments.value.filter(item => String(item.id) !== String(id))
    persistComments()
  }

  function clearViewHistory() {
    viewHistory.value = []
    persistHistory()
  }

  function randomPublished(excludeId) {
    const pool = publishedArticles.value.filter(item => String(item.id) !== String(excludeId))
    if (!pool.length) return null
    return pool[Math.floor(Math.random() * pool.length)]
  }

  function exportData() {
    return {
      app: 'jianji-blog',
      version: 2,
      exportedAt: new Date().toISOString(),
      articles: articles.value.map(item => ({ ...item })),
      comments: comments.value,
      favorites: favorites.value
    }
  }

  function importData(payload) {
    if (!payload || typeof payload !== 'object' || !Array.isArray(payload.articles)) {
      throw new Error('备份文件格式不正确：缺少 articles 数组')
    }
    const nextArticles = payload.articles.map(normalizeArticle)
    const nextComments = Array.isArray(payload.comments)
      ? payload.comments
        .filter(item => item && typeof item === 'object')
        .map(item => ({
          id: item.id ?? uid('c'),
          articleId: String(item.articleId ?? ''),
          username: String(item.username || '访客'),
          nickname: String(item.nickname || item.username || '访客'),
          content: String(item.content || ''),
          createdAt: String(item.createdAt || new Date().toISOString())
        }))
      : []
    const nextFavorites = {}
    if (payload.favorites && typeof payload.favorites === 'object' && !Array.isArray(payload.favorites)) {
      for (const [username, ids] of Object.entries(payload.favorites)) {
        if (Array.isArray(ids)) nextFavorites[username] = [...new Set(ids.map(String))]
      }
    }
    articles.value = nextArticles
    comments.value = nextComments
    favorites.value = nextFavorites
    persist()
    persistComments()
    persistFavorites()
    return { articles: nextArticles.length, comments: nextComments.length }
  }

  return {
    articles,
    comments,
    favorites,
    publishedArticles,
    viewHistory,
    recentlyViewed,
    clearViewHistory,
    randomPublished,
    latestArticles,
    popularArticles,
    categories,
    tags,
    categoryStats,
    tagStats,
    stats,
    likeCount,
    hasLiked,
    getArticle,
    getPublished,
    addArticle,
    updateArticle,
    deleteArticle,
    toggleLike,
    favoriteIds,
    isFavorite,
    toggleFavorite,
    recordView,
    commentsFor,
    commentCount,
    addComment,
    deleteComment,
    exportData,
    importData
  }
})
