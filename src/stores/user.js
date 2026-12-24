import { computed, ref } from 'vue'
import { defineStore } from 'pinia'
import { isEmail, todayStr } from '../utils/format'

const USER_KEY = 'blog-user'
const USERS_KEY = 'blog-users'

const demoAdmin = {
  username: 'admin',
  password: '123456',
  nickname: '简记站长',
  email: 'admin@example.com',
  role: 'admin',
  bio: '记录学习，也记录生活。',
  joinedAt: '2026-09-01'
}

function readUsers() {
  try {
    const saved = JSON.parse(localStorage.getItem(USERS_KEY) || 'null')
    const list = Array.isArray(saved) ? saved.filter(item => item && item.username) : []
    if (!list.some(item => item.username === 'admin')) list.unshift({ ...demoAdmin })
    return list
  } catch {
    return [{ ...demoAdmin }]
  }
}

function readUser() {
  try {
    const saved = JSON.parse(localStorage.getItem(USER_KEY) || 'null')
    if (!saved || !saved.username) return null
    return {
      username: saved.username,
      nickname: saved.nickname || saved.username,
      email: saved.email || '',
      role: saved.role === 'admin' ? 'admin' : 'user',
      bio: saved.bio || '',
      joinedAt: saved.joinedAt || todayStr()
    }
  } catch {
    return null
  }
}

export const useUserStore = defineStore('user', () => {
  const users = ref(readUsers())
  const user = ref(readUser())

  const isLoggedIn = computed(() => Boolean(user.value))
  const isAdmin = computed(() => user.value?.role === 'admin')

  function persistUsers() {
    try { localStorage.setItem(USERS_KEY, JSON.stringify(users.value)) } catch { /* 忽略 */ }
  }
  function persistUser() {
    try {
      if (user.value) localStorage.setItem(USER_KEY, JSON.stringify(user.value))
      else localStorage.removeItem(USER_KEY)
    } catch { /* 忽略 */ }
  }

  function toSession(record) {
    return {
      username: record.username,
      nickname: record.nickname || record.username,
      email: record.email || '',
      role: record.role === 'admin' ? 'admin' : 'user',
      bio: record.bio || '',
      joinedAt: record.joinedAt || todayStr()
    }
  }

  function login(username, password) {
    const name = String(username || '').trim()
    if (!name || !password) throw new Error('请输入用户名和密码')
    if (String(password).length < 6) throw new Error('密码长度不能少于 6 位')
    const record = users.value.find(item => item.username.toLowerCase() === name.toLowerCase())
    if (!record) throw new Error('用户名或密码错误')
    if (record.password !== password) throw new Error('用户名或密码错误')
    user.value = toSession(record)
    persistUser()
  }

  function register(data) {
    const username = String(data.username || '').trim()
    const password = String(data.password || '')
    if (username.length < 2 || username.length > 20) throw new Error('用户名长度需为 2-20 个字符')
    if (!/^[\w\u4e00-\u9fa5]+$/.test(username)) throw new Error('用户名只能包含中英文、数字和下划线')
    if (users.value.some(item => item.username.toLowerCase() === username.toLowerCase())) {
      throw new Error('该用户名已被注册，请换一个试试')
    }
    if (password.length < 6) throw new Error('密码长度不能少于 6 位')
    if (data.email && !isEmail(data.email)) throw new Error('邮箱格式不正确')
    const record = {
      username,
      password,
      nickname: username,
      email: String(data.email || '').trim(),
      role: 'user',
      bio: '',
      joinedAt: todayStr()
    }
    users.value.push(record)
    persistUsers()
    user.value = toSession(record)
    persistUser()
    return user.value
  }

  function updateProfile(data) {
    if (!user.value) return
    const next = {
      ...user.value,
      nickname: String(data.nickname ?? user.value.nickname).trim() || user.value.username,
      email: String(data.email ?? user.value.email).trim(),
      bio: String(data.bio ?? user.value.bio).trim().slice(0, 120)
    }
    user.value = next
    persistUser()
    const record = users.value.find(item => item.username === next.username)
    if (record) {
      record.nickname = next.nickname
      record.email = next.email
      record.bio = next.bio
      persistUsers()
    }
  }

  function logout() {
    user.value = null
    persistUser()
  }

  return { users, user, isLoggedIn, isAdmin, login, register, updateProfile, logout }
})
