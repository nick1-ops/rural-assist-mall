'use strict'
// 管理端图片上传接口测试：验证权限、类型校验与随机文件名保存
process.env.NODE_ENV = 'test'
process.env.DB_FILE = ':memory:'
process.env.JWT_SECRET = 'test-secret'
process.env.RATE_LIMIT_MAX = '1000'
process.env.RATE_LIMIT_LOGIN_MAX = '1000'

const fs = require('node:fs')
const path = require('node:path')
const test = require('node:test')
const assert = require('node:assert')
const request = require('supertest')

const app = require('../app')
const { seed } = require('../scripts/seed')

let adminToken = ''
let userToken = ''
const uploadedFiles = []

async function login(username) {
  const response = await request(app)
    .post('/api/auth/login')
    .send({ username, password: '123456' })
  return response.body.data.token
}

test.before(async () => {
  await seed()
  adminToken = await login('admin')
  userToken = await login('farmer')
})

test.after(() => {
  for (const file of uploadedFiles) {
    if (fs.existsSync(file)) fs.unlinkSync(file)
  }
})

test('非管理员上传图片返回 403', async () => {
  await request(app)
    .post('/api/upload')
    .set('Authorization', `Bearer ${userToken}`)
    .attach('file', Buffer.from('not-an-image'), { filename: 'photo.jpg', contentType: 'image/jpeg' })
    .expect(403)
})

test('未登录上传图片返回 401', async () => {
  await request(app)
    .post('/api/upload')
    .attach('file', Buffer.from('not-an-image'), { filename: 'photo.jpg', contentType: 'image/jpeg' })
    .expect(401)
})

test('管理员上传 .exe 文件返回 400', async () => {
  const response = await request(app)
    .post('/api/upload')
    .set('Authorization', `Bearer ${adminToken}`)
    .attach('file', Buffer.from('MZ executable'), { filename: 'payload.exe', contentType: 'application/octet-stream' })
    .expect(400)
  assert.equal(response.body.code, 400)
})

test('扩展名与 MIME 不匹配、文件超过 2MB 均返回 400', async () => {
  const pngSignature = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])
  await request(app)
    .post('/api/upload')
    .set('Authorization', `Bearer ${adminToken}`)
    .attach('file', pngSignature, { filename: 'wrong-type.png', contentType: 'image/jpeg' })
    .expect(400)
  await request(app)
    .post('/api/upload')
    .set('Authorization', `Bearer ${adminToken}`)
    .attach('file', Buffer.alloc(2 * 1024 * 1024 + 1, 0x61), { filename: 'large.jpg', contentType: 'image/jpeg' })
    .expect(400)
})

test('合法 PNG 图片以随机文件名保存并返回可访问 URL', async () => {
  const pngSignature = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])
  const response = await request(app)
    .post('/api/upload')
    .set('Authorization', `Bearer ${adminToken}`)
    .attach('file', pngSignature, { filename: 'my original banner.png', contentType: 'image/png' })
    .expect(200)

  const url = response.body.data.url
  assert.match(url, /^\/uploads\/\d+-[a-f0-9]{16}\.png$/)
  assert.ok(!url.includes('my original banner'))
  const file = path.join(__dirname, '..', 'public', 'uploads', path.basename(url))
  uploadedFiles.push(file)
  assert.ok(fs.existsSync(file))

  await request(app).get(url).expect(200)
})