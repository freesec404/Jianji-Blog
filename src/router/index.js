import { createRouter, createWebHistory } from 'vue-router'
import { useUserStore } from '../stores/user'
import HomeView from '../views/HomeView.vue'
import ArticleView from '../views/ArticleView.vue'
import BrowseView from '../views/BrowseView.vue'
import ExploreView from '../views/ExploreView.vue'
import ArchiveView from '../views/ArchiveView.vue'
import LoginView from '../views/LoginView.vue'
import RegisterView from '../views/RegisterView.vue'
import ProfileView from '../views/ProfileView.vue'
import AdminView from '../views/AdminView.vue'
import NotFoundView from '../views/NotFoundView.vue'

const routes = [
  { path: '/', component: HomeView, meta: { title: '首页' } },
  { path: '/article/:id', component: ArticleView, meta: { title: '文章详情' } },
  { path: '/explore', component: ExploreView, meta: { title: '探索' } },
  { path: '/archive', component: ArchiveView, meta: { title: '归档' } },
  { path: '/category/:name', component: BrowseView, props: { mode: 'category' }, meta: { title: '分类' } },
  { path: '/tag/:name', component: BrowseView, props: { mode: 'tag' }, meta: { title: '标签' } },
  { path: '/login', component: LoginView, meta: { title: '登录' } },
  { path: '/register', component: RegisterView, meta: { title: '注册' } },
  { path: '/profile', component: ProfileView, meta: { title: '个人中心', requiresAuth: true } },
  { path: '/admin', component: AdminView, meta: { title: '后台管理', requiresAuth: true, requiresAdmin: true } },
  { path: '/:pathMatch(.*)*', component: NotFoundView, meta: { title: '页面未找到' } }
]

const router = createRouter({
  history: createWebHistory(),
  routes,
  scrollBehavior(to, from, savedPosition) {
    if (savedPosition) return savedPosition
    if (to.path === from.path) return undefined
    return { top: 0 }
  }
})

router.beforeEach((to) => {
  const user = useUserStore()
  if (to.meta.requiresAuth && !user.isLoggedIn) {
    return { path: '/login', query: { redirect: to.fullPath } }
  }
  if (to.meta.requiresAdmin && !user.isAdmin) {
    return { path: '/', query: { forbidden: '1' } }
  }
  if ((to.path === '/login' || to.path === '/register') && user.isLoggedIn) return '/'
  return true
})

router.afterEach((to) => {
  const title = to.meta?.title
  document.title = title ? `${title} · 简记 Blog` : '简记 Blog · 记录学习，也记录生活'
})

export default router
