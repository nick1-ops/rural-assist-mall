'use strict'
// 商品路由：公开查询商品列表与详情
const express = require('express')
const ctrl = require('../controllers/productController')

const router = express.Router()

router.get('/', ctrl.listProducts)
router.get('/:id', ctrl.getProductById)

module.exports = router