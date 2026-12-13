'use strict'
// 管理端订单路由：管理员查询和发货
const express = require('express')
const { requireAuth, requireRole } = require('../middlewares/auth')
const ctrl = require('../controllers/operationsController')

const router = express.Router()

router.use(requireAuth, requireRole('ADMIN'))
router.get('/', ctrl.listAdminOrders)
router.post('/:id/ship', ctrl.shipOrder)

module.exports = router