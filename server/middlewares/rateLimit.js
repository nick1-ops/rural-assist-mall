'use strict'
// 限流中间件：内存固定窗口计数，按 IP 分桶
// 单机演示够用；多实例部署应换成 Redis 计数
const { tooManyRequests } = require('../utils/errors')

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
    const ip = req.ip || req.socket?.remoteAddress || 'unknown'
    const key = `${keyPrefix}:${ip}`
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