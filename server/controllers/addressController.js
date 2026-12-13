'use strict'
// 收货地址控制器：转发当前用户 ID 与地址请求到业务服务
const asyncWrap = require('../utils/asyncWrap')
const { ok, created } = require('../utils/response')
const addressService = require('../services/addressService')

const listAddresses = asyncWrap(async (req, res) => ok(res, addressService.listAddresses(req.user.id)))
const createAddress = asyncWrap(async (req, res) => created(res, addressService.createAddress(req.user.id, req.body)))
const updateAddress = asyncWrap(async (req, res) =>
  ok(res, addressService.updateAddress(req.user.id, req.params.id, req.body), '地址修改成功')
)
const deleteAddress = asyncWrap(async (req, res) => {
  addressService.deleteAddress(req.user.id, req.params.id)
  return ok(res, null, '地址删除成功')
})

module.exports = { listAddresses, createAddress, updateAddress, deleteAddress }