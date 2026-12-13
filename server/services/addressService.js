'use strict'
// 收货地址业务层：字段校验、本人资源约束、事务与敏感信息脱敏
// 脱敏口径：收件人姓名与手机号打码（列表、新增、修改一致），门牌号保留明文供本人分辨；
// 完整手机号仅在“修改本人地址”时以 phoneFull 回填，不下发给列表和其他用户。
const db = require('../db')
const addressModel = require('../models/addressModel')
const { badRequest, notFound } = require('../utils/errors')
const { maskPhone, maskName } = require('../utils/mask')

const FIELD_LIMITS = { receiver: 50, phone: 11, province: 50, city: 50, district: 50, detail: 255 }

function normalizeAddress(input = {}) {
  if (!input || typeof input !== 'object' || Array.isArray(input)) throw badRequest('地址参数有误')
  const values = {}
  for (const [field, limit] of Object.entries(FIELD_LIMITS)) {
    const value = input[field]
    if (typeof value !== 'string' || !value.trim() || value.trim().length > limit) {
      throw badRequest(`${field}不能为空且长度不能超过 ${limit} 位`)
    }
    values[field] = value.trim()
  }
  if (!/^\d{11}$/.test(values.phone)) throw badRequest('手机号须为 11 位数字')
  if (input.is_default !== undefined && ![0, 1, false, true].includes(input.is_default)) {
    throw badRequest('默认地址标记只能为 0 或 1')
  }
  values.isDefault = input.is_default === 1 || input.is_default === true ? 1 : 0
  return values
}

function toPublicAddress(row, includeFullPhone = false) {
  return {
    id: row.id,
    receiver: maskName(row.receiver),
    phone: maskPhone(row.phone),
    province: row.province,
    city: row.city,
    district: row.district,
    // 门牌号保留明文：本人需要在地址列表里分辨“3 栋 501”和“3 栋 502”
    detail: row.detail,
    is_default: row.is_default,
    // 仅“修改本人地址”回填时给完整手机号，列表与新增一律不给
    ...(includeFullPhone ? { phoneFull: row.phone } : {})
  }
}

function listAddresses(userId) {
  return addressModel.listByUserId(userId).map((row) => toPublicAddress(row))
}

function createAddress(userId, input) {
  const values = normalizeAddress(input)
  db.exec('BEGIN')
  try {
    if (values.isDefault) addressModel.clearDefaultByUserId(userId)
    const id = addressModel.create(userId, values)
    db.exec('COMMIT')
    return toPublicAddress(addressModel.findByIdAndUserId(id, userId))
  } catch (error) {
    db.exec('ROLLBACK')
    throw error
  }
}

function parseAddressId(id) {
  const addressId = Number(id)
  if (!Number.isInteger(addressId) || addressId <= 0) throw notFound('收货地址不存在')
  return addressId
}

function updateAddress(userId, id, input) {
  const addressId = parseAddressId(id)
  if (!addressModel.findByIdAndUserId(addressId, userId)) throw notFound('收货地址不存在')
  const values = normalizeAddress(input)
  db.exec('BEGIN')
  try {
    if (values.isDefault) addressModel.clearDefaultByUserId(userId)
    addressModel.updateByIdAndUserId(addressId, userId, values)
    db.exec('COMMIT')
  } catch (error) {
    db.exec('ROLLBACK')
    throw error
  }
  const updated = addressModel.findByIdAndUserId(addressId, userId)
  return toPublicAddress(updated, true)
}

function deleteAddress(userId, id) {
  const addressId = parseAddressId(id)
  const result = addressModel.softDeleteByIdAndUserId(addressId, userId)
  if (Number(result.changes) === 0) throw notFound('收货地址不存在')
  return null
}

module.exports = { listAddresses, createAddress, updateAddress, deleteAddress }