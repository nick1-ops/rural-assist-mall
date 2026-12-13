'use strict'
// 认证模块路由：注册与登录
const express = require('express')
const config = require('../config')
const ctrl = require('../controllers/authController')
const userCtrl = require('../controllers/userController')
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
router.post('/register', userCtrl.register)

module.exports = router