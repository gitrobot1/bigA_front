import axios from 'axios'
import { ElMessage } from 'element-plus'
import { clearAuth, getToken } from '@/utils/auth'
import { addSystemLog } from '@/utils/systemLog'

const request = axios.create({
  baseURL: '/api',
  timeout: 180000,
})

request.interceptors.request.use((config) => {
  const token = getToken()
  if (token) {
    config.headers.Authorization = `Bearer ${token}`
  }
  return config
})

function parseErrorMessage(error) {
  const data = error.response?.data
  if (!data) return error.message || '请求失败，请稍后重试'
  if (typeof data.detail === 'string') return data.detail
  if (Array.isArray(data.detail)) {
    return data.detail.map((d) => d.msg).join('；')
  }
  return data.error || data.message || '请求失败，请稍后重试'
}

request.interceptors.response.use(
  (response) => response.data,
  (error) => {
    const status = error.response?.status
    const message = parseErrorMessage(error)

    const url = error.config?.url || ''
    const method = (error.config?.method || 'get').toUpperCase()

    addSystemLog({
      level: status && status >= 500 ? 'error' : 'warn',
      source: 'API 请求',
      message,
      detail: `${method} ${url}${status ? ` · HTTP ${status}` : ''}`,
    })

    if (status === 401) {
      clearAuth()
      if (window.location.pathname !== '/login') {
        window.location.href = `/login?redirect=${encodeURIComponent(window.location.pathname)}`
      }
    }

    if (window.location.pathname !== '/monitor') {
      ElMessage.error(message)
    }
    return Promise.reject(error)
  },
)

export default request
