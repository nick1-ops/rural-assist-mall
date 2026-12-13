'use strict'
// 购物车数据访问层：仅操作 shopping_cart，所有用户数据按 user_id 隔离
const db = require('../db')

const listByUserId = (userId) =>
  db.prepare(`SELECT id, user_id, product_id, quantity, selected, create_time, update_time
    FROM shopping_cart WHERE user_id = ? ORDER BY id DESC`).all(userId)

const findByIdAndUserId = (id, userId) =>
  db.prepare('SELECT id, user_id, product_id, quantity, selected FROM shopping_cart WHERE id = ? AND user_id = ?')
    .get(id, userId)

const findByProductAndUserId = (productId, userId) =>
  db.prepare('SELECT id, user_id, product_id, quantity, selected FROM shopping_cart WHERE product_id = ? AND user_id = ?')
    .get(productId, userId)

const addOrIncrement = (userId, productId, quantity) =>
  db.prepare(`INSERT INTO shopping_cart (user_id, product_id, quantity, selected)
    VALUES (?, ?, ?, 1)
    ON CONFLICT(user_id, product_id) DO UPDATE SET
      quantity = shopping_cart.quantity + excluded.quantity,
      update_time = datetime('now', 'localtime')`)
    .run(userId, productId, quantity)

function updateByIdAndUserId(id, userId, values) {
  return db.prepare(`UPDATE shopping_cart SET quantity = ?, selected = ?,
    update_time = datetime('now', 'localtime') WHERE id = ? AND user_id = ?`)
    .run(values.quantity, values.selected, id, userId)
}

const removeByIdAndUserId = (id, userId) =>
  db.prepare('DELETE FROM shopping_cart WHERE id = ? AND user_id = ?').run(id, userId)

module.exports = { listByUserId, findByIdAndUserId, findByProductAndUserId, addOrIncrement, updateByIdAndUserId, removeByIdAndUserId }