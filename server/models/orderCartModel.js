'use strict'
// 下单购物车数据访问层：批量读取时同时限定当前用户 ID
const db = require('../db')

function findByIdsAndUserId(ids, userId) {
  if (!ids.length) return []
  const placeholders = ids.map(() => '?').join(', ')
  return db.prepare(`SELECT id, user_id, product_id, quantity FROM shopping_cart
    WHERE user_id = ? AND id IN (${placeholders}) ORDER BY id ASC`).all(userId, ...ids)
}

const removeByIdsAndUserId = (ids, userId) => {
  if (!ids.length) return { changes: 0 }
  const placeholders = ids.map(() => '?').join(', ')
  return db.prepare(`DELETE FROM shopping_cart WHERE user_id = ? AND id IN (${placeholders})`)
    .run(userId, ...ids)
}

module.exports = { findByIdsAndUserId, removeByIdsAndUserId }