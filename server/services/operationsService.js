'use strict'
// 运营与履约业务层：订单检索、发货事务和公开轮播读取
const db = require('../db')
const adminOrderModel = require('../models/adminOrderModel')
const orderItemModel = require('../models/orderItemModel')
const supplierModel = require('../models/supplierModel')
const shipmentModel = require('../models/shipmentModel')
const bannerModel = require('../models/bannerModel')
const { badRequest, notFound, conflict, forbidden, BIZ } = require('../utils/errors')
const { maskName } = require('../utils/mask')

function parsePage(value, fallback) {
  const parsed = Number.parseInt(value, 10)
  return Number.isInteger(parsed) && parsed > 0 ? parsed : fallback
}

function listAdminOrders(query = {}) {
  const page = parsePage(query.page, 1)
  const size = Math.min(parsePage(query.size, 10), 50)
  let status = null
  if (query.status !== undefined && query.status !== '') {
    status = Number(query.status)
    if (!Number.isInteger(status) || status < 0 || status > 5) throw badRequest('订单状态参数有误')
  }
  const result = adminOrderModel.list({
    status,
    keyword: typeof query.keyword === 'string' ? query.keyword.trim() : '',
    limit: size,
    offset: (page - 1) * size
  })
  const list = result.rows.map((row) => {
    const address = JSON.parse(row.address_snapshot)
    return {
      id: row.id,
      order_no: row.order_no,
      receiver: maskName(address.receiver),
      total_amount: row.total_amount,
      pay_amount: row.pay_amount,
      status: row.status,
      create_time: row.create_time
    }
  })
  return { list, total: result.total, page, size }
}

function validateShipment(input = {}) {
  if (!input || typeof input !== 'object' || Array.isArray(input)) throw badRequest('发货参数有误')
  const fields = ['companyCode', 'companyName', 'trackingNo']
  const values = {}
  for (const field of fields) {
    if (typeof input[field] !== 'string' || !input[field].trim() || input[field].trim().length > 100) {
      throw badRequest(`${field}不能为空且长度不能超过 100 位`)
    }
    values[field] = input[field].trim()
  }
  return values
}

function shipOrder(id, input) {
  const orderId = Number(id)
  if (!Number.isInteger(orderId) || orderId <= 0) throw notFound('订单不存在')
  return doShip(orderId, validateShipment(input))
}

// 农户侧：先确认“这个账号有没有已通过审核的农户主体”，再按订单明细判断归属
function supplierIdsOf(user) {
  const ids = supplierModel.listIdsByUserId(user && user.id)
  if (!ids.length) throw forbidden('当前账号名下没有可履约的农户主体，暂不能使用农户工作台')
  return ids
}

function listSupplierOrders(user, query = {}) {
  const supplierIds = supplierIdsOf(user)
  const page = parsePage(query.page, 1)
  const size = Math.min(parsePage(query.size, 10), 50)
  let status = null
  if (query.status !== undefined && query.status !== '') {
    status = Number(query.status)
    if (!Number.isInteger(status) || status < 0 || status > 5) throw badRequest('订单状态参数有误')
  }
  const result = adminOrderModel.listBySupplierIds({
    supplierIds,
    status,
    limit: size,
    offset: (page - 1) * size
  })
  const list = result.rows.map((row) => {
    const address = JSON.parse(row.address_snapshot)
    return {
      id: row.id,
      order_no: row.order_no,
      receiver: maskName(address.receiver),
      total_amount: row.total_amount,
      pay_amount: row.pay_amount,
      status: row.status,
      create_time: row.create_time
    }
  })
  return { list, total: result.total, page, size }
}

function shipOrderBySupplier(user, id, input) {
  const orderId = Number(id)
  if (!Number.isInteger(orderId) || orderId <= 0) throw notFound('订单不存在')
  const supplierIds = supplierIdsOf(user)
  const values = validateShipment(input)
  const order = adminOrderModel.findById(orderId)
  if (!order) throw notFound('订单不存在')
  // 归属校验：明细里每一件商品都必须属于本人农户主体，混单不允许单方发货
  const items = orderItemModel.listByOrderId(orderId)
  if (!items.length) throw notFound('订单不存在')
  const foreign = items.some((item) => !supplierIds.includes(item.supplier_id))
  if (foreign) throw forbidden('该订单包含其他农户的商品，请联系平台统一发货')
  return doShip(orderId, values)
}

// node:sqlite 抛的是通用 ERR_SQLITE_ERROR，具体是哪种约束要看 errcode 与 message，
// 早先只判断 SQLITE_CONSTRAINT_UNIQUE 会让重复运单号漏成 500，这里三种线索都认
function isUniqueViolation(error) {
  if (!error) return false
  const code = String(error.code || '')
  const message = String(error.message || '')
  return code.includes('SQLITE_CONSTRAINT_UNIQUE') ||
    Number(error.errcode) === 2067 ||
    /UNIQUE constraint failed/i.test(message)
}

// 管理端和农户端共用的发货事务：状态必须为 1（已付款待发货）
function doShip(orderId, values) {
  db.exec('BEGIN')
  try {
    const order = adminOrderModel.findById(orderId)
    if (!order) throw notFound('订单不存在')
    if (order.status !== 1) throw conflict('当前订单状态不允许发货', BIZ.ORDER_STATUS_INVALID)
    shipmentModel.create({ orderId, ...values })
    const result = adminOrderModel.markShipped(orderId)
    if (Number(result.changes) === 0) throw conflict('当前订单状态不允许发货', BIZ.ORDER_STATUS_INVALID)
    db.exec('COMMIT')
  } catch (error) {
    db.exec('ROLLBACK')
    if (isUniqueViolation(error)) {
      // 两个唯一约束要分开说：运单号被占用是填写问题，订单已有物流是重复提交
      const target = String(error.message || '')
      if (target.includes('tracking_no')) {
        throw conflict('该运单号已被其他订单使用，请核对后重新填写', BIZ.ORDER_STATUS_INVALID)
      }
      throw conflict('该订单已登记发货', BIZ.ORDER_STATUS_INVALID)
    }
    throw error
  }
  return { orderId, status: 2, ...values }
}

function listBanners() {
  return bannerModel.listActive()
}

module.exports = {
  listAdminOrders,
  shipOrder,
  listSupplierOrders,
  shipOrderBySupplier,
  listBanners
}