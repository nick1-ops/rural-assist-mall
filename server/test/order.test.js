'use strict'
// 订单接口测试：使用内存 SQLite，不影响本地数据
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
let addressId = 0
let normalProductId = 0
let lowStockProductId = 0

async function login(username) {
  const response = await request(app).post('/api/auth/login').send({ username, password: '123456' })
  return response.body.data.token
}

async function addCartItem(token, productId, quantity) {
  const response = await request(app)
    .post('/api/cart/items')
    .set('Authorization', `Bearer ${token}`)
    .send({ productId, quantity })
  return response.body.data.id
}

function createOrder(token, cartItemIds) {
  return request(app)
    .post('/api/orders')
    .set('Authorization', `Bearer ${token}`)
    .send({ addressId, cartItemIds, remark: '请尽快发货' })
}

test.before(async () => {
  await seed()
  userToken = await login('farmer')
  otherUserToken = await login('admin')

  addressId = Number(db.prepare(`INSERT INTO user_address
    (user_id, receiver, phone, province, city, district, detail, is_default)
    VALUES (?, ?, ?, ?, ?, ?, ?, 1)`)
    .run(2, '张三', '13812345678', '浙江省', '杭州市', '西湖区', '文三路 100 号 1 幢 101 室').lastInsertRowid)
  const supplierId = Number(db.prepare(`INSERT INTO supplier
    (user_id, name, contact_name, contact_phone, province, city, status)
    VALUES (?, ?, ?, ?, ?, ?, 1)`)
    .run(2, '订单测试农场', '李四', '13912345678', '浙江省', '杭州市').lastInsertRowid)
  const categoryId = Number(db.prepare('INSERT INTO category (name) VALUES (?)').run('订单测试分类').lastInsertRowid)
  const insertProduct = db.prepare(`INSERT INTO product
    (supplier_id, category_id, name, main_image, origin, price, stock, sales, status, audit_status)
    VALUES (?, ?, ?, ?, ?, ?, ?, 0, 1, 1)`)
  normalProductId = Number(insertProduct.run(supplierId, categoryId, '订单测试商品', '/order-product.jpg', '浙江杭州', 12.5, 20).lastInsertRowid)
  lowStockProductId = Number(insertProduct.run(supplierId, categoryId, '低库存商品', '/low-stock.jpg', '浙江杭州', 5, 2).lastInsertRowid)
})

test('正常下单扣减库存、增加销量并保存地址商品快照', async () => {
  const cartItemId = await addCartItem(userToken, normalProductId, 3)
  const response = await createOrder(userToken, [cartItemId]).expect(201)
  const order = response.body.data
  assert.ok(order.orderId)
  assert.match(order.orderNo, /^\d{20}$/)
  assert.equal(order.payAmount, 37.5)

  const product = db.prepare('SELECT stock, sales FROM product WHERE id = ?').get(normalProductId)
  assert.equal(product.stock, 17)
  assert.equal(product.sales, 3)
  assert.equal(db.prepare('SELECT COUNT(*) AS count FROM shopping_cart WHERE id = ? AND user_id = ?')
    .get(cartItemId, 2).count, 0)

  const detail = await request(app)
    .get(`/api/orders/${order.orderId}`)
    .set('Authorization', `Bearer ${userToken}`)
    .expect(200)
  assert.equal(detail.body.data.items[0].product_name, '订单测试商品')
  assert.equal(detail.body.data.address_snapshot.phone, '138****5678')
  assert.equal(detail.body.data.address_snapshot.detail, '文三路 100 号 1 幢 101 室')
  assert.ok(!JSON.stringify(detail.body).includes('13812345678'))
})

