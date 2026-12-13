'use strict'
// 用户注册与本人资料接口测试：使用内存 SQLite，不影响本地数据
process.env.NODE_ENV = 'test'
process.env.DB_FILE = ':memory:'
process.env.JWT_SECRET = 'test-secret'
process.env.RATE_LIMIT_MAX = '1000'
process.env.RATE_LIMIT_LOGIN_MAX = '1000'

const test = require('node:test')
const assert = require('node:assert')
const request = require('supertest')

const app = require('../app')
const { seed } = require('../scripts/seed')

let userToken = ''

test.before(async () => {
  await seed()
})

test('注册成功返回 201，手机号脱敏且不自动登录', async () => {
  const res = await request(app)
    .post('/api/auth/register')
    .send({ username: 'test_user1', password: 'secure1', nickname: '测试用户', phone: '13900000001' })
    .expect(201)

  assert.equal(res.body.code, 201)
  assert.equal(res.body.data.username, 'test_user1')
  assert.equal(res.body.data.phone, '139****0001')
  assert.ok(!('token' in res.body.data))
  assert.ok(!JSON.stringify(res.body).includes('password_hash'))
  assert.ok(!JSON.stringify(res.body).includes('13900000001'))
})

test('重复用户名返回 409 与业务码 1001', async () => {
  const res = await request(app)
    .post('/api/auth/register')
    .send({ username: 'farmer', password: 'secure1', nickname: '重复账号', phone: '13900000002' })
    .expect(409)

  assert.equal(res.body.code, 1001)
  assert.equal(res.body.data, null)
})

test('弱密码返回 400', async () => {
  const res = await request(app)
    .post('/api/auth/register')
    .send({ username: 'test_user2', password: '123', nickname: '测试用户', phone: '13900000003' })
    .expect(400)

  assert.equal(res.body.code, 400)
})

test('重复手机号返回 409 与业务码 1001', async () => {
  const res = await request(app)
    .post('/api/auth/register')
    .send({ username: 'test_user3', password: 'secure1', nickname: '重复手机号', phone: '13800000002' })
    .expect(409)

  assert.equal(res.body.code, 1001)
})

test('未登录不能修改本人资料', async () => {
  const res = await request(app).put('/api/users/me').send({ nickname: '新昵称' }).expect(401)
  assert.equal(res.body.data, null)
})

test('修改昵称后读取本人资料可见新昵称', async () => {
  const login = await request(app)
    .post('/api/auth/login')
    .send({ username: 'farmer', password: '123456' })
    .expect(200)
  userToken = login.body.data.token

  await request(app)
    .put('/api/users/me')
    .set('Authorization', `Bearer ${userToken}`)
    .send({ nickname: '更新后的农户' })
    .expect(200)

  const res = await request(app).get('/api/users/me').set('Authorization', `Bearer ${userToken}`).expect(200)
  assert.equal(res.body.data.nickname, '更新后的农户')
})