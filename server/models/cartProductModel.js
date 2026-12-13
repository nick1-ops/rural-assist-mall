'use strict'
// 购物车商品数据访问层：只读取单条 product，用于展示当前商品状态与库存
const db = require('../db')

const findById = (productId) =>
  db.prepare(`SELECT id, name, main_image, price, stock, status, audit_status, deleted
    FROM product WHERE id = ?`).get(productId)

module.exports = { findById }