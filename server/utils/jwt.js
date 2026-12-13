'use strict'
// JWT 签发与校验：只签发最小载荷（id、role），其余信息按需查库
const jwt = require('jsonwebtoken')
const config = require('../config')

function sign(payload) {
  return jwt.sign(payload, config.jwtSecret, { expiresIn: config.jwtExpiresIn })
}

function verify(token) {
  return jwt.verify(token, config.jwtSecret)
}

module.exports = { sign, verify }