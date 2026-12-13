'use strict'
// 认证与鉴权链路自测：健康检查、登录、令牌、角色校验、错误响应
// 运行：npm test（使用内存库，不影响本地数据）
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

let adminToken = ''
let farmerToken = ''

test.before(async () => {
  await seed()
})

test('健康检查返回 200 与服务标识', async () => {
  const res = await request(app).get('/api/health').expect(200)
  assert.equal(res.body.code, 200)
  assert.equal(res.body.data.service, 'final-server')
})

test('未携带令牌访问受保护接口返回 401', async () => {
  const res = await request(app).get('/api/users/me').expect(401)
  assert.equal(res.body.code, 1004)
  assert.equal(res.body.data, null)
})

test('登录：用户名不存在与密码错误返回同一提示', async () => {
  const notExist = await request(app)
    .post('/api/auth/login')
    .send({ username: 'nobody', password: '123456' })
    .expect(401)
  const wrongPwd = await request(app)
    .post('/api/auth/login')
    .send({ username: 'admin', password: 'wrong-password' })
    .expect(401)

  assert.equal(notExist.body.code, 1002)
  assert.equal(wrongPwd.body.message, notExist.body.message)
  assert.ok(!/sqlite|SQL|SELECT|sys_user|at .*\.js/i.test(JSON.stringify(wrongPwd.body)))
})

test('登录：参数缺失返回 400', async () => {
  const res = await request(app).post('/api/auth/login').send({ username: 'admin' }).expect(400)
  assert.equal(res.body.code, 400)
  assert.match(res.body.message, /不能为空/)
})

test('登录成功签发令牌，手机号已脱敏', async () => {
  const res = await request(app)
    .post('/api/auth/login')
    .send({ username: 'admin', password: '123456' })
    .expect(200)

  assert.ok(res.body.data.token, '应返回 token')
  assert.equal(res.body.data.user.role, 'ADMIN')
  assert.equal(res.body.data.user.phone, '138****0001')
  assert.ok(!JSON.stringify(res.body).includes('13800000001'), '响应中不得出现手机号明文')
  assert.ok(!JSON.stringify(res.body).includes('password_hash'), '响应中不得出现密码哈希')
  adminToken = res.body.data.token
})

test('普通用户可读取自己的资料', async () => {
  const login = await request(app)
    .post('/api/auth/login')
    .send({ username: 'farmer', password: '123456' })
    .expect(200)
  farmerToken = login.body.data.token

  const res = await request(app).get('/api/users/me').set('Authorization', `Bearer ${farmerToken}`).expect(200)
  assert.equal(res.body.data.username, 'farmer')
  assert.equal(res.body.data.phone, '138****0002')
})

test('角色校验：普通用户访问管理员接口返回 403', async () => {
  const res = await request(app)
    .get('/api/admin/health')
    .set('Authorization', `Bearer ${farmerToken}`)
    .expect(403)
  assert.equal(res.body.code, 1005)
})

test('角色校验：管理员可访问管理员接口', async () => {
  const res = await request(app)
    .get('/api/admin/health')
    .set('Authorization', `Bearer ${adminToken}`)
    .expect(200)
  assert.equal(res.body.data.role, 'ADMIN')
})

test('被篡改的令牌返回 401', async () => {
  const res = await request(app)
    .get('/api/users/me')
    .set('Authorization', `Bearer ${adminToken}tampered`)
    .expect(401)
  assert.equal(res.body.code, 1004)
})

test('非法 JSON 请求体返回 400 且不回显解析器原文', async () => {
  const response = await request(app)
    .post('/api/auth/login')
    .set('Content-Type', 'application/json')
    .send('{bad json')
    .expect(400)
  assert.equal(response.body.code, 400)
  assert.equal(response.body.message, '请求体不是合法的 JSON')
  assert.ok(!JSON.stringify(response.body).includes('Unexpected'))
})

test('不存在的接口返回 404 且为统一结构', async () => {
  const res = await request(app).get('/api/not-exist').expect(404)
  assert.deepEqual(res.body, { code: 404, message: '接口不存在', data: null })
})