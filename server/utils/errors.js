'use strict'
// 业务异常：status 决定 HTTP 状态码，code 是返回给前端的业务码
// 框架级错误（参数、未登录、无权限、不存在）直接用 HTTP 语义码；
// 业务冲突与限流用《需求与设计说明书》5.1 的分段码（表 18、表 20）
class ApiError extends Error {
  constructor(status, message, code = status) {
    super(message)
    this.name = 'ApiError'
    this.status = status
    this.code = code
  }
}

// 业务码常量：新增模块时按区间在这里补充，避免魔法数字散落各处
const BIZ = {
  // 1001—1099 登录、注册、权限、令牌
  USER_EXISTS: 1001, // 用户名或手机号已存在
  BAD_CREDENTIALS: 1002, // 用户名或密码错误
  USER_DISABLED: 1003, // 账号已停用
  TOKEN_INVALID: 1004, // 令牌失效或未携带
  ROLE_DENIED: 1005, // 角色权限不足
  // 2001—2099 商品、分类、库存、购物车
  PRODUCT_NOT_FOUND: 2001, // 商品不存在
  CART_ITEM_NOT_FOUND: 2002, // 购物车项不存在
  STOCK_NOT_ENOUGH: 2007, // 库存不足（与说明书 5.3 示例一致）
  // 3001—3099 农户与资质审核
  SUPPLIER_NOT_FOUND: 3001,
  // 4001—4099 订单、支付、物流
  ORDER_NOT_FOUND: 4001,
  ORDER_STATUS_INVALID: 4002,
  // 5001—5099 文件与外部服务
  TOO_FREQUENT: 5004 // 请求过于频繁（与说明书表 20 验收项一致）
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