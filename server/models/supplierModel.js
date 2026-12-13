'use strict'
// 供应商数据访问层：仅操作 supplier 单表并使用参数化查询
const db = require('../db')

function list({ keyword, status, limit, offset }) {
  const where = `(? = '' OR name LIKE '%' || ? || '%' OR contact_name LIKE '%' || ? || '%')
    AND (? IS NULL OR status = ?)`
  const params = [keyword, keyword, keyword, status, status]
  const total = db.prepare(`SELECT COUNT(*) AS total FROM supplier WHERE ${where}`).get(...params).total
  const rows = db.prepare(`SELECT id, user_id, name, contact_name, contact_phone, province, city,
    district, address, license_url, status, audit_remark, create_time, update_time
    FROM supplier WHERE ${where} ORDER BY create_time DESC, id DESC LIMIT ? OFFSET ?`)
    .all(...params, limit, offset)
  return { rows, total }
}

const findById = (id) => db.prepare('SELECT id FROM supplier WHERE id = ?').get(id)

// 一个账号可能登记多个农户主体，发货时按这些主体的 id 判断订单归属
// 排除已驳回（status = 2）的主体；待审（0）与通过（1）都可履约，商品能上架即说明平台已默许经营
const listIdsByUserId = (userId) =>
  db.prepare('SELECT id FROM supplier WHERE user_id = ? AND status <> 2 ORDER BY id ASC')
    .all(userId).map((row) => row.id)

const updateAudit = (id, status, remark) =>
  db.prepare("UPDATE supplier SET status = ?, audit_remark = ?, update_time = datetime('now', 'localtime') WHERE id = ?")
    .run(status, remark, id)

module.exports = { list, findById, listIdsByUserId, updateAudit }