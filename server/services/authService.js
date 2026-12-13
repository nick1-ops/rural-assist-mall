'use strict'
// 业务层：登录校验、签发令牌、拼装对外用户对象
// 约定：账号不存在与密码错误返回同一提示，避免账号枚举
const bcrypt = require('bcryptjs')
const userModel = require('../models/userModel')
const { sign } = require('../utils/jwt')
const { badRequest, unauthorized, BIZ } = require('../utils/errors')
const { maskPhone } = require('../utils/mask')

// 只暴露必要字段：密码哈希永不外传，手机号一律脱敏
function toPublicUser(row) {
  if (!row) return null
  return {
    id: row.id,
    username: row.username,
    nickname: row.nickname,
    avatar: row.avatar,
    role: row.role,
    phone: maskPhone(row.phone),
    email: row.email || ''
  }
}

async function login(username, password) {
  const name = typeof username === 'string' ? username.trim() : ''
  const pwd = typeof password === 'string' ? password : ''

  if (!name || !pwd) throw badRequest('用户名和密码不能为空')
  if (name.length > 50 || pwd.length > 64) throw badRequest('用户名或密码长度超出限制')

  const row = userModel.findByUsername(name)
  if (!row) throw unauthorized('用户名或密码错误', BIZ.BAD_CREDENTIALS)
  if (row.status !== 1) throw unauthorized('账号已停用，请联系管理员', BIZ.USER_DISABLED)

  const matched = await bcrypt.compare(pwd, row.password_hash)
  if (!matched) throw unauthorized('用户名或密码错误', BIZ.BAD_CREDENTIALS)

  userModel.touchLoginTime(row.id)

  return {
    token: sign({ id: row.id, role: row.role }),
    user: toPublicUser(row)
  }
}

function profile(userId) {
  const row = userModel.findById(userId)
  if (!row) throw unauthorized('账号不存在，请重新登录')
  return toPublicUser(row)
}

module.exports = { login, profile, toPublicUser }