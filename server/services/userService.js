'use strict'
// 用户业务层：注册、本人资料维护与公开字段脱敏
const bcrypt = require('bcryptjs')
const userModel = require('../models/userModel')
const { badRequest, unauthorized, conflict, BIZ } = require('../utils/errors')
const { maskPhone } = require('../utils/mask')

const USERNAME_PATTERN = /^[A-Za-z0-9_]{4,20}$/
const PHONE_PATTERN = /^\d{11}$/
const PROFILE_FIELDS = new Set(['nickname', 'avatar'])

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

function validateProfile(values) {
  if (!values || typeof values !== 'object' || Array.isArray(values)) throw badRequest('资料参数有误')
  const keys = Object.keys(values)
  if (!keys.length || keys.some((key) => !PROFILE_FIELDS.has(key))) {
    throw badRequest('仅允许修改昵称和头像')
  }
  if ('nickname' in values && (typeof values.nickname !== 'string' || !values.nickname.trim() || values.nickname.trim().length > 30)) {
    throw badRequest('昵称长度须为 1—30 位')
  }
  if ('avatar' in values && values.avatar !== null && (typeof values.avatar !== 'string' || values.avatar.length > 255)) {
    throw badRequest('头像地址最长为 255 位')
  }
}

function validateRegistration({ username, password, nickname, phone }) {
  if (typeof username !== 'string' || !USERNAME_PATTERN.test(username.trim())) {
    throw badRequest('用户名须为 4—20 位字母、数字或下划线')
  }
  if (typeof password !== 'string' || password.length < 6 || password.length > 32) {
    throw badRequest('密码长度须为 6—32 位')
  }
  if (typeof phone !== 'string' || !PHONE_PATTERN.test(phone)) throw badRequest('手机号须为 11 位数字')
  if (nickname !== undefined && (typeof nickname !== 'string' || !nickname.trim() || nickname.trim().length > 30)) {
    throw badRequest('昵称长度须为 1—30 位')
  }
}

function assertUnique(username, phone) {
  if (userModel.findByUsername(username) || userModel.findByPhone(phone)) {
    throw conflict('用户名或手机号已存在', BIZ.USER_EXISTS)
  }
}

async function register(input = {}) {
  const { username, password, nickname, phone } = input
  validateRegistration({ username, password, nickname, phone })
  const normalizedUsername = username.trim()
  assertUnique(normalizedUsername, phone)

  const passwordHash = await bcrypt.hash(password, 10)
  let userId
  try {
    userId = userModel.create({
      username: normalizedUsername,
      passwordHash,
      nickname: nickname === undefined ? normalizedUsername : nickname.trim(),
      phone
    })
  } catch (error) {
    if (userModel.findByUsername(normalizedUsername) || userModel.findByPhone(phone)) {
      throw conflict('用户名或手机号已存在', BIZ.USER_EXISTS)
    }
    throw error
  }

  return toPublicUser(userModel.findById(userId))
}

function profile(userId) {
  const row = userModel.findById(userId)
  if (!row) throw unauthorized('账号不存在，请重新登录')
  return toPublicUser(row)
}

function updateProfile(userId, values) {
  validateProfile(values)
  const row = userModel.findById(userId)
  if (!row) throw unauthorized('账号不存在，请重新登录')
  const updated = userModel.updateProfile(userId, {
    nickname: 'nickname' in values ? values.nickname.trim() : row.nickname,
    avatar: 'avatar' in values ? values.avatar : row.avatar
  })
  return toPublicUser(updated)
}

module.exports = { register, profile, updateProfile, toPublicUser }