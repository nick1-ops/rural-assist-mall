'use strict'
// 物流数据访问层：仅操作 shipment，一个订单一条物流记录
const db = require('../db')

function create(values) {
  const result = db.prepare(`INSERT INTO shipment
    (order_id, company_code, company_name, tracking_no, status, ship_time)
    VALUES (?, ?, ?, ?, 1, datetime('now', 'localtime'))`)
    .run(values.orderId, values.companyCode, values.companyName, values.trackingNo)
  return Number(result.lastInsertRowid)
}

const findByOrderId = (orderId) =>
  db.prepare(`SELECT id, order_id, company_code, company_name, tracking_no, status, ship_time, receive_time
    FROM shipment WHERE order_id = ?`).get(orderId)

// 用户确认收货后把物流置为已签收（2）并记录签收时间
const markReceivedByOrderId = (orderId) =>
  db.prepare(`UPDATE shipment SET status = 2, receive_time = datetime('now', 'localtime')
    WHERE order_id = ?`).run(orderId)

module.exports = { create, findByOrderId, markReceivedByOrderId }