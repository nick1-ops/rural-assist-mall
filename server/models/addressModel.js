'use strict'
// 收货地址数据访问层：所有用户资源查询均同时限定 user_id
const db = require('../db')

const listByUserId = (userId) =>
  db.prepare(`SELECT id, user_id, receiver, phone, province, city, district, detail, is_default, deleted, create_time
    FROM user_address WHERE user_id = ? AND deleted = 0 ORDER BY is_default DESC, id DESC`).all(userId)

const findByIdAndUserId = (id, userId) =>
  db.prepare(`SELECT id, user_id, receiver, phone, province, city, district, detail, is_default, deleted, create_time
    FROM user_address WHERE id = ? AND user_id = ? AND deleted = 0`).get(id, userId)

function create(userId, values) {
  const result = db.prepare(`INSERT INTO user_address
    (user_id, receiver, phone, province, city, district, detail, is_default)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?)`)
    .run(userId, values.receiver, values.phone, values.province, values.city,
      values.district, values.detail, values.isDefault)
  return Number(result.lastInsertRowid)
}

const clearDefaultByUserId = (userId) =>
  db.prepare('UPDATE user_address SET is_default = 0 WHERE user_id = ? AND deleted = 0').run(userId)

function updateByIdAndUserId(id, userId, values) {
  return db.prepare(`UPDATE user_address SET receiver = ?, phone = ?, province = ?, city = ?, district = ?,
    detail = ?, is_default = ? WHERE id = ? AND user_id = ? AND deleted = 0`)
    .run(values.receiver, values.phone, values.province, values.city, values.district,
      values.detail, values.isDefault, id, userId)
}

const softDeleteByIdAndUserId = (id, userId) =>
  db.prepare('UPDATE user_address SET deleted = 1, is_default = 0 WHERE id = ? AND user_id = ? AND deleted = 0')
    .run(id, userId)

module.exports = { listByUserId, findByIdAndUserId, create, clearDefaultByUserId, updateByIdAndUserId, softDeleteByIdAndUserId }