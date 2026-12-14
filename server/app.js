'use strict'
// 应用装配：只负责中间件与路由挂载，不负责监听端口（便于测试直接引入）
const express = require('express')
const cors = require('cors')
const config = require('./config')
const path = require('node:path')
const apiRouter = require('./routes')
const { notFoundHandler, errorHandler } = require('./middlewares/errorHandler')
const { createRateLimiter } = require('./middlewares/rateLimit')
const { ok } = require('./utils/response')

const app = express()

app.disable('x-powered-by')
// 生产环境若挂在 Nginx 之后，需要它才能拿到真实 IP
app.set('trust proxy', true)

app.use(cors({ origin: config.corsOrigins, credentials: true }))
app.use(express.json({ limit: '1mb' }))
app.use(express.urlencoded({ extended: false }))
app.use('/uploads', express.static(path.join(__dirname, 'public', 'uploads'), { fallthrough: true, index: false }))
// 项目素材目录：docs/prompts.md 记录的 AIGC 图片，统一以 /assets 前缀访问，便于迁移到 CDN 时只改一处
app.use('/assets', express.static(path.join(__dirname, '..', 'assets'), {
  fallthrough: true,
  index: false,
  maxAge: '7d'
}))

// 访问日志：测试环境关闭，避免干扰用例输出
if (config.env !== 'test') {
  app.use((req, res, next) => {
    const start = Date.now()
    res.on('finish', () => {
      console.log(`${req.method} ${req.originalUrl} ${res.statusCode} ${Date.now() - start}ms`)
    })
    next()
  })
}

// 根路径说明：演示时直接打开 localhost:3000 不至于看到 404
app.get('/', (req, res) =>
  ok(
    res,
    {
      service: 'final-server',
      name: '乡村振兴助农商城 后端接口',
      apiPrefix: '/api',
      entry: '/api/health',
      docs: 'docs/需求与设计说明书.docx'
    },
    '服务运行中'
  )
)

// 全局限流：按 IP，默认每分钟 120 次
app.use(
  '/api',
  createRateLimiter({
    windowMs: config.rateLimit.windowMs,
    max: config.rateLimit.max,
    keyPrefix: 'api'
  }),
  apiRouter
)

app.use(notFoundHandler)
app.use(errorHandler)

module.exports = app