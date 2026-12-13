'use strict'
// 管理端商品路由：所有写操作仅允许管理员
const express = require('express')
const { requireAuth, requireRole } = require('../middlewares/auth')
const ctrl = require('../controllers/productController')

const router = express.Router()
const adminOnly = [requireAuth, requireRole('ADMIN')]

// 列表与详情不过滤上下架、审核状态，后台需要看到待审核与已下架商品
router.get('/', ...adminOnly, ctrl.listAdminProducts)
router.get('/:id', ...adminOnly, ctrl.getAdminProductById)
router.post('/', ...adminOnly, ctrl.createProduct)
router.put('/:id', ...adminOnly, ctrl.updateProduct)
router.patch('/:id/status', ...adminOnly, ctrl.updateProductStatus)
router.patch('/:id/audit', ...adminOnly, ctrl.auditProduct)

module.exports = router