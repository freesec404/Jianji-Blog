<script setup>
import { computed, onMounted, reactive, ref } from 'vue'
import { useRoute } from 'vue-router'
import { ElMessage, ElMessageBox } from 'element-plus'
import { useBlogStore } from '../stores/blog'
import { useUserStore } from '../stores/user'
import { formatCount, formatDate, shortDate, toneFor, todayStr } from '../utils/format'
import { readingTime, stripMarkdown } from '../utils/markdown'

const blog = useBlogStore()
const user = useUserStore()
const route = useRoute()

const tab = ref('articles')
const keyword = ref('')
const categoryFilter = ref('')
const statusFilter = ref('all')
const commentKeyword = ref('')

const visible = ref(false)
const editingId = ref(null)
const importInput = ref(null)
const form = reactive({
  title: '',
  summary: '',
  content: '',
  category: '前端开发',
  tagsText: '',
  date: todayStr(),
  cover: '',
  status: 'published',
  pinned: false
})

const totals = computed(() => blog.stats)
const allCategories = computed(() => [...new Set(blog.articles.map(item => item.category).filter(Boolean))])
const totalComments = computed(() => blog.comments.length)

const filteredArticles = computed(() => {
  const key = keyword.value.trim().toLowerCase()
  return [...blog.articles]
    .filter(item => {
      if (categoryFilter.value && item.category !== categoryFilter.value) return false
      if (statusFilter.value === 'published' && item.status === 'draft') return false
      if (statusFilter.value === 'draft' && item.status !== 'draft') return false
      if (key) {
        const haystack = [item.title, item.summary, item.category, ...(item.tags || [])].join(' ').toLowerCase()
        if (!haystack.includes(key)) return false
      }
      return true
    })
    .sort((a, b) => {
      if (a.pinned !== b.pinned) return a.pinned ? -1 : 1
      return String(b.date).localeCompare(String(a.date)) || String(b.id).localeCompare(String(a.id))
    })
})

const filteredComments = computed(() => {
  const key = commentKeyword.value.trim().toLowerCase()
  const list = [...blog.comments].sort((a, b) => String(b.createdAt).localeCompare(String(a.createdAt)))
  if (!key) return list
  return list.filter(item => [item.nickname, item.username, item.content, blog.getArticle(item.articleId)?.title || ''].join(' ').toLowerCase().includes(key))
})

function resetForm() {
  Object.assign(form, {
    title: '',
    summary: '',
    content: '',
    category: '前端开发',
    tagsText: '',
    date: todayStr(),
    cover: '',
    status: 'published',
    pinned: false
  })
}

function openCreate() {
  editingId.value = null
  resetForm()
  visible.value = true
}

function openEdit(row) {
  editingId.value = row.id
  Object.assign(form, {
    title: row.title,
    summary: row.summary || '',
    content: row.content || '',
    category: row.category || '未分类',
    tagsText: (row.tags || []).join(', '),
    date: row.date || todayStr(),
    cover: row.cover || '',
    status: row.status === 'draft' ? 'draft' : 'published',
    pinned: Boolean(row.pinned)
  })
  visible.value = true
}

function saveArticle() {
  if (!form.title.trim()) return ElMessage.warning('请填写文章标题')
  if (!form.content.trim()) return ElMessage.warning('请填写文章正文')
  const summary = form.summary.trim() || stripMarkdown(form.content).slice(0, 140)
  const data = {
    title: form.title.trim(),
    summary,
    content: form.content,
    category: form.category.trim() || '未分类',
    tags: [...new Set(form.tagsText.split(/[,，]/).map(tag => tag.trim()).filter(Boolean))].slice(0, 8),
    date: form.date || todayStr(),
    cover: form.cover,
    status: form.status === 'draft' ? 'draft' : 'published',
    pinned: Boolean(form.pinned)
  }
  if (editingId.value) {
    blog.updateArticle(editingId.value, data)
    ElMessage.success('文章已更新')
  } else {
    blog.addArticle(data)
    ElMessage.success(data.status === 'draft' ? '草稿已保存' : '文章已发布')
  }
  visible.value = false
}

async function removeArticle(row) {
  try {
    await ElMessageBox.confirm(`确定删除《${row.title}》吗？文章下的评论和收藏记录也会一并清除。`, '删除确认', {
      type: 'warning',
      confirmButtonText: '删除',
      cancelButtonText: '取消'
    })
    blog.deleteArticle(row.id)
    ElMessage.success('文章已删除')
  } catch { /* 用户取消 */ }
}

