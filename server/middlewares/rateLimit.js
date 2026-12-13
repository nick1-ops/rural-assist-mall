'use strict'
// 限流中间件：内存固定窗口计数
// 说明书 5.4 要求"按 IP 与用户维度限流"：已登录用户按用户 id 分桶，未登录按 IP 分桶
// 单机演示够用；多实例部署应换成 Redis 计数
const { tooManyRequests } = require('../utils/errors')
const { verify } = require('../utils/jwt')

// 能解析出令牌就按用户计数，解析失败（伪造/过期）自然回落到 IP
function resolveKey(req, keyPrefix) {
  const header = req.headers.authorization || ''
  if (header.startsWith('Bearer ')) {
    try {
      const payload = verify(header.slice(7).trim())
      if (payload && payload.id) return `${keyPrefix}:u:${payload.id}`
    } catch (err) {
      // 令牌无效时不在这里报错，交给鉴权中间件处理
    }
  }
  const ip = req.ip || req.socket?.remoteAddress || 'unknown'
  return `${keyPrefix}:ip:${ip}`
}

function createRateLimiter({ windowMs = 60000, max = 120, keyPrefix = 'api', message } = {}) {
  const buckets = new Map()

  // 定期清理过期的桶，避免内存无限增长
  const timer = setInterval(() => {
    const now = Date.now()
    for (const [key, bucket] of buckets) {
      if (bucket.resetAt <= now) buckets.delete(key)
    }
  }, Math.min(windowMs, 60000))
  if (typeof timer.unref === 'function') timer.unref()

  return function rateLimiter(req, res, next) {
    const key = resolveKey(req, keyPrefix)
    const now = Date.now()

    let bucket = buckets.get(key)
    if (!bucket || bucket.resetAt <= now) {
      bucket = { count: 0, resetAt: now + windowMs }
      buckets.set(key, bucket)
    }
    bucket.count += 1

    res.setHeader('X-RateLimit-Limit', String(max))
    res.setHeader('X-RateLimit-Remaining', String(Math.max(0, max - bucket.count)))

    if (bucket.count > max) {
      res.setHeader('Retry-After', String(Math.ceil((bucket.resetAt - now) / 1000)))
      return next(tooManyRequests(message || '请求过于频繁，请稍后再试'))
    }
    return next()
  }
}

module.exports = { createRateLimiter }