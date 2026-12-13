'use strict'
// 分类路由：公开读取启用分类树
const express = require('express')
const ctrl = require('../controllers/productController')

const router = express.Router()

router.get('/', ctrl.listCategories)

module.exports = router