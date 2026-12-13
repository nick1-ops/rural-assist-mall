'use strict'
// 分类与商品控制器：提取参数并调用对应业务服务
const asyncWrap = require('../utils/asyncWrap')
const { ok, created, paged } = require('../utils/response')
const productService = require('../services/productService')

const listCategories = asyncWrap(async (req, res) => ok(res, productService.listCategories()))
const listProducts = asyncWrap(async (req, res) => {
  const result = productService.listProducts(req.query)
  return paged(res, result.list, result.total, result.page, result.size)
})
const getProductById = asyncWrap(async (req, res) => ok(res, productService.getProductById(req.params.id)))
const listAdminProducts = asyncWrap(async (req, res) => {
  const result = productService.listAdminProducts(req.query)
  return paged(res, result.list, result.total, result.page, result.size)
})
const getAdminProductById = asyncWrap(async (req, res) => ok(res, productService.getAdminProduct(req.params.id)))
const createProduct = asyncWrap(async (req, res) => created(res, productService.createProduct(req.body)))
const updateProduct = asyncWrap(async (req, res) => ok(res, productService.updateProduct(req.params.id, req.body)))
const updateProductStatus = asyncWrap(async (req, res) =>
  ok(res, productService.updateProductStatus(req.params.id, req.body))
)
const auditProduct = asyncWrap(async (req, res) =>
  ok(res, productService.auditProduct(req.params.id, req.body), '审核完成')
)

module.exports = {
  listCategories,
  listProducts,
  getProductById,
  listAdminProducts,
  getAdminProductById,
  createProduct,
  updateProduct,
  updateProductStatus,
  auditProduct
}