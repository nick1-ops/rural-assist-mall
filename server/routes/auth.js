'use strict'
// 认证模块路由：登录已实现；注册留给“用户与权限”模块生成（POST /api/auth/register）
const express = require('express')
const config = require('../config')
const ctrl = require('../controllers/authController')
const { createRateLimiter } = require('../middlewares/rateLimit')

const router = express.Router()

// 登录接口单独收紧限流，防止撞库
const loginLimiter = createRateLimiter({
  windowMs: config.rateLimit.windowMs,
  max: config.rateLimit.loginMax,
  keyPrefix: 'login',
  message: '登录尝试过于频繁，请稍后再试'
})

router.post('/login', loginLimiter, ctrl.login)

module.exports = router