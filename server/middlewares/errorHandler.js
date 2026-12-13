'use strict'
// 统一错误出口：业务异常按 status 与业务码返回，未知异常一律 500 且不泄露内部信息
const { ApiError } = require('../utils/errors')

function notFoundHandler(req, res, next) {
  next(new ApiError(404, '接口不存在'))
}

// eslint-disable-next-line no-unused-vars
function errorHandler(err, req, res, next) {
  // 请求体解析失败属于客户端问题，不能落成 500，也不能把解析器原文回显给前端
  if (err.type === 'entity.parse.failed') {
    return res.status(400).json({ code: 400, message: '请求体不是合法的 JSON', data: null })
  }
  if (err.type === 'entity.too.large') {
    return res.status(400).json({ code: 400, message: '请求体过大', data: null })
  }

  const known = err instanceof ApiError
  const status = known ? err.status : 500
  const code = known ? err.code : 5000
  const message = known ? err.message : '服务器内部错误'

  if (!known) {
    // 完整堆栈只写日志，不进响应
    console.error(`[server] ${req.method} ${req.originalUrl} 未预期错误:`, err)
  }

  return res.status(status).json({ code, message, data: null })
}

module.exports = { notFoundHandler, errorHandler }