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

const updateAudit = (id, status, remark) =>
  db.prepare("UPDATE supplier SET status = ?, audit_remark = ?, update_time = datetime('now', 'localtime') WHERE id = ?")
    .run(status, remark, id)

module.exports = { list, findById, updateAudit }