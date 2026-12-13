'use strict'
// 支付数据访问层：仅操作 payment，订单号与流水号均使用参数化 SQL
const db = require('../db')

function create(values) {
  const result = db.prepare(`INSERT INTO payment
    (order_id, pay_no, channel, amount, status, third_party_no, paid_at)
    VALUES (?, ?, ?, ?, 1, NULL, datetime('now', 'localtime'))`)
    .run(values.orderId, values.payNo, values.channel, values.amount)
  return Number(result.lastInsertRowid)
}

const findByOrderId = (orderId) =>
  db.prepare(`SELECT id, order_id, pay_no, channel, amount, status, third_party_no, paid_at, create_time
    FROM payment WHERE order_id = ? ORDER BY id DESC LIMIT 1`).get(orderId)

module.exports = { create, findByOrderId }