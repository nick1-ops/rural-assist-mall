'use strict'
// 模拟支付接口测试：使用内存 SQLite，不影响本地数据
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
let orderId = 0
let addressId = 0
let productId = 0

async function login() {
  const response = await request(app)
    .post('/api/auth/login')
    .send({ username: 'farmer', password: '123456' })
  return response.body.data.token
}

test.before(async () => {
  await seed()
  userToken = await login()
  addressId = Number(db.prepare(`INSERT INTO user_address
    (user_id, receiver, phone, province, city, district, detail)
    VALUES (?, ?, ?, ?, ?, ?, ?)`)
    .run(2, '测试收件人', '13812345678', '浙江省', '杭州市', '西湖区', '测试路 1 号').lastInsertRowid)
  const supplierId = Number(db.prepare(`INSERT INTO supplier
    (user_id, name, contact_name, contact_phone, province, city, status)
    VALUES (?, ?, ?, ?, ?, ?, 1)`)
    .run(2, '支付测试农场', '测试联系人', '13912345678', '浙江省', '杭州市').lastInsertRowid)
  const categoryId = Number(db.prepare('INSERT INTO category (name) VALUES (?)').run('支付测试分类').lastInsertRowid)
  productId = Number(db.prepare(`INSERT INTO product
    (supplier_id, category_id, name, price, stock, status, audit_status)
    VALUES (?, ?, ?, ?, ?, 1, 1)`)
    .run(supplierId, categoryId, '支付测试商品', 10, 5).lastInsertRowid)
  const cartItemId = Number(db.prepare(`INSERT INTO shopping_cart (user_id, product_id, quantity, selected)
    VALUES (?, ?, ?, 1)`)
    .run(2, productId, 1).lastInsertRowid)
  const created = await request(app)
    .post('/api/orders')
    .set('Authorization', `Bearer ${userToken}`)
    .send({ addressId, cartItemIds: [cartItemId] })
    .expect(201)
  orderId = created.body.data.orderId
})

test('支付成功后写入模拟流水并将订单状态更新为已支付', async () => {
  const response = await request(app)
    .post(`/api/orders/${orderId}/pay`)
    .set('Authorization', `Bearer ${userToken}`)
    .expect(200)
  assert.equal(response.body.data.channel, 'mock')
  assert.equal(response.body.data.status, 1)

  const order = db.prepare('SELECT status, pay_type, pay_time FROM order_info WHERE id = ?').get(orderId)
  assert.equal(order.status, 1)
  assert.equal(order.pay_type, 'mock')
  assert.ok(order.pay_time)
  assert.equal(db.prepare('SELECT COUNT(*) AS count FROM payment WHERE order_id = ?').get(orderId).count, 1)
})

test('重复支付幂等返回同一 pay_no 且不重复写流水', async () => {
  const first = await request(app)
    .post(`/api/orders/${orderId}/pay`)
    .set('Authorization', `Bearer ${userToken}`)
    .expect(200)
  const second = await request(app)
    .post(`/api/orders/${orderId}/pay`)
    .set('Authorization', `Bearer ${userToken}`)
    .expect(200)
  assert.equal(second.body.data.payNo, first.body.data.payNo)
  assert.equal(db.prepare('SELECT COUNT(*) AS count FROM payment WHERE order_id = ?').get(orderId).count, 1)
})

test('支付不存在的订单返回 404', async () => {
  await request(app)
    .post('/api/orders/999999/pay')
    .set('Authorization', `Bearer ${userToken}`)
    .expect(404)
})

async function createPendingOrder() {
  const cartItemId = Number(db.prepare(`INSERT INTO shopping_cart (user_id, product_id, quantity, selected)
    VALUES (?, ?, 1, 1)`)
    .run(2, productId).lastInsertRowid)
  const created = await request(app)
    .post('/api/orders')
    .set('Authorization', `Bearer ${userToken}`)
    .send({ addressId, cartItemIds: [cartItemId] })
    .expect(201)
  return created.body.data.orderId
}

test('已取消订单不能支付，返回 409/4002 且不写流水', async () => {
  const cancelledOrderId = await createPendingOrder()
  await request(app)
    .post(`/api/orders/${cancelledOrderId}/cancel`)
    .set('Authorization', `Bearer ${userToken}`)
    .expect(200)
  const response = await request(app)
    .post(`/api/orders/${cancelledOrderId}/pay`)
    .set('Authorization', `Bearer ${userToken}`)
    .expect(409)
  assert.equal(response.body.code, 4002)
  assert.equal(db.prepare('SELECT COUNT(*) AS count FROM payment WHERE order_id = ?').get(cancelledOrderId).count, 0)
})

test('支付他人订单返回 404 且不写流水', async () => {
  const otherOrderId = await createPendingOrder()
  const adminToken = (await request(app)
    .post('/api/auth/login')
    .send({ username: 'admin', password: '123456' })).body.data.token
  await request(app)
    .post(`/api/orders/${otherOrderId}/pay`)
    .set('Authorization', `Bearer ${adminToken}`)
    .expect(404)
  assert.equal(db.prepare('SELECT COUNT(*) AS count FROM payment WHERE order_id = ?').get(otherOrderId).count, 0)
})

test('未登录不能发起模拟支付', async () => {
  await request(app).post(`/api/orders/${orderId}/pay`).expect(401)
})