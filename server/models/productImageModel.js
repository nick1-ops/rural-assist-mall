'use strict'
// 商品图集数据访问层：仅操作 product_image 单表
const db = require('../db')

const listByProductId = (productId) =>
  db.prepare('SELECT id, product_id, image_url, sort FROM product_image WHERE product_id = ? ORDER BY sort ASC, id ASC').all(productId)

const removeByProductId = (productId) =>
  db.prepare('DELETE FROM product_image WHERE product_id = ?').run(productId)

const create = ({ productId, imageUrl, sort }) =>
  db.prepare('INSERT INTO product_image (product_id, image_url, sort) VALUES (?, ?, ?)').run(productId, imageUrl, sort)

module.exports = { listByProductId, removeByProductId, create }