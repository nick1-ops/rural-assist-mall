'use strict'
// 订单业务层：事务下单、库存与销量维护、状态流转和隐私字段脱敏
const crypto = require('node:crypto')
const db = require('../db')
const orderModel = require('../models/orderModel')
const orderItemModel = require('../models/orderItemModel')
const orderAddressModel = require('../models/orderAddressModel')
const orderCartModel = require('../models/orderCartModel')
const orderProductModel = require('../models/orderProductModel')
const shipmentModel = require('../models/shipmentModel')
const { badRequest, notFound, conflict, BIZ } = require('../utils/errors')
const { maskName, maskPhone } = require('../utils/mask')

const PAGE_SIZE_MAX = 50
const FREIGHT = 0

function makeOrderNo(now = new Date()) {
  const date = `${now.getFullYear()}${String(now.getMonth() + 1).padStart(2, '0')}${String(now.getDate()).padStart(2, '0')}` +
    `${String(now.getHours()).padStart(2, '0')}${String(now.getMinutes()).padStart(2, '0')}${String(now.getSeconds()).padStart(2, '0')}`
  return `${date}${String(crypto.randomInt(0, 1000000)).padStart(6, '0')}`
}

function validateCreateInput(input) {
  if (!input || typeof input !== 'object' || Array.isArray(input)) throw badRequest('订单参数有误')
  const addressId = Number(input.addressId)
  if (!Number.isInteger(addressId) || addressId <= 0) throw badRequest('收货地址参数有误')
  if (!Array.isArray(input.cartItemIds) || !input.cartItemIds.length) throw badRequest('请选择购物车商品')
  const cartItemIds = input.cartItemIds.map(Number)
  if (cartItemIds.some((id) => !Number.isInteger(id) || id <= 0) || new Set(cartItemIds).size !== cartItemIds.length) {
    throw badRequest('购物车项参数有误')
  }
  if (input.remark !== undefined && input.remark !== null && (typeof input.remark !== 'string' || input.remark.length > 500)) {
    throw badRequest('订单备注最长为 500 位')
  }
  return { addressId, cartItemIds, remark: input.remark || null }
}

function createOrder(userId, input) {
  const values = validateCreateInput(input)
  db.exec('BEGIN')
  try {
    const address = orderAddressModel.findByIdAndUserId(values.addressId, userId)
    if (!address) throw notFound('收货地址不存在')
    const cartItems = orderCartModel.findByIdsAndUserId(values.cartItemIds, userId)
    if (cartItems.length !== values.cartItemIds.length) throw notFound('购物车项不存在')
    const orderItems = prepareOrderItems(cartItems)
    const subtotal = orderItems.reduce((sum, item) => sum + item.totalAmount, 0)
    const totalAmount = Math.round(subtotal * 100) / 100
    const payAmount = Math.round((totalAmount + FREIGHT) * 100) / 100
    const orderNo = makeOrderNo()
    const orderId = orderModel.createOrder({
      orderNo, userId, addressSnapshot: JSON.stringify(address), totalAmount, payAmount,
      freight: FREIGHT, remark: values.remark
    })
    persistOrderItems(orderId, orderItems)
    orderCartModel.removeByIdsAndUserId(values.cartItemIds, userId)
    db.exec('COMMIT')
    return { orderId, orderNo, payAmount }
  } catch (error) {
    db.exec('ROLLBACK')
    throw error
  }
}

function prepareOrderItems(cartItems) {
  return cartItems.map((cartItem) => {
    const product = orderProductModel.findById(cartItem.product_id)
    if (!product || product.status !== 1 || product.audit_status !== 1 || product.deleted !== 0) {
      throw conflict('商品当前不可购买', BIZ.ORDER_STATUS_INVALID)
    }
    const totalAmount = Math.round(product.price * cartItem.quantity * 100) / 100
    return {
      productId: product.id,
      supplierId: product.supplier_id,
      productName: product.name,
      productImage: product.main_image,
      unitPrice: product.price,
      quantity: cartItem.quantity,
      totalAmount
    }
  })
}

