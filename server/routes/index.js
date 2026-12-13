'use strict'
// 路由汇总：/api 下按模块挂载，新增模块在这里加一行
const express = require('express')
const config = require('../config')
const { ok } = require('../utils/response')
const { requireAuth, requireRole } = require('../middlewares/auth')

const router = express.Router()

// 健康检查：联调第一步先确认服务活着
router.get('/health', (req, res) =>
  ok(res, { service: 'final-server', env: config.env, time: new Date().toISOString() })
)

router.use('/auth', require('./auth'))
router.use('/users', require('./users'))
router.use('/cart', require('./cart'))
router.use('/orders', require('./orders'))
router.use('/categories', require('./categories'))
router.use('/products', require('./products'))
router.use('/admin/products', require('./adminProducts'))
router.use('/admin/suppliers', require('./suppliers'))
router.use('/admin/orders', require('./adminOrders'))
router.use('/supplier/orders', require('./supplierOrders'))
router.use('/banners', require('./banners'))
router.use('/upload', require('./upload'))

// 管理端探活：用于验证“需要管理员角色”的鉴权链路
router.get('/admin/health', requireAuth, requireRole('ADMIN'), (req, res) =>
  ok(res, { service: 'final-server', env: config.env, operator: req.user.nickname, role: req.user.role })
)

module.exports = router