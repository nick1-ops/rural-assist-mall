'use strict'
// 供应商控制器：处理分页列表与审核请求
const asyncWrap = require('../utils/asyncWrap')
const { paged, ok } = require('../utils/response')
const supplierService = require('../services/supplierService')

const listSuppliers = asyncWrap(async (req, res) => {
  const result = supplierService.listSuppliers(req.query)
  return paged(res, result.list, result.total, result.page, result.size)
})

const auditSupplier = asyncWrap(async (req, res) =>
  ok(res, supplierService.auditSupplier(req.params.id, req.body), '审核完成')
)

module.exports = { listSuppliers, auditSupplier }