'use strict'
// 管理端供应商路由：供应商列表和审核仅管理员可访问
const express = require('express')
const { requireAuth, requireRole } = require('../middlewares/auth')
const ctrl = require('../controllers/supplierController')

const router = express.Router()

router.use(requireAuth, requireRole('ADMIN'))
router.get('/', ctrl.listSuppliers)
router.patch('/:id/audit', ctrl.auditSupplier)

module.exports = router