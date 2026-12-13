'use strict'
// 统一响应结构：{ code, message, data }
// 分页接口的 data 固定为 { list, total, page, size }，与《需求与设计说明书》5.1 一致

function ok(res, data = null, message = 'success') {
  return res.json({ code: 200, message, data })
}

function created(res, data = null, message = '创建成功') {
  return res.status(201).json({ code: 201, message, data })
}

// 分页：size 已在 service 层截断到上限，这里只负责组装
function paged(res, list, total, page, size, message = 'success') {
  return res.json({ code: 200, message, data: { list, total, page, size } })
}

function fail(res, code, message) {
  return res.status(code).json({ code, message, data: null })
}

module.exports = { ok, created, paged, fail }