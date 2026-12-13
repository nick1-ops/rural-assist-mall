'use strict'
// 业务异常：status 决定 HTTP 状态码，code 是返回给前端的业务码
// 框架级错误（参数、未登录、无权限、不存在、限流）直接用 HTTP 语义码；
// 业务冲突（账号已存在、库存不足、状态不允许）用《需求与设计说明书》5.1 的分段码
class ApiError extends Error {
  constructor(status, message, code = status) {
    super(message)
    this.name = 'ApiError'
    this.status = status
    this.code = code
  }
}

// 业务码常量，新增模块时按区间在这里补充，避免魔法数字散落各处
const BIZ = {
  USER_EXISTS: 1001, // 用户名或手机号已存在
  BAD_CREDENTIALS: 1002, // 账号或密码错误
  USER_DISABLED: 1003, // 账号已停用
  TOKEN_INVALID: 1004, // 令牌失效或未携带
  ROLE_DENIED: 1005, // 角色权限不足
  TOO_FREQUENT: 1006 // 请求过于频繁
}

const badRequest = (message = '请求参数有误') => new ApiError(400, message)
const unauthorized = (message = '登录状态已失效，请重新登录', code = BIZ.TOKEN_INVALID) =>
  new ApiError(401, message, code)
const forbidden = (message = '没有该操作的权限', code = BIZ.ROLE_DENIED) => new ApiError(403, message, code)
const notFound = (message = '资源不存在') => new ApiError(404, message)
const conflict = (message, code) => new ApiError(409, message, code)
const tooManyRequests = (message = '请求过于频繁，请稍后再试') =>
  new ApiError(429, message, BIZ.TOO_FREQUENT)

module.exports = { ApiError, BIZ, badRequest, unauthorized, forbidden, notFound, conflict, tooManyRequests }