function togglePin(row) {
  blog.updateArticle(row.id, { pinned: !row.pinned })
  ElMessage.success(row.pinned ? '已取消置顶' : '已置顶')
}

function toggleStatus(row) {
  const next = row.status === 'draft' ? 'published' : 'draft'
  blog.updateArticle(row.id, { status: next })
  ElMessage.success(next === 'draft' ? '已转为草稿，前台不再显示' : '文章已发布')
}

function onImageChange(file) {
  const raw = file?.raw
  if (!raw) return
  if (!raw.type?.startsWith('image/')) return ElMessage.warning('请选择图片文件')
  if (raw.size > 2 * 1024 * 1024) return ElMessage.warning('图片不能超过 2MB')
  const reader = new FileReader()
  reader.onload = () => { form.cover = String(reader.result) }
  reader.onerror = () => ElMessage.error('图片读取失败，请重试')
  reader.readAsDataURL(raw)
}

function exportBackup() {
  const data = blog.exportData()
  const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' })
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = `jianji-blog-backup-${todayStr()}.json`
  document.body.appendChild(link)
  link.click()
  link.remove()
  URL.revokeObjectURL(url)
  ElMessage.success(`已导出 ${data.articles.length} 篇文章、${data.comments.length} 条评论`)
}

function triggerImport() {
  importInput.value?.click()
}

function onImportFile(event) {
  const file = event.target.files?.[0]
  event.target.value = ''
  if (!file) return
  if (file.size > 10 * 1024 * 1024) return ElMessage.warning('备份文件过大（需小于 10MB）')
  const reader = new FileReader()
  reader.onload = async () => {
    let payload
    try {
      payload = JSON.parse(String(reader.result))
    } catch {
      return ElMessage.error('备份文件不是有效的 JSON')
    }
    try {
      await ElMessageBox.confirm(
        `将导入 ${Array.isArray(payload.articles) ? payload.articles.length : 0} 篇文章以及评论、收藏配置，并覆盖当前本地数据。建议先导出备份，确定继续吗？`,
        '导入备份',
        { type: 'warning', confirmButtonText: '确认导入', cancelButtonText: '取消' }
      )
      const result = blog.importData(payload)
      ElMessage.success(`导入成功：${result.articles} 篇文章，${result.comments} 条评论`)
    } catch (error) {
      if (error === 'cancel' || error === 'close') return
      ElMessage.error(error?.message || '备份文件格式不正确')
    }
  }
  reader.onerror = () => ElMessage.error('文件读取失败')
  reader.readAsText(file, 'utf-8')
}

async function removeComment(comment) {
  try {
    await ElMessageBox.confirm(`确定删除 ${comment.nickname} 的这条评论吗？`, '删除评论', {
      type: 'warning',
      confirmButtonText: '删除',
      cancelButtonText: '取消'
    })
    blog.deleteComment(comment.id)
    ElMessage.success('评论已删除')
  } catch { /* 用户取消 */ }
}

onMounted(() => {
  const editId = route.query.edit
  if (editId && user.isAdmin) {
    const target = blog.getArticle(editId)
    if (target) openEdit(target)
  }
})
</script>

