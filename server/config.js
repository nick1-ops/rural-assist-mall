'use strict'
// 环境配置集中读取：所有模块只从这里取配置，不直接读 process.env
require('dotenv').config()

const env = (key, fallback) => {
  const value = process.env[key]
  return value === undefined || value === '' ? fallback : value
}

const config = {
  env: env('NODE_ENV', 'development'),
  port: Number(env('PORT', 3000)),
  jwtSecret: env('JWT_SECRET', 'dev-only-secret-change-me'),
  jwtExpiresIn: env('JWT_EXPIRES_IN', '2h'),
  bcryptRounds: Number(env('BCRYPT_ROUNDS', 10)),
  dbFile: env('DB_FILE', 'data/shop.db'),
  corsOrigins: env('CORS_ORIGINS', 'http://localhost:5173,http://localhost:8080')
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean),
  rateLimit: {
    windowMs: Number(env('RATE_LIMIT_WINDOW_MS', 60 * 1000)),
    max: Number(env('RATE_LIMIT_MAX', 120)),
    loginMax: Number(env('RATE_LIMIT_LOGIN_MAX', 10))
  }
}

if (config.env === 'production' && config.jwtSecret === 'dev-only-secret-change-me') {
  throw new Error('生产环境必须通过 JWT_SECRET 配置独立密钥')
}

module.exports = config