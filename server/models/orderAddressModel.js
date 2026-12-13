'use strict'
// 订单地址数据访问层：仅读取当前用户未删除的地址快照来源
const db = require('../db')

const findByIdAndUserId = (id, userId) =>
  db.prepare(`SELECT id, user_id, receiver, phone, province, city, district, detail
    FROM user_address WHERE id = ? AND user_id = ? AND deleted = 0`).get(id, userId)

module.exports = { findByIdAndUserId }