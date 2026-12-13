'use strict'
// 农户工作台路由：登录即可进，是否有农户资质与订单归属由服务层判定
const express = require('express')
const { requireAuth } = require('../middlewares/auth')
const ctrl = require('../controllers/operationsController')

const router = express.Router()

router.use(requireAuth)
router.get('/', ctrl.listSupplierOrders)
router.post('/:id/ship', ctrl.shipOrderBySupplier)

module.exports = router