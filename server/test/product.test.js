'use strict'
// 分类与商品接口测试：使用内存 SQLite，不影响本地数据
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
let categoryId = 0
let childCategoryId = 0

test.before(async () => {
  await seed()
  const category = db.prepare('INSERT INTO category (name, sort) VALUES (?, ?)').run('生鲜果蔬', 1)
  categoryId = Number(category.lastInsertRowid)
  const child = db.prepare('INSERT INTO category (parent_id, name, sort) VALUES (?, ?, ?)').run(categoryId, '水果', 1)
  childCategoryId = Number(child.lastInsertRowid)
  db.prepare('INSERT INTO category (name, status) VALUES (?, ?)').run('停用分类', 0)

  const insert = db.prepare(`INSERT INTO product
    (supplier_id, category_id, name, price, stock, status, audit_status, origin)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?)`)
  insert.run(1, childCategoryId, '红苹果', 12.5, 20, 1, 1, '山东烟台')
  insert.run(1, childCategoryId, '青苹果', 10, 15, 1, 1, '陕西洛川')
  insert.run(1, childCategoryId, '甜玉米', 6, 30, 1, 1, '吉林')
  insert.run(1, childCategoryId, '已下架商品', 8, 10, 0, 1, '河北')
  insert.run(1, childCategoryId, '待审核商品', 9, 10, 1, 0, '河南')
  const product = db.prepare('SELECT id FROM product WHERE name = ?').get('红苹果')
  db.prepare('INSERT INTO product_image (product_id, image_url, sort) VALUES (?, ?, ?)')
    .run(product.id, '/images/apple-detail.jpg', 0)

  const admin = await request(app).post('/api/auth/login').send({ username: 'admin', password: '123456' })
  const user = await request(app).post('/api/auth/login').send({ username: 'farmer', password: '123456' })
  adminToken = admin.body.data.token
  userToken = user.body.data.token
})

test('分类接口返回启用分类树且包含子分类', async () => {
  const res = await request(app).get('/api/categories').expect(200)
  const root = res.body.data.find((item) => item.id === categoryId)
  assert.ok(root)
  assert.equal(root.children[0].id, childCategoryId)
  assert.ok(!JSON.stringify(res.body).includes('停用分类'))
})

test('商品列表分页正确且关键词筛选生效', async () => {
  const page = await request(app).get('/api/products?keyword=%E8%8B%B9%E6%9E%9C&page=1&size=1').expect(200)
  assert.equal(page.body.data.total, 2)
  assert.equal(page.body.data.page, 1)
  assert.equal(page.body.data.size, 1)
  assert.equal(page.body.data.list.length, 1)
  assert.match(page.body.data.list[0].name, /苹果/)

  const filtered = await request(app).get('/api/products?keyword=%E7%94%9C%E7%8E%89%E7%B1%B3').expect(200)
  assert.equal(filtered.body.data.total, 1)
  assert.equal(filtered.body.data.list[0].name, '甜玉米')
})

test('下架、待审核和软删除商品不会出现在公开列表', async () => {
  const deleted = db.prepare('INSERT INTO product (supplier_id, category_id, name, price, stock, status, audit_status, deleted) VALUES (?, ?, ?, ?, ?, ?, ?, ?)')
  deleted.run(1, childCategoryId, '已删除商品', 5, 1, 1, 1, 1)
  const res = await request(app).get('/api/products').expect(200)
  const names = res.body.data.list.map((item) => item.name)
  assert.ok(!names.includes('已下架商品'))
  assert.ok(!names.includes('待审核商品'))
  assert.ok(!names.includes('已删除商品'))
})

test('商品详情返回产地和图集，未上架商品返回 404', async () => {
  const product = db.prepare('SELECT id FROM product WHERE name = ?').get('红苹果')
  const detail = await request(app).get(`/api/products/${product.id}`).expect(200)
  assert.equal(detail.body.data.origin, '山东烟台')
  assert.equal(detail.body.data.images[0].image_url, '/images/apple-detail.jpg')

  const hidden = db.prepare('SELECT id FROM product WHERE name = ?').get('已下架商品')
  await request(app).get(`/api/products/${hidden.id}`).expect(404)
})

