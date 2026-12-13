'use strict'
// 供应商管理接口测试：使用内存 SQLite，不影响本地数据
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

let adminToken = ''
let userToken = ''
let pendingSupplierId = 0

test.before(async () => {
  await seed()
  const insert = db.prepare(`INSERT INTO supplier
    (user_id, name, contact_name, contact_phone, province, city, status)
    VALUES (?, ?, ?, ?, ?, ?, ?)`)
  const pending = insert.run(2, '青山果园', '张三', '13812345678', '山东省', '烟台市', 0)
  pendingSupplierId = Number(pending.lastInsertRowid)
  insert.run(2, '丰收农场', '李四', '13912345678', '河南省', '郑州市', 0)
  insert.run(2, '示范合作社', '王五', '13712345678', '河北省', '石家庄市', 1)
  insert.run(2, '停审申请', '赵六', '13612345678', '吉林省', '长春市', 2)

  const admin = await request(app).post('/api/auth/login').send({ username: 'admin', password: '123456' })
  const user = await request(app).post('/api/auth/login').send({ username: 'farmer', password: '123456' })
  adminToken = admin.body.data.token
  userToken = user.body.data.token
})

test('待审列表只返回状态为 0 的农户并脱敏手机号', async () => {
  const res = await request(app)
    .get('/api/admin/suppliers?status=0&page=1&size=1')
    .set('Authorization', `Bearer ${adminToken}`)
    .expect(200)

  assert.equal(res.body.data.total, 2)
  assert.equal(res.body.data.page, 1)
  assert.equal(res.body.data.size, 1)
  assert.equal(res.body.data.list.length, 1)
  assert.equal(res.body.data.list[0].status, 0)
  assert.equal(res.body.data.list[0].contact_phone.slice(3, 7), '****')
  assert.ok(!JSON.stringify(res.body).includes('13912345678'))
})

test('审核通过后状态和审核意见更新', async () => {
  const res = await request(app)
    .patch(`/api/admin/suppliers/${pendingSupplierId}/audit`)
    .set('Authorization', `Bearer ${adminToken}`)
    .send({ status: 1, remark: '资质核验通过' })
    .expect(200)

  assert.equal(res.body.data.status, 1)
  assert.equal(res.body.data.audit_remark, '资质核验通过')

  const list = await request(app)
    .get('/api/admin/suppliers?status=1')
    .set('Authorization', `Bearer ${adminToken}`)
    .expect(200)
  assert.equal(list.body.data.total, 2)
  assert.ok(list.body.data.list.some((item) => item.id === pendingSupplierId))
})

test('普通用户不能读取供应商管理列表或审核', async () => {
  const list = await request(app)
    .get('/api/admin/suppliers')
    .set('Authorization', `Bearer ${userToken}`)
    .expect(403)
  assert.equal(list.body.code, 1005)

  await request(app)
    .patch(`/api/admin/suppliers/${pendingSupplierId}/audit`)
    .set('Authorization', `Bearer ${userToken}`)
    .send({ status: 2 })
    .expect(403)
})

test('未登录请求被拒绝，非法审核状态返回 400，不存在农户返回 404', async () => {
  await request(app).get('/api/admin/suppliers').expect(401)
  await request(app)
    .patch(`/api/admin/suppliers/${pendingSupplierId}/audit`)
    .set('Authorization', `Bearer ${adminToken}`)
    .send({ status: 0 })
    .expect(400)
  await request(app)
    .patch('/api/admin/suppliers/99999/audit')
    .set('Authorization', `Bearer ${adminToken}`)
    .send({ status: 2 })
    .expect(404)
})