'use strict'
// 订单明细数据访问层：仅操作 order_item
const db = require('../db')

function create(orderId, item) {
  return db.prepare(`INSERT INTO order_item
    (order_id, product_id, supplier_id, product_name, product_image, unit_price, quantity, total_amount)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?)`)
    .run(orderId, item.productId, item.supplierId, item.productName, item.productImage,
      item.unitPrice, item.quantity, item.totalAmount)
}

const listByOrderId = (orderId) =>
  db.prepare(`SELECT id, order_id, product_id, supplier_id, product_name, product_image,
    unit_price, quantity, total_amount FROM order_item WHERE order_id = ? ORDER BY id ASC`).all(orderId)

module.exports = { create, listByOrderId }