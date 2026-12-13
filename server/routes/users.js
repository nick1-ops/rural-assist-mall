'use strict'
// 用户模块路由：当前用户资料（地址子资源留给“收货地址”模块生成）
const express = require('express')
const { requireAuth } = require('../middlewares/auth')
const ctrl = require('../controllers/userController')
const addressCtrl = require('../controllers/addressController')

const router = express.Router()

router.get('/me', requireAuth, ctrl.me)
router.put('/me', requireAuth, ctrl.updateProfile)
router.get('/me/addresses', requireAuth, addressCtrl.listAddresses)
router.post('/me/addresses', requireAuth, addressCtrl.createAddress)
router.put('/me/addresses/:id', requireAuth, addressCtrl.updateAddress)
router.delete('/me/addresses/:id', requireAuth, addressCtrl.deleteAddress)

module.exports = router