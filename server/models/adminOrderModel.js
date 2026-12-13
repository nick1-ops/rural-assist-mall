'use strict'
// 管理端订单数据访问层：仅查询和更新 order_info，不使用表别名
const db = require('../db')

function list({ status, keyword, limit, offset }) {
  const where = `deleted = 0 AND (? IS NULL OR status = ?)
    AND (? = '' OR order_no LIKE '%' || ? || '%' OR json_extract(address_snapshot, '$.receiver') LIKE '%' || ? || '%')`
  const params = [status, status, keyword, keyword, keyword]
  const total = db.prepare(`SELECT COUNT(*) AS total FROM order_info WHERE ${where}`).get(...params).total
  const rows = db.prepare(`SELECT id, order_no, address_snapshot, total_amount, pay_amount, status, create_time
    FROM order_info WHERE ${where} ORDER BY create_time DESC, id DESC LIMIT ? OFFSET ?`)
    .all(...params, limit, offset)
  return { rows, total }
}

const findById = (id) =>
  db.prepare('SELECT id, status FROM order_info WHERE id = ? AND deleted = 0').get(id)

const markShipped = (id) =>
  db.prepare(`UPDATE order_info SET status = 2, ship_time = datetime('now', 'localtime'),
    update_time = datetime('now', 'localtime') WHERE id = ? AND deleted = 0 AND status = 1`).run(id)

module.exports = { list, findById, markShipped }