test('库存不足时整笔下单回滚且没有创建订单', async () => {
  const normalCartItemId = await addCartItem(userToken, normalProductId, 1)
  const lowStockCartItemId = await addCartItem(userToken, lowStockProductId, 2)
  db.prepare('UPDATE product SET stock = ? WHERE id = ?').run(1, lowStockProductId)
  const countBefore = db.prepare('SELECT COUNT(*) AS count FROM order_info').get().count
  const normalBefore = db.prepare('SELECT stock, sales FROM product WHERE id = ?').get(normalProductId)
  const response = await createOrder(userToken, [normalCartItemId, lowStockCartItemId]).expect(409)
  assert.equal(response.body.code, 2007)
  assert.equal(db.prepare('SELECT COUNT(*) AS count FROM order_info').get().count, countBefore)

  const normalAfter = db.prepare('SELECT stock, sales FROM product WHERE id = ?').get(normalProductId)
  assert.deepEqual({ ...normalAfter }, { ...normalBefore })
  const product = db.prepare('SELECT stock, sales FROM product WHERE id = ?').get(lowStockProductId)
  assert.equal(product.stock, 1)
  assert.equal(product.sales, 0)
  assert.equal(db.prepare('SELECT COUNT(*) AS count FROM shopping_cart WHERE user_id = ? AND id IN (?, ?)')
    .get(2, normalCartItemId, lowStockCartItemId).count, 2)
})

test('重复取消订单返回 409/4002，并回补库存一次', async () => {
  const salesBefore = db.prepare('SELECT sales FROM product WHERE id = ?').get(normalProductId).sales
  const cartItemId = await addCartItem(userToken, normalProductId, 2)
  const created = await createOrder(userToken, [cartItemId]).expect(201)
  const orderId = created.body.data.orderId
  const beforeCancel = db.prepare('SELECT stock FROM product WHERE id = ?').get(normalProductId).stock
  const orderQuantity = db.prepare('SELECT quantity FROM order_item WHERE order_id = ?').get(orderId).quantity

  await request(app)
    .post(`/api/orders/${orderId}/cancel`)
    .set('Authorization', `Bearer ${userToken}`)
    .expect(200)
  const cancelledStock = db.prepare('SELECT stock FROM product WHERE id = ?').get(normalProductId).stock
  assert.equal(cancelledStock, beforeCancel + orderQuantity)
  assert.equal(db.prepare('SELECT sales FROM product WHERE id = ?').get(normalProductId).sales, salesBefore)

  const repeated = await request(app)
    .post(`/api/orders/${orderId}/cancel`)
    .set('Authorization', `Bearer ${userToken}`)
    .expect(409)
  assert.equal(repeated.body.code, 4002)
  assert.equal(db.prepare('SELECT stock FROM product WHERE id = ?').get(normalProductId).stock, cancelledStock)
})

test('非本人查询订单返回 404', async () => {
  const cartItemId = await addCartItem(userToken, normalProductId, 1)
  const created = await createOrder(userToken, [cartItemId]).expect(201)
  await request(app)
    .get(`/api/orders/${created.body.data.orderId}`)
    .set('Authorization', `Bearer ${otherUserToken}`)
    .expect(404)
})

test('订单列表支持分页与状态筛选，收货只允许已发货订单', async () => {
  const list = await request(app)
    .get('/api/orders?status=4&page=1&size=1')
    .set('Authorization', `Bearer ${userToken}`)
    .expect(200)
  assert.equal(list.body.data.total, 1)
  assert.equal(list.body.data.list[0].status, 4)
  assert.ok(!JSON.stringify(list.body).includes('13812345678'))

  const created = await createOrder(userToken, [await addCartItem(userToken, normalProductId, 1)]).expect(201)
  const invalidReceive = await request(app)
    .post(`/api/orders/${created.body.data.orderId}/receive`)
    .set('Authorization', `Bearer ${userToken}`)
    .expect(409)
  assert.equal(invalidReceive.body.code, 4002)

  db.prepare('UPDATE order_info SET status = 2 WHERE id = ?').run(created.body.data.orderId)
  const received = await request(app)
    .post(`/api/orders/${created.body.data.orderId}/receive`)
    .set('Authorization', `Bearer ${userToken}`)
    .expect(200)
  assert.equal(received.body.data.status, 3)
  assert.ok(db.prepare('SELECT receive_time FROM order_info WHERE id = ?').get(created.body.data.orderId).receive_time)
})