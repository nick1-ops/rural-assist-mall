'use strict'
// 用户控制器：当前用户资料
const asyncWrap = require('../utils/asyncWrap')
const { ok } = require('../utils/response')
const authService = require('../services/authService')

const me = asyncWrap(async (req, res) => ok(res, authService.profile(req.user.id)))

module.exports = { me }