<template>
  <div class="page admin-page">
    <header class="admin-head panel">
      <div class="head-text">
        <p class="eyebrow">ADMIN · 内容管理</p>
        <h1 class="page-title">文章与内容管理</h1>
        <p class="page-subtitle">欢迎回来，{{ user.user?.nickname }}。在这里管理文章、草稿和评论，所有数据保存在当前浏览器中。</p>
      </div>
      <div class="head-actions">
        <el-button round @click="triggerImport">导入备份</el-button>
        <el-button round @click="exportBackup">导出备份</el-button>
        <el-button type="primary" round @click="openCreate">＋ 新建文章</el-button>
        <input ref="importInput" class="hidden-input" type="file" accept="application/json,.json" @change="onImportFile" />
      </div>
    </header>

    <div class="stat-grid">
      <div class="stat-card panel">
        <span class="stat-label">全部文章</span>
        <strong>{{ totals.total }}</strong>
        <small>包含草稿在内</small>
      </div>
      <div class="stat-card panel accent">
        <span class="stat-label">已发布</span>
        <strong>{{ totals.published }}</strong>
        <small>前台可见</small>
      </div>
      <div class="stat-card panel">
        <span class="stat-label">草稿箱</span>
        <strong>{{ totals.drafts }}</strong>
        <small>仅管理员可见</small>
      </div>
      <div class="stat-card panel">
        <span class="stat-label">累计阅读</span>
        <strong>{{ formatCount(totals.views) }}</strong>
        <small>所有文章合计</small>
      </div>
      <div class="stat-card panel">
        <span class="stat-label">累计点赞</span>
        <strong>{{ formatCount(totals.likes) }}</strong>
        <small>读者互动</small>
      </div>
      <div class="stat-card panel">
        <span class="stat-label">评论讨论</span>
        <strong>{{ formatCount(totals.comments) }}</strong>
        <small>等待回复与交流</small>
      </div>
    </div>

    <section class="panel admin-panel">
      <el-tabs v-model="tab">
        <el-tab-pane label="文章管理" name="articles">
          <div class="admin-toolbar">
            <el-input v-model="keyword" clearable placeholder="搜索标题、分类或标签" style="width: 240px" />
            <el-select v-model="categoryFilter" clearable placeholder="全部分类" style="width: 140px">
              <el-option v-for="item in allCategories" :key="item" :label="item" :value="item" />
            </el-select>
            <el-select v-model="statusFilter" style="width: 132px">
              <el-option label="全部状态" value="all" />
              <el-option label="已发布" value="published" />
              <el-option label="草稿" value="draft" />
            </el-select>
            <span class="toolbar-count">共 {{ filteredArticles.length }} 篇</span>
          </div>

          <el-table v-if="filteredArticles.length" :data="filteredArticles" stripe style="width: 100%">
            <el-table-column label="文章" min-width="270">
              <template #default="{ row }">
                <div class="title-cell">
                  <span class="mini-thumb" :style="{ background: row.cover ? 'transparent' : toneFor(row.category || row.title, 14) }">
                    <img v-if="row.cover" :src="row.cover" alt="" />
                    <template v-else>{{ row.title.slice(0, 1) }}</template>
                  </span>
                  <div class="title-main">
                    <RouterLink :to="`/article/${row.id}`" target="_blank" rel="noopener">{{ row.title }}</RouterLink>
                    <small>
                      <span v-if="row.pinned" class="mini-pin">置顶</span>
                      {{ row.tags?.slice(0, 3).map(tag => `#${tag}`).join(' ') || '暂无标签' }}
                      · {{ readingTime(row.content) }} 分钟
                    </small>
                  </div>
                </div>
              </template>
            </el-table-column>
            <el-table-column prop="category" label="分类" width="112" />
            <el-table-column label="状态" width="100">
              <template #default="{ row }">
                <span class="status-pill" :class="row.status === 'draft' ? 'draft' : 'published'">
                  {{ row.status === 'draft' ? '草稿' : '已发布' }}
                </span>
              </template>
            </el-table-column>
            <el-table-column label="发布日期" width="122">
              <template #default="{ row }">{{ shortDate(row.date) }}</template>
            </el-table-column>
            <el-table-column label="阅读" width="78">
              <template #default="{ row }">{{ formatCount(row.views) }}</template>
            </el-table-column>
            <el-table-column label="点赞" width="78">
              <template #default="{ row }">{{ formatCount(blog.likeCount(row)) }}</template>
            </el-table-column>
            <el-table-column label="评论" width="78">
              <template #default="{ row }">{{ blog.commentCount(row.id) }}</template>
            </el-table-column>
            <el-table-column label="操作" width="270" fixed="right">
              <template #default="{ row }">
                <el-button link type="primary" @click="openEdit(row)">编辑</el-button>
                <el-button link type="primary" @click="togglePin(row)">{{ row.pinned ? '取消置顶' : '置顶' }}</el-button>
                <el-button link @click="toggleStatus(row)">{{ row.status === 'draft' ? '发布' : '转草稿' }}</el-button>
                <el-button link type="danger" @click="removeArticle(row)">删除</el-button>
              </template>
            </el-table-column>
          </el-table>
          <div v-else class="empty-box">
            <el-empty description="没有符合条件的文章">
              <el-button v-if="keyword || categoryFilter || statusFilter !== 'all'" round @click="keyword = ''; categoryFilter = ''; statusFilter = 'all'">清空筛选</el-button>
              <el-button v-else type="primary" round @click="openCreate">写下第一篇文章</el-button>
            </el-empty>
          </div>
        </el-tab-pane>

        <el-tab-pane :label="`评论管理 (${totalComments})`" name="comments">
          <div class="admin-toolbar">
            <el-input v-model="commentKeyword" clearable placeholder="搜索评论内容、用户或文章标题" style="width: 280px" />
            <span class="toolbar-count">共 {{ filteredComments.length }} 条评论</span>
          </div>
          <el-table v-if="filteredComments.length" :data="filteredComments" stripe style="width: 100%">
            <el-table-column label="评论内容" min-width="260">
              <template #default="{ row }">
                <div class="comment-content">{{ row.content }}</div>
              </template>
            </el-table-column>
            <el-table-column label="评论者" width="150">
              <template #default="{ row }">
                <div class="commenter">
                  <strong>{{ row.nickname }}</strong>
                  <small>@{{ row.username }}</small>
                </div>
              </template>
            </el-table-column>
            <el-table-column label="所属文章" min-width="190">
              <template #default="{ row }">
                <RouterLink v-if="blog.getArticle(row.articleId)" class="article-link" :to="`/article/${row.articleId}`">
                  {{ blog.getArticle(row.articleId).title }}
                </RouterLink>
                <span v-else class="article-link muted">文章已删除</span>
              </template>
            </el-table-column>
            <el-table-column label="时间" width="150">
              <template #default="{ row }">{{ formatDate(row.createdAt) }}</template>
            </el-table-column>
            <el-table-column label="操作" width="90" fixed="right">
              <template #default="{ row }">
                <el-button link type="danger" @click="removeComment(row)">删除</el-button>
              </template>
            </el-table-column>
          </el-table>
          <div v-else class="empty-box">
            <el-empty :description="commentKeyword ? '没有匹配的评论' : '还没有读者评论'" />
          </div>
        </el-tab-pane>
      </el-tabs>
    </section>

    <el-dialog v-model="visible" :title="editingId ? '编辑文章' : '新建文章'" width="min(780px, 94vw)" top="5vh">
      <el-form :model="form" label-position="top">
        <div class="form-grid">
          <el-form-item class="full" label="文章标题">
            <el-input v-model="form.title" maxlength="60" show-word-limit placeholder="给文章起一个清晰、有吸引力的标题" />
          </el-form-item>
          <el-form-item class="full" label="文章摘要">
            <el-input v-model="form.summary" type="textarea" :rows="2" maxlength="160" show-word-limit resize="none" placeholder="一句话概括文章内容，会显示在文章卡片上；留空则自动截取正文" />
          </el-form-item>
          <el-form-item class="full" label="正文（支持 Markdown）">
            <el-input v-model="form.content" type="textarea" :rows="13" resize="vertical" placeholder="开始写下你的内容…" />
            <div class="form-hint">支持：## 标题、**加粗**、*斜体*、`行内代码`、```代码块```、&gt; 引用、- 列表、1. 有序列表、--- 分隔线、[文字](https://链接)。</div>
          </el-form-item>
          <el-form-item label="分类">
            <el-select v-model="form.category" filterable allow-create default-first-option style="width: 100%" placeholder="选择或输入新分类">
              <el-option v-for="item in allCategories" :key="item" :label="item" :value="item" />
            </el-select>
          </el-form-item>
          <el-form-item label="发布日期">
            <el-date-picker v-model="form.date" type="date" value-format="YYYY-MM-DD" placeholder="选择发布日期" />
          </el-form-item>
          <el-form-item label="标签">
            <el-input v-model="form.tagsText" placeholder="多个标签用逗号分隔，如：Vue3, 前端" />
          </el-form-item>
          <el-form-item label="状态">
            <el-radio-group v-model="form.status">
              <el-radio-button value="published">发布</el-radio-button>
              <el-radio-button value="draft">存为草稿</el-radio-button>
            </el-radio-group>
          </el-form-item>
          <el-form-item class="full" label="封面图片">
            <div class="cover-row">
              <el-upload :auto-upload="false" :show-file-list="false" accept="image/*" :on-change="onImageChange">
                <el-button round>选择图片</el-button>
              </el-upload>
              <span class="form-hint">支持 JPG / PNG / WebP，不超过 2MB。不选择图片时会自动生成渐变封面。</span>
              <el-button v-if="form.cover" link type="danger" @click="form.cover = ''">移除封面</el-button>
            </div>
            <img v-if="form.cover" :src="form.cover" class="cover-preview" alt="封面预览" />
          </el-form-item>
          <el-form-item label="置顶文章">
            <el-switch v-model="form.pinned" active-text="在首页优先展示" />
          </el-form-item>
        </div>
      </el-form>
      <template #footer>
        <div class="form-actions">
          <el-button round @click="visible = false">取消</el-button>
          <el-button type="primary" round @click="saveArticle">保存文章</el-button>
        </div>
      </template>
    </el-dialog>
  </div>
