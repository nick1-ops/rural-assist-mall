// 全项目唯一的 axios 实例：负责带令牌、拆统一响应壳、统一错误提示
import axios from 'axios'
import { ElMessage } from 'element-plus'
import { clearAuth, getToken } from './auth'

// 后端「创建成功」用的是 201，与说明书 5.1 的 code 约定并存，两个都要算成功
const SUCCESS_CODES = [200, 201]

const service = axios.create({
  baseURL: import.meta.env.VITE_API_BASE_URL || '/api',
  timeout: 15000
})

let redirecting = false

// 401 统一回登录页；redirecting 防止并发请求连弹多次
function redirectToLogin() {
  if (redirecting) return
  redirecting = true
  clearAuth()
  const isLoginPage = window.location.pathname === '/login'
  if (!isLoginPage) {
    ElMessage.error('登录状态已失效，请重新登录')
    window.location.replace('/login')
  }
  setTimeout(() => {
    redirecting = false
  }, 1000)
}

service.interceptors.request.use((config) => {
  const token = getToken()
  if (token) config.headers.Authorization = `Bearer ${token}`
  return config
})

service.interceptors.response.use(
  (response) => {
    const body = response.data
    if (body && typeof body.code === 'number') {
      if (SUCCESS_CODES.includes(body.code)) return body.data
      const error = new Error(body.message || `请求失败（code ${body.code}）`)
      error.code = body.code
      if (!response.config.silent) ElMessage.error(error.message)
      return Promise.reject(error)
    }
    // 非统一结构（理论上不会出现）按原样返回，避免吞掉数据
    return body
  },
  (error) => {
    const status = error.response?.status
    const body = error.response?.data
    const message = body?.message || '网络异常，请检查后端服务是否已启动'

    if (status === 401) {
      redirectToLogin()
      const unauthorized = new Error(message)
      unauthorized.code = body?.code || 401
      return Promise.reject(unauthorized)
    }

    if (status === 429 || body?.code === 5004) {
      if (!error.config?.silent) ElMessage.warning('请求过于频繁，请稍后再试')
      const frequent = new Error('请求过于频繁，请稍后再试')
      frequent.code = 5004
      return Promise.reject(frequent)
    }

    if (!error.config?.silent) ElMessage.error(message)
    const wrapped = new Error(message)
    wrapped.code = body?.code || status
    return Promise.reject(wrapped)
  }
)

export default service