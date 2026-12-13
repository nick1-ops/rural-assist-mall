'use strict'
// 购物车控制器：传递当前用户 ID 并按统一响应格式返回
const asyncWrap = require('../utils/asyncWrap')
const { ok, created } = require('../utils/response')
const cartService = require('../services/cartService')

const getCart = asyncWrap(async (req, res) => ok(res, cartService.getCart(req.user.id)))
const addItem = asyncWrap(async (req, res) => created(res, cartService.addItem(req.user.id, req.body)))
const updateItem = asyncWrap(async (req, res) =>
  ok(res, cartService.updateItem(req.user.id, req.params.id, req.body), '购物车已更新')
)
const removeItem = asyncWrap(async (req, res) => {
  cartService.removeItem(req.user.id, req.params.id)
  return ok(res, null, '购物车项已删除')
})

module.exports = { getCart, addItem, updateItem, removeItem }