</template>

<style scoped>
.admin-head {
  display: flex;
  align-items: flex-end;
  justify-content: space-between;
  gap: 22px;
  flex-wrap: wrap;
  margin-bottom: 20px;
  padding: 30px 32px;
  background:
    radial-gradient(420px 220px at 100% 0%, var(--accent-soft), transparent 70%),
    var(--surface);
}
.head-text .eyebrow { margin: 0 0 8px; }
.head-text .page-subtitle { margin: 0; }
.head-actions { display: flex; flex-wrap: wrap; gap: 8px; }
.hidden-input { display: none; }

.stat-grid { display: grid; grid-template-columns: repeat(6, minmax(0, 1fr)); gap: 14px; margin-bottom: 20px; }
.stat-card { padding: 18px 18px 16px; border-radius: 18px; display: flex; flex-direction: column; gap: 2px; position: relative; overflow: hidden; }
.stat-card::before { content: ""; position: absolute; top: 0; left: 18px; right: 18px; height: 3px; border-radius: 0 0 4px 4px; background: var(--surface-3); }
.stat-card.accent::before { background: linear-gradient(90deg, var(--accent), var(--warm)); }
.stat-label { font-size: 12.5px; color: var(--muted); }
.stat-card strong { font-family: var(--font-serif); font-size: 27px; line-height: 1.3; color: var(--ink); }
.stat-card small { font-size: 11.5px; color: var(--muted); }

