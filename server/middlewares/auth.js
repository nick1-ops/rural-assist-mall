'use strict'
// 鉴权中间件：校验 Bearer Token，并把最新的用户记录挂到 req.user
const { verify } = require('../utils/jwt')
const { unauthorized, forbidden } = require('../utils/errors')
const userModel = require('../models/userModel')

function requireAuth(req, res, next) {
  const header = req.headers.authorization || ''
  const token = header.startsWith('Bearer ') ? header.slice(7).trim() : ''
  if (!token) return next(unauthorized('请先登录'))

  let payload
  try {
    payload = verify(token)
  } catch (err) {
    // 过期与被篡改都按未登录处理，不区分具体原因，避免给攻击者提供信息
    return next(unauthorized())
  }

  const row = userModel.findById(payload.id)
  if (!row) return next(unauthorized('账号不存在，请重新登录'))
  if (row.status !== 1) return next(unauthorized('账号已停用，请联系管理员'))

  req.user = { id: row.id, username: row.username, nickname: row.nickname, role: row.role }
  return next()
}

// 角色校验，用法：requireRole('ADMIN')
function requireRole(...roles) {
  return (req, res, next) => {
    if (!req.user) return next(unauthorized())
    if (!roles.includes(req.user.role)) return next(forbidden())
    return next()
  }
}

module.exports = { requireAuth, requireRole }