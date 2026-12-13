'use strict'
// 模拟支付业务层：仅用于课程演示，上线必须替换为真实支付渠道集成
const crypto = require('node:crypto')
const db = require('../db')
const orderModel = require('../models/orderModel')
const paymentModel = require('../models/paymentModel')
const { notFound, conflict, BIZ } = require('../utils/errors')

const MOCK_CHANNEL = 'mock'

function makePayNo() {
  return `MOCK${Date.now()}${crypto.randomBytes(6).toString('hex').toUpperCase()}`
}

function toPaymentResult(payment) {
  return {
    paymentId: payment.id,
    orderId: payment.order_id,
    payNo: payment.pay_no,
    channel: payment.channel,
    amount: payment.amount,
    status: payment.status,
    paidAt: payment.paid_at
  }
}

function payOrder(userId, orderIdValue) {
  const orderId = Number(orderIdValue)
  if (!Number.isInteger(orderId) || orderId <= 0) throw notFound('订单不存在')

  db.exec('BEGIN')
  try {
    const order = orderModel.findByIdAndUserId(orderId, userId)
    if (!order) throw notFound('订单不存在')

    // 幂等：一个订单只允许一条流水（uk_payment_order_id），已支付直接回放原流水
    const existing = paymentModel.findByOrderId(orderId)
    if (existing) {
      if (order.status === 0) throw conflict('订单支付状态异常', BIZ.ORDER_STATUS_INVALID)
      db.exec('COMMIT')
      return toPaymentResult(existing)
    }
    if (order.status !== 0) throw conflict('当前订单状态不允许支付', BIZ.ORDER_STATUS_INVALID)

    try {
      paymentModel.create({ orderId, payNo: makePayNo(), channel: MOCK_CHANNEL, amount: order.pay_amount })
    } catch (error) {
      // 并发重复点击时由唯一索引兜底，业务上按“已支付”处理而不是 500
      if (String(error.code || error.message).includes('SQLITE_CONSTRAINT')) {
        throw conflict('订单已支付', BIZ.ORDER_STATUS_INVALID)
      }
      throw error
    }
    const result = orderModel.markPaid(orderId, userId, MOCK_CHANNEL)
    if (Number(result.changes) === 0) throw conflict('当前订单状态不允许支付', BIZ.ORDER_STATUS_INVALID)
    const payment = paymentModel.findByOrderId(orderId)
    db.exec('COMMIT')
    return toPaymentResult(payment)
  } catch (error) {
    db.exec('ROLLBACK')
    throw error
  }
}

module.exports = { payOrder }