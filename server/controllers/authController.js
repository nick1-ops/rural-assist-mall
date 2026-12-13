'use strict'
// 认证控制器：只做取参、调 service、按统一结构返回
const asyncWrap = require('../utils/asyncWrap')
const { ok } = require('../utils/response')
const authService = require('../services/authService')

const login = asyncWrap(async (req, res) => {
  const { username, password } = req.body || {}
  const result = await authService.login(username, password)
  return ok(res, result, '登录成功')
})

module.exports = { login }