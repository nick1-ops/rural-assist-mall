'use strict'
// 公开轮播路由：只提供启用中的轮播数据
const express = require('express')
const ctrl = require('../controllers/operationsController')

const router = express.Router()

router.get('/', ctrl.listBanners)

module.exports = router