'use strict'
// 订单控制器：提取当前用户与请求参数并返回统一结构
const asyncWrap = require('../utils/asyncWrap')
const { ok, created, paged } = require('../utils/response')
const orderService = require('../services/orderService')

const createOrder = asyncWrap(async (req, res) => created(res, orderService.createOrder(req.user.id, req.body)))
const listOrders = asyncWrap(async (req, res) => {
  const result = orderService.listOrders(req.user.id, req.query)
  return paged(res, result.list, result.total, result.page, result.size)
})
const getOrderById = asyncWrap(async (req, res) => ok(res, orderService.getOrderById(req.user.id, req.params.id)))
const cancelOrder = asyncWrap(async (req, res) =>
  ok(res, orderService.cancelOrder(req.user.id, req.params.id), '订单已取消')
)
const receiveOrder = asyncWrap(async (req, res) =>
  ok(res, orderService.receiveOrder(req.user.id, req.params.id), '已确认收货')
)

module.exports = { createOrder, listOrders, getOrderById, cancelOrder, receiveOrder }