test('商品详情返回供货农户名称与资质状态', async () => {
  // 商品夹具里的 supplier_id = 1，测试环境 seed 不建农户，这里补一条对应主体
  db.prepare(`INSERT INTO supplier (id, user_id, name, contact_name, contact_phone, province, city, status)
    VALUES (1, 2, '云岭生态农场', '李建国', '13700001111', '云南', '曲靖市', 0)`).run()

  const product = db.prepare('SELECT id FROM product WHERE name = ?').get('红苹果')
  const detail = await request(app).get(`/api/products/${product.id}`).expect(200)
  assert.equal(detail.body.data.supplier_name, '云岭生态农场')
  assert.equal(detail.body.data.supplier_status, 0)

  // 农户被驳回时不再对外暴露名称，商品信息仍可读
  db.prepare('UPDATE supplier SET status = 2 WHERE id = 1').run()
  const rejected = await request(app).get(`/api/products/${product.id}`).expect(200)
  assert.equal(rejected.body.data.supplier_status, 2)
  db.prepare('UPDATE supplier SET status = 0 WHERE id = 1').run()
})

test('未登录和普通用户不能新增商品', async () => {
  await request(app).post('/api/admin/products').send({}).expect(401)
  const forbidden = await request(app)
    .post('/api/admin/products')
    .set('Authorization', `Bearer ${userToken}`)
    .send({})
    .expect(403)
  assert.equal(forbidden.body.code, 1005)
})

test('管理员新增商品返回 201，初始待审核且销量不可提交', async () => {
  const res = await request(app)
    .post('/api/admin/products')
    .set('Authorization', `Bearer ${adminToken}`)
    .send({
      supplier_id: 1,
      category_id: childCategoryId,
      name: '新鲜草莓',
      price: 18.8,
      stock: 12,
      origin: '辽宁丹东',
      images: ['/images/strawberry.jpg']
    })
    .expect(201)

  assert.equal(res.body.data.audit_status, 0)
  const created = db.prepare('SELECT status, audit_status, sales FROM product WHERE id = ?').get(res.body.data.id)
  assert.deepEqual({ ...created }, { status: 0, audit_status: 0, sales: 0 })

  const invalid = await request(app)
    .post('/api/admin/products')
    .set('Authorization', `Bearer ${adminToken}`)
    .send({ supplier_id: 1, category_id: childCategoryId, name: '不合规商品', price: 10, stock: 0, sales: 99 })
    .expect(400)
  assert.equal(invalid.body.code, 400)
})

test('商品列表分页 size 最大为 50', async () => {
  const res = await request(app).get('/api/products?size=999').expect(200)
  assert.equal(res.body.data.size, 50)
})

test('管理端商品列表能看到待审核与已下架商品，并按状态筛选', async () => {
  const all = await request(app)
    .get('/api/admin/products?size=50')
    .set('Authorization', `Bearer ${adminToken}`)
    .expect(200)
  const names = all.body.data.list.map((item) => item.name)
  assert.ok(names.includes('待审核商品'))
  assert.ok(names.includes('已下架商品'))
  assert.ok(!names.includes('已删除商品'), '软删除商品不应出现在管理端列表')

  const pending = await request(app)
    .get('/api/admin/products?auditStatus=0&size=50')
    .set('Authorization', `Bearer ${adminToken}`)
    .expect(200)
  assert.ok(pending.body.data.list.every((item) => item.audit_status === 0))

  const off = await request(app)
    .get('/api/admin/products?status=0&size=50')
    .set('Authorization', `Bearer ${adminToken}`)
    .expect(200)
  assert.ok(off.body.data.list.every((item) => item.status === 0))

  const keyword = await request(app)
    .get('/api/admin/products?keyword=%E7%94%9C%E7%8E%89%E7%B1%B3')
    .set('Authorization', `Bearer ${adminToken}`)
    .expect(200)
  assert.equal(keyword.body.data.total, 1)
})

test('管理端商品列表与详情需要管理员权限，草稿商品详情可读', async () => {
  await request(app).get('/api/admin/products').expect(401)
  const forbidden = await request(app)
    .get('/api/admin/products')
    .set('Authorization', `Bearer ${userToken}`)
    .expect(403)
  assert.equal(forbidden.body.code, 1005)

  const hidden = db.prepare('SELECT id FROM product WHERE name = ?').get('已下架商品')
  const detail = await request(app)
    .get(`/api/admin/products/${hidden.id}`)
    .set('Authorization', `Bearer ${adminToken}`)
    .expect(200)
  assert.equal(detail.body.data.status, 0)
  assert.ok(Array.isArray(detail.body.data.images))

  await request(app)
    .get('/api/admin/products/999999')
    .set('Authorization', `Bearer ${adminToken}`)
    .expect(404)
})