function persistOrderItems(orderId, orderItems) {
  for (const item of orderItems) {
    const result = orderProductModel.decrementStock(item.productId, item.quantity)
    if (Number(result.changes) === 0) throw conflict('库存不足', BIZ.STOCK_NOT_ENOUGH)
    orderProductModel.incrementSales(item.productId, item.quantity)
    orderItemModel.create(orderId, item)
  }
}

function parsePage(value, fallback) {
  const parsed = Number.parseInt(value, 10)
  return Number.isInteger(parsed) && parsed > 0 ? parsed : fallback
}

function listOrders(userId, query = {}) {
  const page = parsePage(query.page, 1)
  const size = Math.min(parsePage(query.size, 10), PAGE_SIZE_MAX)
  let status = null
  if (query.status !== undefined && query.status !== '') {
    status = Number(query.status)
    if (!Number.isInteger(status) || status < 0 || status > 5) throw badRequest('订单状态参数有误')
  }
  const result = orderModel.listByUserId(userId, { status, limit: size, offset: (page - 1) * size })
  return { ...result, list: result.list.map(sanitizeOrder), page, size }
}

function parseOrderId(id) {
  const orderId = Number(id)
  if (!Number.isInteger(orderId) || orderId <= 0) throw notFound('订单不存在')
  return orderId
}

function getOrderById(userId, id) {
  const orderId = parseOrderId(id)
  const order = orderModel.findByIdAndUserId(orderId, userId)
  if (!order) throw notFound('订单不存在')
  // 说明书表 21：订单详情包含订单、明细与物流，未发货时物流为空
  return {
    ...sanitizeOrder(order),
    items: orderItemModel.listByOrderId(orderId),
    shipment: shipmentModel.findByOrderId(orderId) || null
  }
}

function sanitizeOrder(order) {
  // 与地址簿口径一致：姓名、手机号打码，门牌号保留明文（本人需要分辨具体门牌）
  // 订单只对下单本人可见，管理员订单详情在履约模块中另行放行完整收货信息
  const address = JSON.parse(order.address_snapshot)
  const addressSnapshot = {
    province: address.province,
    city: address.city,
    district: address.district,
    receiver: maskName(address.receiver),
    phone: maskPhone(address.phone),
    detail: address.detail
  }
  return { ...order, address_snapshot: addressSnapshot }
}

function requireOrderForUser(userId, id) {
  const orderId = parseOrderId(id)
  const order = orderModel.findByIdAndUserId(orderId, userId)
  if (!order) throw notFound('订单不存在')
  return { orderId, order }
}

function cancelOrder(userId, id) {
  const { orderId, order } = requireOrderForUser(userId, id)
  if (order.status !== 0) throw conflict('当前订单状态不允许取消', BIZ.ORDER_STATUS_INVALID)
  const items = orderItemModel.listByOrderId(orderId)
  db.exec('BEGIN')
  try {
    const result = orderModel.setCancelled(orderId, userId)
    if (Number(result.changes) === 0) throw conflict('当前订单状态不允许取消', BIZ.ORDER_STATUS_INVALID)
    for (const item of items) orderProductModel.restoreStockAndSales(item.product_id, item.quantity)
    db.exec('COMMIT')
  } catch (error) {
    db.exec('ROLLBACK')
    throw error
  }
  return { id: orderId, status: 4 }
}

function receiveOrder(userId, id) {
  const { orderId, order } = requireOrderForUser(userId, id)
  if (order.status !== 2) throw conflict('当前订单状态不允许确认收货', BIZ.ORDER_STATUS_INVALID)
  db.exec('BEGIN')
  try {
    const result = orderModel.setReceived(orderId, userId)
    if (Number(result.changes) === 0) throw conflict('当前订单状态不允许确认收货', BIZ.ORDER_STATUS_INVALID)
    // 订单与物流同事务更新，避免订单已完成但物流仍显示运输中
    shipmentModel.markReceivedByOrderId(orderId)
    db.exec('COMMIT')
  } catch (error) {
    db.exec('ROLLBACK')
    throw error
  }
  return { id: orderId, status: 3 }
}

module.exports = { createOrder, listOrders, getOrderById, cancelOrder, receiveOrder }