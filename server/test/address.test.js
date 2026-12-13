'use strict'
// 收货地址接口测试：使用内存 SQLite，不影响本地数据
process.env.NODE_ENV = 'test'
process.env.DB_FILE = ':memory:'
process.env.JWT_SECRET = 'test-secret'
process.env.RATE_LIMIT_MAX = '1000'
process.env.RATE_LIMIT_LOGIN_MAX = '1000'

const test = require('node:test')
const assert = require('node:assert')
const request = require('supertest')

const app = require('../app')
const db = require('../db')
const { seed } = require('../scripts/seed')

let userToken = ''
let otherUserToken = ''
let userAddressId = 0
let otherAddressId = 0

const addressBody = (overrides = {}) => ({
  receiver: '张三',
  phone: '13812345678',
  province: '浙江省',
  city: '杭州市',
  district: '西湖区',
  detail: '文三路 100 号 1 幢 101 室',
  is_default: 0,
  ...overrides
})

async function login(username) {
  const response = await request(app).post('/api/auth/login').send({ username, password: '123456' })
  return response.body.data.token
}

test.before(async () => {
  await seed()
  userToken = await login('farmer')
  otherUserToken = await login('admin')

  const userAddress = await request(app)
    .post('/api/users/me/addresses')
    .set('Authorization', `Bearer ${userToken}`)
    .send(addressBody({ is_default: 1 }))
    .expect(201)
  userAddressId = userAddress.body.data.id

  const otherAddress = await request(app)
    .post('/api/users/me/addresses')
    .set('Authorization', `Bearer ${otherUserToken}`)
    .send(addressBody({ receiver: '李四', phone: '13912345678', is_default: 1 }))
    .expect(201)
  otherAddressId = otherAddress.body.data.id
})

test('新增地址后列表可见且列表敏感字段脱敏', async () => {
  const created = await request(app)
    .post('/api/users/me/addresses')
    .set('Authorization', `Bearer ${userToken}`)
    .send(addressBody({ receiver: '王五', phone: '13712345678' }))
    .expect(201)
  assert.equal(created.body.data.phone, '137****5678')
  assert.ok(!('phoneFull' in created.body.data))

  const list = await request(app)
    .get('/api/users/me/addresses')
    .set('Authorization', `Bearer ${userToken}`)
    .expect(200)
  assert.ok(list.body.data.some((item) => item.id === created.body.data.id))
  assert.equal(list.body.data[0].is_default, 1)
  assert.equal(list.body.data[0].phone, '138****5678')
  assert.ok(!JSON.stringify(list.body).includes('13812345678'))
})

test('不能修改其他用户的地址，统一返回 404', async () => {
  const res = await request(app)
    .put(`/api/users/me/addresses/${otherAddressId}`)
    .set('Authorization', `Bearer ${userToken}`)
    .send(addressBody({ receiver: '越权修改' }))
    .expect(404)
  assert.equal(res.body.data, null)

  const unchanged = db.prepare('SELECT receiver FROM user_address WHERE id = ? AND user_id = ?')
    .get(otherAddressId, 1)
  assert.equal(unchanged.receiver, '李四')
})

test('用户只能有一个有效默认地址，PUT 本人地址返回 phoneFull', async () => {
  const created = await request(app)
    .post('/api/users/me/addresses')
    .set('Authorization', `Bearer ${userToken}`)
    .send(addressBody({ receiver: '赵六', phone: '13612345678', is_default: 1 }))
    .expect(201)
  const update = await request(app)
    .put(`/api/users/me/addresses/${created.body.data.id}`)
    .set('Authorization', `Bearer ${userToken}`)
    .send(addressBody({ receiver: '赵六', phone: '13612345678', is_default: 1 }))
    .expect(200)
  assert.equal(update.body.data.phone, '136****5678')
  assert.equal(update.body.data.phoneFull, '13612345678')

  const defaults = db.prepare('SELECT COUNT(*) AS count FROM user_address WHERE user_id = ? AND is_default = 1 AND deleted = 0')
    .get(2).count
  assert.equal(defaults, 1)
  assert.notEqual(userAddressId, otherAddressId)
})

test('未登录不能操作地址，删除后从列表隐藏', async () => {
  await request(app).get('/api/users/me/addresses').expect(401)
  await request(app)
    .delete(`/api/users/me/addresses/${userAddressId}`)
    .set('Authorization', `Bearer ${userToken}`)
    .expect(200)

  const list = await request(app)
    .get('/api/users/me/addresses')
    .set('Authorization', `Bearer ${userToken}`)
    .expect(200)
  assert.ok(!list.body.data.some((item) => item.id === userAddressId))
})

test('门牌号保留明文供本人分辨，完整手机号只在修改回填时出现', async () => {
  const created = await request(app)
    .post('/api/users/me/addresses')
    .set('Authorization', `Bearer ${userToken}`)
    .send(addressBody({ detail: '文三路 100 号 1 幢 101 室' }))
    .expect(201)
  // 姓名与手机号脱敏，门牌号不打码
  assert.equal(created.body.data.receiver, '张*')
  assert.equal(created.body.data.phone, '138****5678')
  assert.equal(created.body.data.detail, '文三路 100 号 1 幢 101 室')
  assert.ok(!('phoneFull' in created.body.data))

  const list = await request(app)
    .get('/api/users/me/addresses')
    .set('Authorization', `Bearer ${userToken}`)
    .expect(200)
  const row = list.body.data.find((item) => item.id === created.body.data.id)
  assert.ok(row)
  assert.equal(row.detail, '文三路 100 号 1 幢 101 室')
  assert.ok(!('phoneFull' in row))
})