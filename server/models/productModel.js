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

// 公开详情带上农户名称与资质状态：用户端要靠这两个信息判断供货方是否可信
const findPublicById = (id) =>
  db.prepare(`SELECT p.id, p.supplier_id, p.category_id, p.name, p.subtitle, p.main_image, p.detail,
    p.origin, p.price, p.stock, p.sales, p.status, p.audit_status,
    s.name AS supplier_name, s.status AS supplier_status
    FROM product p
    LEFT JOIN supplier s ON s.id = p.supplier_id
    WHERE p.id = ? AND p.status = 1 AND p.audit_status = 1 AND p.deleted = 0`).get(id)

function create(values) {
  const result = db.prepare(`INSERT INTO product
    (supplier_id, category_id, name, subtitle, main_image, detail, origin, price, stock, status, audit_status, deleted)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 0, 0, 0)`)
    .run(values.supplierId, values.categoryId, values.name, values.subtitle, values.mainImage,
      values.detail, values.origin, values.price, values.stock)
  return Number(result.lastInsertRowid)
}

// 编辑商品不再改写审核状态：审核由独立接口负责，避免保存一次就回到待审
function update(id, values) {
  return db.prepare(`UPDATE product SET supplier_id = ?, category_id = ?, name = ?, subtitle = ?,
    main_image = ?, detail = ?, origin = ?, price = ?, stock = ?,
    update_time = datetime('now', 'localtime')
    WHERE id = ? AND deleted = 0`)
    .run(values.supplierId, values.categoryId, values.name, values.subtitle, values.mainImage,
      values.detail, values.origin, values.price, values.stock, id)
}

// 管理端列表：不过滤上下架与审核状态，附带农户名与分类名，便于后台直接展示
const ADMIN_FIELDS = `p.id, p.supplier_id, p.category_id, p.name, p.subtitle, p.main_image, p.detail,
  p.origin, p.price, p.stock, p.sales, p.status, p.audit_status, p.create_time, p.update_time,
  s.name AS supplier_name, c.name AS category_name`

function listAdmin({ keyword, categoryId, status, auditStatus, limit, offset }) {
  const where = `p.deleted = 0
    AND (? = '' OR p.name LIKE '%' || ? || '%')
    AND (? = 0 OR p.category_id = ?)
    AND (? = -1 OR p.status = ?)
    AND (? = -1 OR p.audit_status = ?)`
  const params = [keyword, keyword, categoryId, categoryId, status, status, auditStatus, auditStatus]
  const total = db.prepare(`SELECT COUNT(*) AS total FROM product p WHERE ${where}`).get(...params).total
  const list = db
    .prepare(`SELECT ${ADMIN_FIELDS}
      FROM product p
      LEFT JOIN supplier s ON s.id = p.supplier_id
      LEFT JOIN category c ON c.id = p.category_id
      WHERE ${where} ORDER BY p.id DESC LIMIT ? OFFSET ?`)
    .all(...params, limit, offset)
  return { list, total }
}

const findAdminById = (id) =>
  db.prepare(`SELECT ${ADMIN_FIELDS}
    FROM product p
    LEFT JOIN supplier s ON s.id = p.supplier_id
    LEFT JOIN category c ON c.id = p.category_id
    WHERE p.id = ? AND p.deleted = 0`).get(id)

const findById = (id) => db.prepare('SELECT id FROM product WHERE id = ? AND deleted = 0').get(id)

const updateStatus = (id, status) =>
  db.prepare("UPDATE product SET status = ?, update_time = datetime('now', 'localtime') WHERE id = ? AND deleted = 0").run(status, id)

// 审核只改 audit_status：1 通过、2 驳回，商品是否上架仍由 status 控制
const updateAudit = (id, auditStatus) =>
  db.prepare("UPDATE product SET audit_status = ?, update_time = datetime('now', 'localtime') WHERE id = ? AND deleted = 0")
    .run(auditStatus, id)

module.exports = {
  listPublic,
  findPublicById,
  listAdmin,
  findAdminById,
  create,
  update,
  findById,
  updateStatus,
  updateAudit
}