// 移动端统一请求封装：基于 uni.request，无拦截器机制，全部逻辑在这里收口
// 约定来自《需求与设计说明书》5.1：成功 code=200/201，分页在 data 里给 { list, total, page, size }
let BASE_URL
// #ifdef H5
// H5 走 manifest.json 里配的 /api 代理，浏览器看到的是同源请求
BASE_URL = '/api'
// #endif
// #ifdef MP-WEIXIN
// 微信开发者工具与后端同机，localhost 可用；真机预览需换成局域网 IP 并在后台配合法域名
BASE_URL = 'http://localhost:3000/api'
// #endif
// #ifdef APP-PLUS
// 安卓模拟器里 localhost 指模拟器自身，10.0.2.2 才是宿主机
BASE_URL = 'http://10.0.2.2:3000/api'
// #endif

const DEFAULT_TIMEOUT = 15000
const LOGIN_PAGE = '/pages/login/login'
const TOKEN_KEY = 'token'
const USER_KEY = 'userInfo'
const SUCCESS_CODES = [200, 201]

let activeLoadingRequests = 0
let redirecting = false

function showErrorToast(title) {
  uni.showToast({ title, icon: 'none' })
}

function buildUrl(url) {
  if (/^https?:\/\//i.test(url)) return url
  return `${BASE_URL.replace(/\/$/, '')}/${String(url).replace(/^\/+/, '')}`
}

// 并发请求共用一个 loading，计数归零才关闭，避免后到的请求把前一个的 loading 关掉
function beginLoading(title) {
  if (activeLoadingRequests === 0) uni.showLoading({ title, mask: true })
  activeLoadingRequests += 1
}

function finishLoading() {
  activeLoadingRequests = Math.max(0, activeLoadingRequests - 1)
  if (activeLoadingRequests === 0) uni.hideLoading()
}

function isOnLoginPage() {
  if (typeof getCurrentPages !== 'function') return false
  const pages = getCurrentPages()
  if (!pages.length) return false
  return '/' + String(pages[pages.length - 1].route || '').replace(/^\//, '') === LOGIN_PAGE
}

function redirectToLogin() {
  if (redirecting || isOnLoginPage()) return
  redirecting = true
  uni.removeStorageSync(TOKEN_KEY)
  uni.removeStorageSync(USER_KEY)
  uni.reLaunch({
    url: LOGIN_PAGE,
    complete: () => {
      setTimeout(() => {
        redirecting = false
      }, 500)
    }
  })
}

function createError(message, code, toastMessage) {
  const error = new Error(message)
  error.code = code
  error.toastMessage = toastMessage || null
  return error
}

function handleResponse(response, includeMeta) {
  const body = response.data
  // 代理或网关异常时返回 HTML/纯文本：最常见的原因是后端没启动（Vite/HBuilderX 代理连不上 3000）
  if (!body || typeof body !== 'object') {
    const status = Number(response.statusCode)
    if (status === 500 || status === 502 || status === 503 || status === 504) {
      throw createError('后端服务未启动或端口不通', 502, '后端没启动，先在 server 目录 npm start')
    }
    throw createError('服务暂时不可用，请稍后重试', 502, '服务暂时不可用')
  }
  const code = body.code !== undefined ? Number(body.code) : Number(response.statusCode)

  if (SUCCESS_CODES.includes(code)) return includeMeta ? body : body.data

  // 未登录：1004（业务码）或 HTTP 401
  if (code === 401 || code === 1004) {
    redirectToLogin()
    throw createError(body.message || '登录状态已失效', code, null)
  }
  // 角色不足：只提示，不跳登录，避免把管理员页面误判成登录过期
  if (code === 403 || code === 1005) {
    throw createError(body.message || '没有操作权限', code, '没有操作权限')
  }
  if (code === 429 || code === 5004) {
    throw createError(body.message || '请求过于频繁', code, '请求过于频繁')
  }
  throw createError(body.message || '请求失败，请稍后重试', code, body.message || '请求失败')
}

function request(config) {
  const {
    url,
    method = 'GET',
    data,
    header = {},
    loading = true,
    loadingText = '加载中',
    timeout = DEFAULT_TIMEOUT,
    includeMeta = false
  } = config

  const headers = { ...header }
  const token = uni.getStorageSync(TOKEN_KEY)
  if (token) headers.Authorization = `Bearer ${token}`
  if (loading) beginLoading(loadingText)

  let task
  const pending = new Promise((resolve, reject) => {
    try {
      task = uni.request({
        url: buildUrl(url),
        method,
        data,
        header: headers,
        timeout,
        success: (response) => {
          try {
            resolve(handleResponse(response, includeMeta))
          } catch (error) {
            reject(error)
          }
        },
        fail: (error) => {
          const aborted = /abort/i.test(error.errMsg || '')
          reject(createError(error.errMsg || '网络请求失败', 0, aborted ? null : '网络请求失败，请检查后端是否启动'))
        }
      })
    } catch (error) {
      reject(error)
    }
  })

  // 先关 loading 再弹提示，避免 hideLoading 把 showToast 顶掉
  const result = pending
    .finally(() => {
      if (loading) finishLoading()
    })
    .catch((error) => {
      if (error && error.toastMessage) showErrorToast(error.toastMessage)
      throw error
    })

  result.abort = () => task && task.abort()
  return result
}

const get = (url, data, options = {}) => request({ ...options, url, data, method: 'GET' })
const post = (url, data, options = {}) => request({ ...options, url, data, method: 'POST' })
const put = (url, data, options = {}) => request({ ...options, url, data, method: 'PUT' })
const patch = (url, data, options = {}) => request({ ...options, url, data, method: 'PATCH' })
const del = (url, data, options = {}) => request({ ...options, url, data, method: 'DELETE' })

// 微信小程序与 App 的 uni.request 不支持 PATCH：非 H5 端改走后端提供的 POST 别名
// 调用方统一传资源路径（如 /cart/items/3），别名由这里补 /update
function patchCompat(url, data, options = {}) {
  // #ifdef H5
  return patch(url, data, options)
  // #endif
  // #ifndef H5
  return post(`${url}/update`, data, options)
  // #endif
}

// 图片不走 /api 代理，要拼后端真实地址
let IMG_ORIGIN = ''
// #ifdef APP-PLUS
IMG_ORIGIN = 'http://10.0.2.2:3000'
// #endif
// #ifndef APP-PLUS
IMG_ORIGIN = 'http://localhost:3000'
// #endif

function assetUrl(url = '') {
  if (!url) return ''
  if (/^https?:\/\//i.test(url)) return url
  return IMG_ORIGIN + (url.charAt(0) === '/' ? url : `/${url}`)
}

export { request, get, post, put, patch, patchCompat, del, assetUrl }
export default { request, get, post, put, patch, patchCompat, del, assetUrl }