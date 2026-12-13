'use strict'
// 用户模块路由：当前用户资料（地址子资源留给“收货地址”模块生成）
const express = require('express')
const { requireAuth } = require('../middlewares/auth')
const ctrl = require('../controllers/userController')

const router = express.Router()

router.get('/me', requireAuth, ctrl.me)
router.put('/me', requireAuth, ctrl.updateProfile)

module.exports = router