.admin-panel { padding: 14px 24px 24px; }
.admin-panel :deep(.el-tabs__header) { margin-bottom: 18px; }
.admin-toolbar { display: flex; align-items: center; gap: 10px; flex-wrap: wrap; margin-bottom: 16px; }
.toolbar-count { margin-left: auto; color: var(--muted); font-size: 13px; }

.title-cell { display: flex; align-items: center; gap: 12px; min-width: 0; }
.mini-thumb {
  width: 46px;
  height: 38px;
  flex-shrink: 0;
  display: grid;
  place-items: center;
  border-radius: 9px;
  overflow: hidden;
  font-family: var(--font-serif);
  font-weight: 800;
  color: rgba(255, 250, 240, 0.92);
}
.mini-thumb img { width: 100%; height: 100%; object-fit: cover; }
.title-main { display: flex; flex-direction: column; gap: 2px; min-width: 0; }
.title-main a { color: var(--ink); font-weight: 600; font-size: 14px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; max-width: 100%; }
.title-main a:hover { color: var(--accent-strong); }
.title-main small { font-size: 12px; color: var(--muted); overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.mini-pin { display: inline-block; padding: 0 6px; margin-right: 4px; border-radius: 999px; font-size: 11px; color: var(--warm); background: var(--warm-soft); }
.status-pill { display: inline-flex; align-items: center; gap: 5px; padding: 2px 10px; border-radius: 999px; font-size: 12px; font-weight: 600; }
.status-pill::before { content: ""; width: 6px; height: 6px; border-radius: 50%; background: currentColor; }
.status-pill.published { color: var(--success); background: color-mix(in srgb, var(--success) 12%, transparent); }
.status-pill.draft { color: var(--warm); background: var(--warm-soft); }

.comment-content { font-size: 13.5px; line-height: 1.75; color: var(--ink-soft); display: -webkit-box; -webkit-line-clamp: 3; -webkit-box-orient: vertical; overflow: hidden; }
.commenter { display: flex; flex-direction: column; gap: 1px; }
.commenter strong { font-size: 13.5px; color: var(--ink); }
.commenter small { font-size: 12px; color: var(--muted); }
.article-link { color: var(--accent-strong); font-size: 13.5px; font-weight: 600; }
.article-link:hover { text-decoration: underline; }
.article-link.muted { color: var(--muted); }

.cover-row { display: flex; align-items: center; gap: 12px; flex-wrap: wrap; }
.cover-row .form-hint { margin-top: 0; }
.cover-preview { display: block; max-width: 240px; max-height: 140px; margin-top: 12px; border-radius: 12px; object-fit: cover; border: 1px solid var(--line); }

@media (max-width: 1120px) {
  .stat-grid { grid-template-columns: repeat(3, minmax(0, 1fr)); }
}
@media (max-width: 760px) {
  .admin-head { padding: 22px 20px; }
  .head-actions { width: 100%; }
  .head-actions :deep(.el-button) { flex: 1; margin-left: 0; }
  .stat-grid { grid-template-columns: repeat(2, minmax(0, 1fr)); }
  .admin-panel { padding: 10px 14px 18px; }
  .toolbar-count { width: 100%; margin-left: 0; }
  .admin-toolbar :deep(.el-input), .admin-toolbar :deep(.el-select) { flex: 1; min-width: 130px; width: auto !important; }
}
</style>
