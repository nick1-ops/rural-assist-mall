'use strict'
// 订单路由：订单创建与本人订单操作均要求登录
const express = require('express')
const { requireAuth } = require('../middlewares/auth')
const ctrl = require('../controllers/orderController')
const paymentCtrl = require('../controllers/paymentController')

const router = express.Router()

router.use(requireAuth)
router.post('/', ctrl.createOrder)
router.post('/:id/pay', paymentCtrl.payOrder)
router.get('/', ctrl.listOrders)
router.get('/:id', ctrl.getOrderById)
router.post('/:id/cancel', ctrl.cancelOrder)
router.post('/:id/receive', ctrl.receiveOrder)

module.exports = router