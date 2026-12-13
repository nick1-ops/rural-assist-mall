'use strict'
// 限流自测：把阈值调低到 2，第 3 次请求应返回 429
process.env.NODE_ENV = 'test'
process.env.DB_FILE = ':memory:'
process.env.JWT_SECRET = 'test-secret'
process.env.RATE_LIMIT_MAX = '2'
process.env.RATE_LIMIT_LOGIN_MAX = '2'

const test = require('node:test')
const assert = require('node:assert')
const request = require('supertest')
const app = require('../app')

test('超过阈值后返回 429 并带 Retry-After', async () => {
  await request(app).get('/api/health').expect(200)
  await request(app).get('/api/health').expect(200)

  const third = await request(app).get('/api/health').expect(429)
  assert.equal(third.body.code, 5004)
  assert.equal(third.body.data, null)
  assert.ok(Number(third.headers['retry-after']) > 0, '应返回 Retry-After 秒数')
  assert.equal(third.headers['x-ratelimit-remaining'], '0')
})