test('审核通过后已上架商品对用户可见，驳回后重新隐藏', async () => {
  const pending = db.prepare('SELECT id FROM product WHERE name = ?').get('待审核商品')

  const approved = await request(app)
    .patch(`/api/admin/products/${pending.id}/audit`)
    .set('Authorization', `Bearer ${adminToken}`)
    .send({ auditStatus: 1 })
    .expect(200)
  assert.equal(approved.body.data.audit_status, 1)

  const visible = await request(app).get('/api/products?size=50').expect(200)
  assert.ok(visible.body.data.list.some((item) => item.name === '待审核商品'))
  await request(app).get(`/api/products/${pending.id}`).expect(200)

  const rejected = await request(app)
    .patch(`/api/admin/products/${pending.id}/audit`)
    .set('Authorization', `Bearer ${adminToken}`)
    .send({ auditStatus: 2 })
    .expect(200)
  assert.equal(rejected.body.data.audit_status, 2)

  const hidden = await request(app).get('/api/products?size=50').expect(200)
  assert.ok(!hidden.body.data.list.some((item) => item.name === '待审核商品'))
  await request(app).get(`/api/products/${pending.id}`).expect(404)
})

test('审核接口校验入参、权限与商品存在性', async () => {
  const pending = db.prepare('SELECT id FROM product WHERE name = ?').get('待审核商品')

  await request(app)
    .patch(`/api/admin/products/${pending.id}/audit`)
    .send({ auditStatus: 1 })
    .expect(401)

  const forbidden = await request(app)
    .patch(`/api/admin/products/${pending.id}/audit`)
    .set('Authorization', `Bearer ${userToken}`)
    .send({ auditStatus: 1 })
    .expect(403)
  assert.equal(forbidden.body.code, 1005)

  const invalid = await request(app)
    .patch(`/api/admin/products/${pending.id}/audit`)
    .set('Authorization', `Bearer ${adminToken}`)
    .send({ auditStatus: 0 })
    .expect(400)
  assert.equal(invalid.body.code, 400)

  await request(app)
    .patch('/api/admin/products/999999/audit')
    .set('Authorization', `Bearer ${adminToken}`)
    .send({ auditStatus: 1 })
    .expect(404)
})

test('商品审核入参与农户审核对齐：status 生效，auditStatus 兼容且 status 优先', async () => {
  const target = db.prepare('SELECT id FROM product WHERE name = ?').get('待审核商品')

  const byStatus = await request(app)
    .patch(`/api/admin/products/${target.id}/audit`)
    .set('Authorization', `Bearer ${adminToken}`)
    .send({ status: 1 })
    .expect(200)
  assert.equal(byStatus.body.data.audit_status, 1)

  const byLegacy = await request(app)
    .patch(`/api/admin/products/${target.id}/audit`)
    .set('Authorization', `Bearer ${adminToken}`)
    .send({ auditStatus: 2 })
    .expect(200)
  assert.equal(byLegacy.body.data.audit_status, 2)

  const both = await request(app)
    .patch(`/api/admin/products/${target.id}/audit`)
    .set('Authorization', `Bearer ${adminToken}`)
    .send({ status: 1, auditStatus: 2 })
    .expect(200)
  assert.equal(both.body.data.audit_status, 1, '同时传时以 status 为准')

  db.prepare('UPDATE product SET audit_status = 0 WHERE id = ?').run(target.id)
})

test('编辑商品不会把已通过的审核状态打回待审', async () => {
  const product = db.prepare('SELECT id FROM product WHERE name = ?').get('红苹果')
  const detail = await request(app)
    .get(`/api/admin/products/${product.id}`)
    .set('Authorization', `Bearer ${adminToken}`)
    .expect(200)
  const source = detail.body.data
  const updated = await request(app)
    .put(`/api/admin/products/${product.id}`)
    .set('Authorization', `Bearer ${adminToken}`)
    .send({
      supplier_id: source.supplier_id,
      category_id: source.category_id,
      name: source.name,
      price: source.price,
      stock: source.stock,
      origin: source.origin,
      images: source.images.map((image) => image.image_url)
    })
    .expect(200)
  assert.equal(updated.body.data.audit_status, 1)
  assert.equal(db.prepare('SELECT audit_status FROM product WHERE id = ?').get(product.id).audit_status, 1)
  await request(app).get(`/api/products/${product.id}`).expect(200)
})