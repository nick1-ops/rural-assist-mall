'use strict'
// 下单商品数据访问层：只操作 product，库存扣减使用带条件的原子更新
const db = require('../db')

const findById = (id) =>
  db.prepare(`SELECT id, supplier_id, name, main_image, price, stock, status, audit_status, deleted
    FROM product WHERE id = ?`).get(id)

const decrementStock = (id, quantity) =>
  db.prepare('UPDATE product SET stock = stock - ? WHERE id = ? AND stock >= ?').run(quantity, id, quantity)

const incrementSales = (id, quantity) =>
  db.prepare('UPDATE product SET sales = sales + ? WHERE id = ?').run(quantity, id)

const restoreStock = (id, quantity) =>
  db.prepare('UPDATE product SET stock = stock + ? WHERE id = ?').run(quantity, id)

// 取消订单时库存回补，同时把销量退回，避免销量只增不减
const restoreStockAndSales = (id, quantity) =>
  db.prepare('UPDATE product SET stock = stock + ?, sales = MAX(sales - ?, 0) WHERE id = ?')
    .run(quantity, quantity, id)

module.exports = { findById, decrementStock, incrementSales, restoreStock, restoreStockAndSales }