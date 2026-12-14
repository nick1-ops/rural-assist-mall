'use strict'
// 分类与商品业务层：公开筛选、管理校验及图集事务
const db = require('../db')
const categoryModel = require('../models/categoryModel')
const productModel = require('../models/productModel')
const productImageModel = require('../models/productImageModel')
const { badRequest, notFound } = require('../utils/errors')

const SORTS = new Set(['price_asc', 'price_desc', 'new'])
const REQUIRED_FIELDS = ['supplier_id', 'category_id', 'name', 'price', 'stock']

function listCategories() {
  const rows = categoryModel.listActive()
  const nodes = new Map(rows.map((row) => [row.id, { ...row, children: [] }]))
  const roots = []
  for (const node of nodes.values()) {
    const parent = nodes.get(node.parent_id)
    if (parent) parent.children.push(node)
    else if (node.parent_id === null) roots.push(node)
  }
  return roots
}

function parsePage(value, fallback) {
  const parsed = Number.parseInt(value, 10)
  return Number.isInteger(parsed) && parsed > 0 ? parsed : fallback
}

function listProducts(query = {}) {
  const page = parsePage(query.page, 1)
  const size = Math.min(parsePage(query.size, 10), 50)
  const categoryId = query.categoryId === undefined ? 0 : Number(query.categoryId)
  if (!Number.isInteger(categoryId) || categoryId < 0) throw badRequest('分类参数有误')
  const sort = query.sort || 'new'
  if (!SORTS.has(sort)) throw badRequest('排序方式有误')
  const result = productModel.listPublic({
    keyword: typeof query.keyword === 'string' ? query.keyword.trim() : '',
    categoryId,
    limit: size,
    offset: (page - 1) * size,
    sort
  })
  return { ...result, page, size }
}

// 可选枚举参数：缺省用 -1 表示不加条件，传值必须落在允许集合内
function parseEnum(value, allowed, message) {
  if (value === undefined || value === '') return -1
  const parsed = Number(value)
  if (!Number.isInteger(parsed) || !allowed.includes(parsed)) throw badRequest(message)
  return parsed
}

// 管理端列表：公开接口只返回上架且审核通过的商品，后台需要看到全量状态
function listAdminProducts(query = {}) {
  const page = parsePage(query.page, 1)
  const size = Math.min(parsePage(query.size, 10), 50)
  const categoryId = query.categoryId === undefined || query.categoryId === '' ? 0 : Number(query.categoryId)
  if (!Number.isInteger(categoryId) || categoryId < 0) throw badRequest('分类参数有误')
  const result = productModel.listAdmin({
    keyword: typeof query.keyword === 'string' ? query.keyword.trim() : '',
    categoryId,
    status: parseEnum(query.status, [0, 1], '商品状态参数有误'),
    auditStatus: parseEnum(query.auditStatus, [0, 1, 2], '审核状态参数有误'),
    limit: size,
    offset: (page - 1) * size
  })
  return { ...result, page, size }
}

// 管理端详情：下架或待审核商品同样可读，供编辑表单回填
function getAdminProduct(id) {
  const productId = parseProductId(id)
  const product = productModel.findAdminById(productId)
  if (!product) throw notFound('商品不存在')
  return { ...product, images: productImageModel.listByProductId(productId) }
}

function getProductById(id) {
  const productId = Number(id)
  if (!Number.isInteger(productId) || productId <= 0) throw notFound('商品不存在')
  const product = productModel.findPublicById(productId)
  if (!product) throw notFound('商品不存在')
  return {
    ...product,
    images: productImageModel.listByProductId(productId),
    supplier_name: product.supplier_name,
    supplier_status: product.supplier_status
  }
}

