'use strict'
// 模拟支付控制器：传递当前用户与订单 ID，不接触数据库
const asyncWrap = require('../utils/asyncWrap')
const { ok } = require('../utils/response')
const paymentService = require('../services/paymentService')

const payOrder = asyncWrap(async (req, res) =>
  ok(res, paymentService.payOrder(req.user.id, req.params.id), '模拟支付成功')
)

module.exports = { payOrder }