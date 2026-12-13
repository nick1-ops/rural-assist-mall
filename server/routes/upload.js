'use strict'
// 管理端图片上传路由：鉴权后解析受限 multipart 图片
const express = require('express')
const { requireAuth, requireRole } = require('../middlewares/auth')
const { parseImageUpload } = require('../middlewares/imageUpload')
const ctrl = require('../controllers/uploadController')

const router = express.Router()

router.post('/', requireAuth, requireRole('ADMIN'), parseImageUpload, ctrl.uploadImage)

module.exports = router