function normalizeProduct(input, updating = false) {
  if (!input || typeof input !== 'object' || Array.isArray(input)) throw badRequest('商品参数有误')
  if ('sales' in input) throw badRequest('销量由订单系统维护')
  for (const field of REQUIRED_FIELDS) {
    if (!(field in input)) throw badRequest(`缺少必填字段：${field}`)
  }
  const supplierId = Number(input.supplier_id)
  const categoryId = Number(input.category_id)
  const price = Number(input.price)
  const stock = Number(input.stock)
  if (!Number.isInteger(supplierId) || supplierId <= 0 || !Number.isInteger(categoryId) || categoryId <= 0) {
    throw badRequest('农户或分类参数有误')
  }
  if (!Number.isFinite(price) || price <= 0 || !Number.isInteger(stock) || stock < 0) {
    throw badRequest('价格必须大于 0，库存必须为非负整数')
  }
  if (typeof input.name !== 'string' || !input.name.trim() || input.name.trim().length > 150) {
    throw badRequest('商品名称长度须为 1—150 位')
  }
  const images = input.images === undefined ? [] : input.images
  if (!Array.isArray(images) || images.some((url) => typeof url !== 'string' || !url.trim() || url.length > 500)) {
    throw badRequest('商品图集参数有误')
  }
  return {
    supplierId,
    categoryId,
    name: input.name.trim(),
    subtitle: optionalText(input.subtitle, 255),
    mainImage: optionalText(input.main_image, 500),
    detail: optionalText(input.detail, 20000),
    origin: optionalText(input.origin, 255),
    price: Math.round(price * 100) / 100,
    stock,
    images
  }
}

function optionalText(value, maxLength) {
  if (value === undefined || value === null || value === '') return null
  if (typeof value !== 'string' || value.length > maxLength) throw badRequest('商品字段长度超出限制')
  return value
}

function replaceImages(productId, images) {
  productImageModel.removeByProductId(productId)
  images.forEach((imageUrl, index) => productImageModel.create({ productId, imageUrl: imageUrl.trim(), sort: index }))
}

function createProduct(input) {
  const values = normalizeProduct(input)
  db.exec('BEGIN')
  try {
    const productId = productModel.create(values)
    replaceImages(productId, values.images)
    db.exec('COMMIT')
    return { id: productId, audit_status: 0 }
  } catch (error) {
    db.exec('ROLLBACK')
    throw error
  }
}

function updateProduct(id, input) {
  const productId = parseProductId(id)
  const current = productModel.findAdminById(productId)
  if (!current) throw notFound('商品不存在')
  const values = normalizeProduct(input, true)
  db.exec('BEGIN')
  try {
    productModel.update(productId, values)
    replaceImages(productId, values.images)
    db.exec('COMMIT')
  } catch (error) {
    db.exec('ROLLBACK')
    throw error
  }
  return { id: productId, audit_status: current.audit_status }
}

function parseProductId(id) {
  const productId = Number(id)
  if (!Number.isInteger(productId) || productId <= 0) throw notFound('商品不存在')
  return productId
}

function updateProductStatus(id, input) {
  const productId = parseProductId(id)
  if (!input || ![0, 1].includes(input.status)) throw badRequest('商品状态只能为 0 或 1')
  if (!productModel.findById(productId)) throw notFound('商品不存在')
  productModel.updateStatus(productId, input.status)
  return { id: productId, status: input.status }
}

// 商品审核：新增默认待审（0），管理员通过（1）后配合上架才对用户可见，驳回（2）则不可见
function auditProduct(id, input) {
  const productId = parseProductId(id)
  if (!input || typeof input !== 'object' || Array.isArray(input)) throw badRequest('审核参数有误')
  // 与农户审核保持同一入参名 status；auditStatus 为历史调用方的兼容写法
  const raw = input.status !== undefined ? input.status : input.auditStatus
  const auditStatus = Number(raw)
  if (![1, 2].includes(auditStatus)) throw badRequest('审核结果只能为 1（通过）或 2（驳回）')
  const product = productModel.findAdminById(productId)
  if (!product) throw notFound('商品不存在')
  if (Number(product.audit_status) === auditStatus) {
    return { id: productId, audit_status: auditStatus, status: product.status }
  }
  productModel.updateAudit(productId, auditStatus)
  return { id: productId, audit_status: auditStatus, status: product.status }
}

module.exports = {
  listCategories,
  listProducts,
  listAdminProducts,
  getProductById,
  getAdminProduct,
  createProduct,
  updateProduct,
  updateProductStatus,
  auditProduct
}