'use strict'
// 订单数据访问层：仅操作 order_info，全部 SQL 参数化且不使用表别名
const db = require('../db')

function createOrder(values) {
  const result = db.prepare(`INSERT INTO order_info
    (order_no, user_id, address_snapshot, total_amount, pay_amount, freight, status, remark)
    VALUES (?, ?, ?, ?, ?, ?, 0, ?)`)
    .run(values.orderNo, values.userId, values.addressSnapshot, values.totalAmount,
      values.payAmount, values.freight, values.remark)
  return Number(result.lastInsertRowid)
}

function listByUserId(userId, { status, limit, offset }) {
  const where = 'user_id = ? AND deleted = 0 AND (? IS NULL OR status = ?)'
  const params = [userId, status, status]
  const total = db.prepare(`SELECT COUNT(*) FROM order_info WHERE ${where}`).get(...params)['COUNT(*)']
  const list = db.prepare(`SELECT id, order_no, user_id, address_snapshot, total_amount, pay_amount, freight,
    status, pay_type, pay_time, ship_time, receive_time, cancel_time, remark, create_time, update_time
    FROM order_info WHERE ${where} ORDER BY create_time DESC, id DESC LIMIT ? OFFSET ?`)
    .all(...params, limit, offset)
  return { list, total }
}

const findByIdAndUserId = (id, userId) =>
  db.prepare(`SELECT id, order_no, user_id, address_snapshot, total_amount, pay_amount, freight, status,
    pay_type, pay_time, ship_time, receive_time, cancel_time, remark, create_time, update_time
    FROM order_info WHERE id = ? AND user_id = ? AND deleted = 0`).get(id, userId)

const setCancelled = (id, userId) =>
  db.prepare(`UPDATE order_info SET status = 4, cancel_time = datetime('now', 'localtime'),
    update_time = datetime('now', 'localtime') WHERE id = ? AND user_id = ? AND deleted = 0 AND status = 0`)
    .run(id, userId)

const setReceived = (id, userId) =>
  db.prepare(`UPDATE order_info SET status = 3, receive_time = datetime('now', 'localtime'),
    update_time = datetime('now', 'localtime') WHERE id = ? AND user_id = ? AND deleted = 0 AND status = 2`)
    .run(id, userId)

const markPaid = (id, userId, payType) =>
  db.prepare(`UPDATE order_info SET status = 1, pay_type = ?, pay_time = datetime('now', 'localtime'),
    update_time = datetime('now', 'localtime') WHERE id = ? AND user_id = ? AND deleted = 0 AND status = 0`)
    .run(payType, id, userId)

module.exports = { createOrder, listByUserId, findByIdAndUserId, setCancelled, setReceived, markPaid }