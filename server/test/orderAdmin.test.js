'use strict'
// 管理端订单与发货接口测试：使用内存 SQLite，不影响本地数据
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
let pendingOrderId = 0
let unpaidOrderId = 0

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
  const address = JSON.stringify({
    receiver: '张三', phone: '13812345678', province: '浙江省', city: '杭州市',
    district: '西湖区', detail: '文三路 100 号'
  })
  const pending = db.prepare(`INSERT INTO order_info
    (order_no, user_id, address_snapshot, total_amount, pay_amount, freight, status)
    VALUES (?, ?, ?, ?, ?, ?, ?)`)
    .run('20261214120000000001', 2, address, 99, 99, 0, 1)
  pendingOrderId = Number(pending.lastInsertRowid)
  const unpaid = db.prepare(`INSERT INTO order_info
    (order_no, user_id, address_snapshot, total_amount, pay_amount, freight, status)
    VALUES (?, ?, ?, ?, ?, ?, ?)`)
    .run('20261214120000000002', 2, address, 30, 30, 0, 0)
  unpaidOrderId = Number(unpaid.lastInsertRowid)
})

test('管理员订单列表支持订单号和收货人查询并脱敏', async () => {
  const byReceiver = await request(app)
    .get('/api/admin/orders?keyword=%E5%BC%A0%E4%B8%89&status=1')
    .set('Authorization', `Bearer ${adminToken}`)
    .expect(200)
  assert.equal(byReceiver.body.data.total, 1)
  assert.equal(byReceiver.body.data.list[0].order_no, '20261214120000000001')
  assert.equal(byReceiver.body.data.list[0].receiver, '张*')

  const byNumber = await request(app)
    .get('/api/admin/orders?keyword=000002')
    .set('Authorization', `Bearer ${adminToken}`)
    .expect(200)
  assert.equal(byNumber.body.data.total, 1)
  assert.equal(byNumber.body.data.list[0].pay_amount, 30)
})

test('普通用户不能读取管理端订单列表', async () => {
  await request(app)
    .get('/api/admin/orders')
    .set('Authorization', `Bearer ${userToken}`)
    .expect(403)
})

test('管理员发货后订单更新为已发货且物流记录同一事务写入', async () => {
  const response = await request(app)
    .post(`/api/admin/orders/${pendingOrderId}/ship`)
    .set('Authorization', `Bearer ${adminToken}`)
    .send({ companyCode: 'sf', companyName: '顺丰速运', trackingNo: 'SF202612140001' })
    .expect(200)
  assert.equal(response.body.data.status, 2)

  const order = db.prepare('SELECT status, ship_time FROM order_info WHERE id = ?').get(pendingOrderId)
  assert.equal(order.status, 2)
  assert.ok(order.ship_time)
  const shipment = db.prepare('SELECT status, tracking_no FROM shipment WHERE order_id = ?').get(pendingOrderId)
  assert.equal(shipment.status, 1)
  assert.equal(shipment.tracking_no, 'SF202612140001')
})

test('用户确认收货后订单完成且物流同步签收', async () => {
  const before = await request(app)
    .get(`/api/orders/${pendingOrderId}`)
    .set('Authorization', `Bearer ${userToken}`)
    .expect(200)
  assert.equal(before.body.data.shipment.tracking_no, 'SF202612140001')

  await request(app)
    .post(`/api/orders/${pendingOrderId}/receive`)
    .set('Authorization', `Bearer ${userToken}`)
    .expect(200)

  const order = db.prepare('SELECT status, receive_time FROM order_info WHERE id = ?').get(pendingOrderId)
  assert.equal(order.status, 3)
  assert.ok(order.receive_time)
  const shipment = db.prepare('SELECT status, receive_time FROM shipment WHERE order_id = ?').get(pendingOrderId)
  assert.equal(shipment.status, 2)
  assert.ok(shipment.receive_time)

  const after = await request(app)
    .get(`/api/orders/${pendingOrderId}`)
    .set('Authorization', `Bearer ${userToken}`)
    .expect(200)
  assert.equal(after.body.data.shipment.status, 2)
})

test('非已支付订单不能发货，返回 409/4002', async () => {
  const response = await request(app)
    .post(`/api/admin/orders/${unpaidOrderId}/ship`)
    .set('Authorization', `Bearer ${adminToken}`)
    .send({ companyCode: 'sf', companyName: '顺丰速运', trackingNo: 'SF202612140002' })
    .expect(409)
  assert.equal(response.body.code, 4002)
  assert.equal(db.prepare('SELECT COUNT(*) AS count FROM shipment WHERE tracking_no = ?')
    .get('SF202612140002').count, 0)
})

test('公开轮播只返回启用项且按 sort 升序', async () => {
  const insert = db.prepare('INSERT INTO banner (title, image, link, sort, status) VALUES (?, ?, ?, ?, ?)')
  insert.run('靠后轮播', '/uploads/late.png', null, 20, 1)
  insert.run('停用轮播', '/uploads/disabled.png', null, 1, 0)
  insert.run('靠前轮播', '/uploads/early.png', null, 1, 1)
  const response = await request(app).get('/api/banners').expect(200)
  assert.deepEqual(response.body.data.map((item) => item.title), ['靠前轮播', '靠后轮播'])
})