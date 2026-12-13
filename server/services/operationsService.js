'use strict'
// 运营与履约业务层：订单检索、发货事务和公开轮播读取
const db = require('../db')
const adminOrderModel = require('../models/adminOrderModel')
const shipmentModel = require('../models/shipmentModel')
const bannerModel = require('../models/bannerModel')
const { badRequest, notFound, conflict, BIZ } = require('../utils/errors')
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
  const values = validateShipment(input)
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
    if (String(error.code || error.message).includes('SQLITE_CONSTRAINT_UNIQUE')) {
      throw conflict('物流单号或订单已登记发货', BIZ.ORDER_STATUS_INVALID)
    }
    throw error
  }
  return { orderId, status: 2, ...values }
}

function listBanners() {
  return bannerModel.listActive()
}

module.exports = { listAdminOrders, shipOrder, listBanners }