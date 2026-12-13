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
router.delete('/items/:id', ctrl.removeItem)

module.exports = router