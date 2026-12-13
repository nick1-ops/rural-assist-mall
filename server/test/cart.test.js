'use strict'
// 购物车接口测试：使用内存 SQLite，不影响本地数据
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
let productId = 0
let otherProductId = 0
let ownCartItemId = 0
let otherCartItemId = 0

async function login(username) {
  const response = await request(app).post('/api/auth/login').send({ username, password: '123456' })
  return response.body.data.token
}

function addItem(token, id, quantity) {
  return request(app)
    .post('/api/cart/items')
    .set('Authorization', `Bearer ${token}`)
    .send({ productId: id, quantity })
}

test.before(async () => {
  await seed()
  const category = db.prepare('INSERT INTO category (name) VALUES (?)').run('购物车测试分类')
  const categoryId = Number(category.lastInsertRowid)
  const insert = db.prepare(`INSERT INTO product
    (supplier_id, category_id, name, main_image, price, stock, status, audit_status, deleted)
    VALUES (?, ?, ?, ?, ?, ?, 1, 1, 0)`)
  productId = Number(insert.run(1, categoryId, '购物车商品', '/cart-item.jpg', 12.5, 10).lastInsertRowid)
  otherProductId = Number(insert.run(1, categoryId, '另一件商品', '/other-item.jpg', 20, 6).lastInsertRowid)
  userToken = await login('farmer')
  otherUserToken = await login('admin')

  const otherItem = await addItem(otherUserToken, otherProductId, 2).expect(201)
  otherCartItemId = otherItem.body.data.id
})

test('重复加购同一商品会累加数量', async () => {
  const first = await addItem(userToken, productId, 2).expect(201)
  ownCartItemId = first.body.data.id
  const second = await addItem(userToken, productId, 3).expect(201)
  assert.equal(second.body.data.id, ownCartItemId)
  assert.equal(second.body.data.quantity, 5)
})

test('累加超过库存返回 409/2007 且不改变现有数量', async () => {
  const res = await addItem(userToken, productId, 6).expect(409)
  assert.equal(res.body.code, 2007)
  const item = db.prepare('SELECT quantity FROM shopping_cart WHERE id = ? AND user_id = ?')
    .get(ownCartItemId, 2)
  assert.equal(item.quantity, 5)
})

test('改动其他用户购物车项返回 404', async () => {
  const res = await request(app)
    .patch(`/api/cart/items/${otherCartItemId}`)
    .set('Authorization', `Bearer ${userToken}`)
    .send({ quantity: 1 })
    .expect(404)
  assert.equal(res.body.data, null)
  const unchanged = db.prepare('SELECT quantity FROM shopping_cart WHERE id = ? AND user_id = ?')
    .get(otherCartItemId, 1)
  assert.equal(unchanged.quantity, 2)
})

test('PATCH 校验数量范围与库存', async () => {
  await request(app)
    .patch(`/api/cart/items/${ownCartItemId}`)
    .set('Authorization', `Bearer ${userToken}`)
    .send({})
    .expect(400)
  await request(app)
    .patch(`/api/cart/items/${ownCartItemId}`)
    .set('Authorization', `Bearer ${userToken}`)
    .send({ quantity: 100 })
    .expect(400)
  const overStock = await request(app)
    .patch(`/api/cart/items/${ownCartItemId}`)
    .set('Authorization', `Bearer ${userToken}`)
    .send({ quantity: 11 })
    .expect(409)
  assert.equal(overStock.body.code, 2007)
})

test('POST /items/:id/update 与 PATCH 行为一致（小程序无 PATCH 支持）', async () => {
  const changed = await request(app)
    .post(`/api/cart/items/${ownCartItemId}/update`)
    .set('Authorization', `Bearer ${userToken}`)
    .send({ quantity: 6 })
    .expect(200)
  assert.equal(changed.body.data.quantity, 6)

  const toggled = await request(app)
    .post(`/api/cart/items/${ownCartItemId}/update`)
    .set('Authorization', `Bearer ${userToken}`)
    .send({ selected: 0 })
    .expect(200)
  assert.equal(toggled.body.data.selected, 0)

  // 还原成后面用例期望的数量与勾选状态
  await request(app)
    .post(`/api/cart/items/${ownCartItemId}/update`)
    .set('Authorization', `Bearer ${userToken}`)
    .send({ quantity: 5, selected: 1 })
    .expect(200)

  const denied = await request(app)
    .post(`/api/cart/items/${ownCartItemId}/update`)
    .send({ quantity: 1 })
    .expect(401)
  assert.equal(denied.body.code, 1004)
})

test('购物车显示商品信息与汇总，删除后列表减少', async () => {
  const before = await request(app).get('/api/cart').set('Authorization', `Bearer ${userToken}`).expect(200)
  assert.equal(before.body.data.list.length, 1)
  assert.equal(before.body.data.list[0].productName, '购物车商品')
  assert.equal(before.body.data.list[0].price, 12.5)
  assert.equal(before.body.data.totalAmount, 62.5)
  assert.equal(before.body.data.selectedCount, 5)

  await request(app)
    .delete(`/api/cart/items/${ownCartItemId}`)
    .set('Authorization', `Bearer ${userToken}`)
    .expect(200)
  const after = await request(app).get('/api/cart').set('Authorization', `Bearer ${userToken}`).expect(200)
  assert.equal(after.body.data.list.length, 0)
  assert.equal(after.body.data.totalAmount, 0)
})

test('未登录不能读取或操作购物车', async () => {
  await request(app).get('/api/cart').expect(401)
  await request(app).post('/api/cart/items').send({ productId, quantity: 1 }).expect(401)
})

test('缺少商品 ID 或请求体类型错误返回 400', async () => {
  await request(app)
    .post('/api/cart/items')
    .set('Authorization', `Bearer ${userToken}`)
    .send({ quantity: 1 })
    .expect(400)
  await request(app)
    .post('/api/cart/items')
    .set('Authorization', `Bearer ${userToken}`)
    .send(null)
    .expect(400)
})