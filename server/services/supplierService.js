'use strict'
// 供应商业务层：分页筛选、审核状态校验及手机号脱敏
const supplierModel = require('../models/supplierModel')
const { badRequest, notFound } = require('../utils/errors')
const { maskPhone } = require('../utils/mask')

function parsePositiveInteger(value, fallback) {
  const parsed = Number.parseInt(value, 10)
  return Number.isInteger(parsed) && parsed > 0 ? parsed : fallback
}

function listSuppliers(query = {}) {
  const page = parsePositiveInteger(query.page, 1)
  const size = Math.min(parsePositiveInteger(query.size, 10), 50)
  let status = null
  if (query.status !== undefined && query.status !== '') {
    status = Number(query.status)
    if (![0, 1, 2].includes(status)) throw badRequest('审核状态只能为 0、1 或 2')
  }
  const result = supplierModel.list({
    keyword: typeof query.keyword === 'string' ? query.keyword.trim() : '',
    status,
    limit: size,
    offset: (page - 1) * size
  })
  return {
    list: result.rows.map((row) => ({ ...row, contact_phone: maskPhone(row.contact_phone) })),
    total: result.total,
    page,
    size
  }
}

function auditSupplier(id, input = {}) {
  const supplierId = Number(id)
  if (!Number.isInteger(supplierId) || supplierId <= 0) throw notFound('农户不存在')
  if (!input || typeof input !== 'object' || Array.isArray(input)) throw badRequest('审核参数有误')
  const status = Number(input.status)
  if (![1, 2].includes(status)) throw badRequest('审核状态只能为 1 或 2')
  const remark = input.remark === undefined || input.remark === null ? null : input.remark
  if (remark !== null && (typeof remark !== 'string' || remark.length > 500)) {
    throw badRequest('审核意见最长为 500 位')
  }
  if (!supplierModel.findById(supplierId)) throw notFound('农户不存在')
  supplierModel.updateAudit(supplierId, status, remark)
  return { id: supplierId, status, audit_remark: remark }
}

module.exports = { listSuppliers, auditSupplier }