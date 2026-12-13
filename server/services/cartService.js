'use strict'
// 购物车业务层：库存校验、用户隔离、失效标记与金额汇总
const db = require('../db')
const cartModel = require('../models/cartModel')
const cartProductModel = require('../models/cartProductModel')
const { badRequest, notFound, conflict, BIZ } = require('../utils/errors')

const MAX_QUANTITY = 99

function parseId(id, label) {
  const parsed = Number(id)
  if (!Number.isInteger(parsed) || parsed <= 0) throw notFound(`${label}不存在`)
  return parsed
}

function getCart(userId) {
  let totalAmount = 0
  let selectedCount = 0
  const list = cartModel.listByUserId(userId).map((item) => {
    const product = cartProductModel.findById(item.product_id)
    const invalid = !product || product.status !== 1 || product.audit_status !== 1 || product.deleted !== 0
    if (item.selected === 1 && !invalid) {
      selectedCount += item.quantity
      totalAmount += product.price * item.quantity
    }
    return {
      ...item,
      productName: product ? product.name : null,
      mainImage: product ? product.main_image : null,
      price: product ? product.price : null,
      stock: product ? product.stock : 0,
      invalid
    }
  })
  return { list, totalAmount: Math.round(totalAmount * 100) / 100, selectedCount }
}

function validateQuantity(quantity) {
  if (!Number.isInteger(quantity) || quantity < 1 || quantity > MAX_QUANTITY) {
    throw badRequest(`数量必须为 1—${MAX_QUANTITY} 的整数`)
  }
}

function validateAddQuantity(quantity) {
  if (!Number.isInteger(quantity) || quantity < 1) throw badRequest('加购数量必须为正整数')
}

function requirePurchasableProduct(productId) {
  const product = cartProductModel.findById(productId)
  if (!product || product.status !== 1 || product.audit_status !== 1 || product.deleted !== 0) {
    throw notFound('商品不存在或当前不可购买')
  }
  return product
}

function addItem(userId, input = {}) {
  if (!input || typeof input !== 'object' || Array.isArray(input)) throw badRequest('购物车参数有误')
  if (input.productId === undefined || input.productId === null || input.productId === '') {
    throw badRequest('商品 ID 不能为空')
  }
  const productId = parseId(input.productId, '商品')
  const quantity = Number(input.quantity)
  validateAddQuantity(quantity)
  db.exec('BEGIN')
  try {
    const product = requirePurchasableProduct(productId)
    const existing = cartModel.findByProductAndUserId(productId, userId)
    const nextQuantity = (existing ? existing.quantity : 0) + quantity
    if (nextQuantity > product.stock) throw conflict('库存不足', BIZ.STOCK_NOT_ENOUGH)
    cartModel.addOrIncrement(userId, productId, quantity)
    db.exec('COMMIT')
  } catch (error) {
    db.exec('ROLLBACK')
    throw error
  }
  return cartModel.findByProductAndUserId(productId, userId)
}

function updateItem(userId, id, input = {}) {
  const itemId = parseId(id, '购物车项')
  if (!input || typeof input !== 'object' || Array.isArray(input)) throw badRequest('购物车参数有误')
  if (input.quantity === undefined && input.selected === undefined) throw badRequest('至少提供 quantity 或 selected')
  if (Object.keys(input).some((key) => !['quantity', 'selected'].includes(key))) {
    throw badRequest('仅允许修改 quantity 与 selected')
  }
  const item = cartModel.findByIdAndUserId(itemId, userId)
  if (!item) throw notFound('购物车项不存在')
  const quantity = input.quantity === undefined ? item.quantity : Number(input.quantity)
  const selected = input.selected === undefined ? item.selected : normalizeSelected(input.selected)
  if (input.quantity !== undefined) {
    validateQuantity(quantity)
    const product = requirePurchasableProduct(item.product_id)
    if (quantity > product.stock) throw conflict('库存不足', BIZ.STOCK_NOT_ENOUGH)
  }
  cartModel.updateByIdAndUserId(itemId, userId, { quantity, selected })
  return cartModel.findByIdAndUserId(itemId, userId)
}

function normalizeSelected(value) {
  if (![0, 1, false, true].includes(value)) throw badRequest('selected 只能为 0 或 1')
  return value === 1 || value === true ? 1 : 0
}

function removeItem(userId, id) {
  const itemId = parseId(id, '购物车项')
  const result = cartModel.removeByIdAndUserId(itemId, userId)
  if (Number(result.changes) === 0) throw notFound('购物车项不存在')
  return null
}

module.exports = { getCart, addItem, updateItem, removeItem }