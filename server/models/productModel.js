'use strict'
// 商品数据访问层：仅操作 product 单表，查询条件均使用绑定参数
const db = require('../db')

const SORT_SQL = {
  price_asc: 'price ASC, id DESC',
  price_desc: 'price DESC, id DESC',
  new: 'create_time DESC, id DESC'
}

function listPublic({ keyword, categoryId, limit, offset, sort }) {
  const where = `status = 1 AND audit_status = 1 AND deleted = 0
    AND (? = '' OR name LIKE '%' || ? || '%')
    AND (? = 0 OR category_id = ?)`
  const params = [keyword, keyword, categoryId, categoryId]
  const total = db.prepare(`SELECT COUNT(*) AS total FROM product WHERE ${where}`).get(...params).total
  const list = db
    .prepare(`SELECT id, supplier_id, category_id, name, subtitle, main_image, detail, origin, price, stock, sales, status, audit_status
      FROM product WHERE ${where} ORDER BY ${SORT_SQL[sort]} LIMIT ? OFFSET ?`)
    .all(...params, limit, offset)
  return { list, total }
}

const findPublicById = (id) =>
  db.prepare(`SELECT id, supplier_id, category_id, name, subtitle, main_image, detail, origin, price, stock, sales, status, audit_status
    FROM product WHERE id = ? AND status = 1 AND audit_status = 1 AND deleted = 0`).get(id)

function create(values) {
  const result = db.prepare(`INSERT INTO product
    (supplier_id, category_id, name, subtitle, main_image, detail, origin, price, stock, status, audit_status, deleted)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 0, 0, 0)`)
    .run(values.supplierId, values.categoryId, values.name, values.subtitle, values.mainImage,
      values.detail, values.origin, values.price, values.stock)
  return Number(result.lastInsertRowid)
}

function update(id, values) {
  return db.prepare(`UPDATE product SET supplier_id = ?, category_id = ?, name = ?, subtitle = ?,
    main_image = ?, detail = ?, origin = ?, price = ?, stock = ?, audit_status = ?,
    update_time = datetime('now', 'localtime')
    WHERE id = ? AND deleted = 0`)
    .run(values.supplierId, values.categoryId, values.name, values.subtitle, values.mainImage,
      values.detail, values.origin, values.price, values.stock, values.auditStatus, id)
}

const findById = (id) => db.prepare('SELECT id FROM product WHERE id = ? AND deleted = 0').get(id)

const updateStatus = (id, status) =>
  db.prepare("UPDATE product SET status = ?, update_time = datetime('now', 'localtime') WHERE id = ? AND deleted = 0").run(status, id)

module.exports = { listPublic, findPublicById, create, update, findById, updateStatus }