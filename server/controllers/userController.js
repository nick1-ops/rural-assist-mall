'use strict'
// 用户控制器：注册与当前用户资料
const asyncWrap = require('../utils/asyncWrap')
const { ok, created } = require('../utils/response')
const userService = require('../services/userService')

const register = asyncWrap(async (req, res) => created(res, await userService.register(req.body || {})))
const me = asyncWrap(async (req, res) => ok(res, userService.profile(req.user.id)))
const updateProfile = asyncWrap(async (req, res) =>
	ok(res, userService.updateProfile(req.user.id, req.body || {}), '资料修改成功')
)

module.exports = { register, me, updateProfile }