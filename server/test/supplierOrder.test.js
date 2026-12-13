'use strict'
// 农户工作台接口测试：列表按农户主体过滤、发货前做订单归属校验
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

let farmerToken = ''
let adminToken = ''
let mineOrderId = 0
let mixedOrderId = 0
const otherSupplierId = 99

async function login(username) {
  const response = await request(app)
    .post('/api/auth/login')
    .send({ username, password: '123456' })
  return response.body.data.token
}

function insertOrder(orderNo, status) {
  const address = JSON.stringify({
    receiver: '张三', phone: '13812345678', province: '浙江省', city: '杭州市',
    district: '西湖区', detail: '文三路 100 号'
  })
  return Number(db.prepare(`INSERT INTO order_info
    (order_no, user_id, address_snapshot, total_amount, pay_amount, freight, status)
    VALUES (?, ?, ?, ?, ?, ?, ?)`).run(orderNo, 2, address, 50, 50, 0, status).lastInsertRowid)
}

function insertItem(orderId, supplierId, productId, name) {
  db.prepare(`INSERT INTO order_item
    (order_id, product_id, supplier_id, product_name, product_image, unit_price, quantity, total_amount)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?)`)
    .run(orderId, productId, supplierId, name, '/uploads/demo.png', 50, 1, 50)
}

test.before(async () => {
  await seed()
  farmerToken = await login('farmer')
  adminToken = await login('admin')
  // farmer（user_id = 2）名下两个农户主体：1 已通过、2 已驳回；第三个用户 3 持有别家主体 99
  db.prepare(`INSERT INTO sys_user (id, username, password_hash, nickname, role) VALUES (?, ?, ?, ?, ?)`)
    .run(3, 'other', 'hash', '别家农户', 'USER')
  const supplier = db.prepare(`INSERT INTO supplier
    (id, user_id, name, contact_name, contact_phone, province, city, district, address, license_url, status, audit_remark)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`)
  supplier.run(1, 2, '云岭生态农场', '李建国', '13700001111', '云南', '曲靖市', '会泽县', '者海镇新村 12 号', '/uploads/demo.png', 1, '')
  supplier.run(2, 2, '秦岭蜂场', '赵春花', '13700004444', '陕西', '汉中市', '留坝县', '火烧店镇蜂场', '/uploads/demo.png', 2, '资质模糊')
  supplier.run(otherSupplierId, 3, '其他农户主体', '王五', '13700009999', '云南', '昆明市', '呈贡区', '某路 1 号', '/uploads/demo.png', 1, '')
  db.prepare('INSERT INTO category (id, name, sort, status) VALUES (?, ?, ?, ?)').run(1, '干货', 1, 1)
  const product = db.prepare(`INSERT INTO product
    (id, supplier_id, category_id, name, price, stock, status, audit_status) VALUES (?, ?, ?, ?, ?, ?, ?, ?)`)
  product.run(1, 1, 1, '深山干香菇 250g', 45, 100, 1, 1)
  product.run(2, otherSupplierId, 1, '别家的土蜂蜜 500g', 60, 100, 1, 1)
  // 订单 A：全部商品属于 farmer 名下的农户主体
  mineOrderId = insertOrder('20261214130000000001', 1)
  insertItem(mineOrderId, 1, 1, '深山干香菇 250g')
  // 订单 B：混入一条其他农户的商品，用于验证归属校验
  mixedOrderId = insertOrder('20261214130000000002', 1)
  insertItem(mixedOrderId, 1, 1, '深山干香菇 250g')
  insertItem(mixedOrderId, otherSupplierId, 2, '别家的土蜂蜜 500g')
})

test('农户订单列表只返回本人商品相关订单并脱敏收货人', async () => {
  const response = await request(app)
    .get('/api/supplier/orders?status=1')
    .set('Authorization', `Bearer ${farmerToken}`)
    .expect(200)
  const numbers = response.body.data.list.map((item) => item.order_no)
  assert.ok(numbers.includes('20261214130000000001'))
  assert.ok(numbers.includes('20261214130000000002'))
  const mine = response.body.data.list.find((item) => item.order_no === '20261214130000000001')
  assert.equal(mine.receiver, '张*')
  assert.equal(mine.status, 1)
})

test('没有农户主体的账号访问农户工作台返回 403/1005', async () => {
  const response = await request(app)
    .get('/api/supplier/orders')
    .set('Authorization', `Bearer ${adminToken}`)
    .expect(403)
  assert.equal(response.body.code, 1005)
})

test('未登录访问农户工作台返回 401/1004', async () => {
  const response = await request(app).get('/api/supplier/orders').expect(401)
  assert.equal(response.body.code, 1004)
})

test('农户给自己商品订单发货成功并写入物流记录', async () => {
  const response = await request(app)
    .post(`/api/supplier/orders/${mineOrderId}/ship`)
    .set('Authorization', `Bearer ${farmerToken}`)
    .send({ companyCode: 'zt', companyName: '中通快递', trackingNo: 'ZT202612140001' })
    .expect(200)
  assert.equal(response.body.data.status, 2)
  const order = db.prepare('SELECT status, ship_time FROM order_info WHERE id = ?').get(mineOrderId)
  assert.equal(order.status, 2)
  assert.ok(order.ship_time)
  const shipment = db.prepare('SELECT tracking_no FROM shipment WHERE order_id = ?').get(mineOrderId)
  assert.equal(shipment.tracking_no, 'ZT202612140001')
})

test('订单含他人商品时农户发货被拒且不写物流记录', async () => {
  const response = await request(app)
    .post(`/api/supplier/orders/${mixedOrderId}/ship`)
    .set('Authorization', `Bearer ${farmerToken}`)
    .send({ companyCode: 'zt', companyName: '中通快递', trackingNo: 'ZT202612140002' })
    .expect(403)
  assert.equal(response.body.code, 1005)
  assert.equal(db.prepare('SELECT status FROM order_info WHERE id = ?').get(mixedOrderId).status, 1)
  assert.equal(db.prepare('SELECT COUNT(*) AS count FROM shipment WHERE order_id = ?')
    .get(mixedOrderId).count, 0)
})

test('运单号与其他订单重复时返回 409 并给出可读提示', async () => {
  const duplicateOrderId = insertOrder('20261214130000000004', 1)
  insertItem(duplicateOrderId, 1, 1, '深山干香菇 250g')
  const response = await request(app)
    .post(`/api/supplier/orders/${duplicateOrderId}/ship`)
    .set('Authorization', `Bearer ${farmerToken}`)
    .send({ companyCode: 'zt', companyName: '中通快递', trackingNo: 'ZT202612140001' })
    .expect(409)
  assert.equal(response.body.code, 4002)
  assert.match(response.body.message, /运单号/)
  assert.equal(db.prepare('SELECT status FROM order_info WHERE id = ?').get(duplicateOrderId).status, 1)
  assert.equal(db.prepare('SELECT COUNT(*) AS count FROM shipment WHERE order_id = ?')
    .get(duplicateOrderId).count, 0)
})

test('农户发货同样受状态约束，非已付款订单返回 409/4002', async () => {
  const unpaidId = insertOrder('20261214130000000003', 0)
  insertItem(unpaidId, 1, 1, '深山干香菇 250g')
  const response = await request(app)
    .post(`/api/supplier/orders/${unpaidId}/ship`)
    .set('Authorization', `Bearer ${farmerToken}`)
    .send({ companyCode: 'zt', companyName: '中通快递', trackingNo: 'ZT202612140003' })
    .expect(409)
  assert.equal(response.body.code, 4002)
})
