'use strict'
// 购物车路由：所有购物车操作均要求登录
const express = require('express')
const { requireAuth } = require('../middlewares/auth')
const ctrl = require('../controllers/cartController')

const router = express.Router()

router.use(requireAuth)
router.get('/', ctrl.getCart)
router.post('/items', ctrl.addItem)
router.patch('/items/:id', ctrl.updateItem)
// 兼容微信小程序与 App：uni.request 不支持 PATCH，移动端非 H5 分支改走这个别名
router.post('/items/:id/update', ctrl.updateItem)
router.delete('/items/:id', ctrl.removeItem)

module.exports = router