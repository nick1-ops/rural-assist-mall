'use strict'
// 运营与履约控制器：订单管理、发货与公开轮播响应
const asyncWrap = require('../utils/asyncWrap')
const { ok, paged } = require('../utils/response')
const operationsService = require('../services/operationsService')

const listAdminOrders = asyncWrap(async (req, res) => {
  const result = operationsService.listAdminOrders(req.query)
  return paged(res, result.list, result.total, result.page, result.size)
})

const shipOrder = asyncWrap(async (req, res) =>
  ok(res, operationsService.shipOrder(req.params.id, req.body), '发货成功')
)

const listBanners = asyncWrap(async (req, res) => ok(res, operationsService.listBanners()))

// 农户工作台：只返回本人农户主体相关订单，归属校验在服务层完成
const listSupplierOrders = asyncWrap(async (req, res) => {
  const result = operationsService.listSupplierOrders(req.user, req.query)
  return paged(res, result.list, result.total, result.page, result.size)
})

const shipOrderBySupplier = asyncWrap(async (req, res) =>
  ok(res, operationsService.shipOrderBySupplier(req.user, req.params.id, req.body), '发货成功')
)

module.exports = { listAdminOrders, shipOrder, listSupplierOrders, shipOrderBySupplier, listBanners }