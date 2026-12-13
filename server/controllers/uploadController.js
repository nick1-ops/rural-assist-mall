'use strict'
// 图片上传控制器：将中间件解析的文件交给上传服务
const asyncWrap = require('../utils/asyncWrap')
const { ok } = require('../utils/response')
const uploadService = require('../services/uploadService')

const uploadImage = asyncWrap(async (req, res) => ok(res, uploadService.storeImage(req.uploadFile), '上传成功'))

module.exports = { uploadImage }