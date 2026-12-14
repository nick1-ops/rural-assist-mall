'use strict'
// 初始化演示数据：账号（admin / farmer）、分类树、商品
// 密码统一为 123456，仅供本地演示；交付说明中已注明上线前必须修改
const bcrypt = require('bcryptjs')
const config = require('../config')
const db = require('../db')
const userModel = require('../models/userModel')

const DEMO_USERS = [
  { username: 'admin', nickname: '平台管理员', role: 'ADMIN', phone: '13800000001' },
  { username: 'farmer', nickname: '示范农户', role: 'USER', phone: '13800000002' }
]

// 二级分类树：parent 为空表示一级分类
const DEMO_CATEGORIES = [
  { name: '粮油米面', parent: null, sort: 1 },
  { name: '时令果蔬', parent: null, sort: 2 },
  { name: '干货山货', parent: null, sort: 3 },
  { name: '优质大米', parent: '粮油米面', sort: 1 },
  { name: '食用油', parent: '粮油米面', sort: 2 },
  { name: '当季水果', parent: '时令果蔬', sort: 1 },
  { name: '新鲜蔬菜', parent: '时令果蔬', sort: 2 },
  { name: '菌菇干货', parent: '干货山货', sort: 1 },
  { name: '土蜂蜜', parent: '干货山货', sort: 2 }
]

// catalogue 覆盖“上架”“下架”“待审”“软删除”四种状态，便于验收过滤逻辑
const DEMO_PRODUCTS = [
  {
    name: '五常稻花香大米 5kg',
    subtitle: '当季新米，颗粒饱满，蒸饭油亮',
    category: '优质大米',
    price: 59.9,
    stock: 200,
    sales: 36,
    origin: '黑龙江五常',
    status: 1,
    audit: 1,
    image: 'rice'
  },
  {
    name: '农家压榨菜籽油 5L',
    subtitle: '物理压榨，浓香不刺鼻',
    category: '食用油',
    price: 89,
    stock: 120,
    sales: 18,
    origin: '湖北荆州',
    status: 1,
    audit: 1,
    image: 'oil'
  },
  {
    name: '赣南脐橙 5斤装',
    subtitle: '现摘现发，酸甜多汁',
    category: '当季水果',
    price: 39.9,
    stock: 80,
    sales: 52,
    origin: '江西赣州',
    status: 1,
    audit: 1,
    image: 'orange'
  },
  {
    name: '高山娃娃菜 3斤',
    subtitle: '高山冷凉种植，叶片脆嫩',
    category: '新鲜蔬菜',
    price: 12.8,
    stock: 60,
    sales: 12,
    origin: '云南曲靖',
    status: 1,
    audit: 1,
    image: 'cabbage'
  },
  {
    name: '深山干香菇 250g',
    subtitle: '柴火烘干，泡发率高',
    category: '菌菇干货',
    price: 45,
    stock: 150,
    sales: 40,
    origin: '福建古田',
    status: 1,
    audit: 1,
    image: 'mushroom'
  },
  {
    name: '中华土蜂蜜 500g',
    subtitle: '一年一取，自然成熟蜜',
    category: '土蜂蜜',
    price: 68,
    stock: 30,
    sales: 88,
    origin: '陕西秦岭',
    status: 0,
    audit: 1,
    image: 'honey'
  },
  {
    name: '散养土鸡蛋 30枚',
    subtitle: '林下散养，蛋黄橙红',
    category: '新鲜蔬菜',
    price: 35,
    stock: 40,
    sales: 0,
    origin: '河南信阳',
    status: 0,
    audit: 0,
    image: 'egg'
  },
  {
    name: '手工红薯粉条 2斤',
    subtitle: '零添加，久煮不糊',
    category: '菌菇干货',
    price: 26,
    stock: 25,
    sales: 5,
    origin: '山东临沂',
    status: 1,
    audit: 1,
    deleted: 1,
    image: 'noodle'
  }
]

// 商品图统一走本地素材目录（docs/prompts.md 有生成记录），由 /assets 静态托管
const PHOTO = (seed) => `/assets/products/${seed}.webp`

// 农户资质占位图：AIGC 生成的中性证件轮廓，不含任何真实证件信息
const LICENSE_PLACEHOLDER = '/assets/products/license-placeholder.webp'

// 首页轮播：横版 5:2，点击跳到对应商品或分类
const DEMO_BANNERS = [
  { title: '产地直发 · 当季新米', image: '/assets/banners/banner-rice.webp', link: '/pages/product/detail?id=1', sort: 1 },
  { title: '助农增收 · 一村一品', image: '/assets/banners/banner-village.webp', link: '/pages/category/index', sort: 2 },
  { title: '新客首单 · 产地包邮', image: '/assets/banners/banner-fresh.webp', link: '/pages/product/list', sort: 3 }
]

function seedUsers() {
  const exists = userModel.countAll()
  if (exists > 0) {
    console.log(`账号已存在 ${exists} 个，跳过`)
    return
  }
  for (const item of DEMO_USERS) {
    const passwordHash = bcrypt.hashSync('123456', config.bcryptRounds)
    userModel.create({
      username: item.username,
      passwordHash,
      nickname: item.nickname,
      role: item.role,
      phone: item.phone
    })
    console.log(`已创建账号: ${item.username} / 123456（${item.role}）`)
  }
}

function seedCategories() {
  const total = db.prepare('SELECT COUNT(*) AS c FROM category').get().c
  if (total > 0) {
    console.log(`分类已存在 ${total} 条，跳过`)
    return
  }

  const insert = db.prepare('INSERT INTO category (parent_id, name, sort, status, deleted) VALUES (?, ?, ?, 1, 0)')
  const idByName = new Map()

  // 先插一级，再插二级，保证 parent_id 能取到
  for (const item of DEMO_CATEGORIES.filter((c) => !c.parent)) {
    const info = insert.run(null, item.name, item.sort)
    idByName.set(item.name, Number(info.lastInsertRowid))
  }
  for (const item of DEMO_CATEGORIES.filter((c) => c.parent)) {
    const parentId = idByName.get(item.parent)
    const info = insert.run(parentId, item.name, item.sort)
    idByName.set(item.name, Number(info.lastInsertRowid))
  }
  console.log(`已创建分类 ${idByName.size} 个（3 个一级 + 6 个二级）`)
}

function seedProducts() {
  const total = db.prepare('SELECT COUNT(*) AS c FROM product').get().c
  if (total > 0) {
    console.log(`商品已存在 ${total} 条，跳过`)
    return
  }

  const categoryIdOf = db.prepare('SELECT id FROM category WHERE name = ?')
  const insertProduct = db.prepare(`
    INSERT INTO product
      (supplier_id, category_id, name, subtitle, main_image, detail, origin,
       price, stock, sales, status, audit_status, deleted)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `)
  const insertImage = db.prepare('INSERT INTO product_image (product_id, image_url, sort) VALUES (?, ?, ?)')

  let count = 0
  for (const item of DEMO_PRODUCTS) {
    const category = categoryIdOf.get(item.category)
    if (!category) continue
    const detail = `${item.subtitle}。产地：${item.origin}，农户直发，支持 7 天无理由退换。本商品为课程演示数据。`
    const info = insertProduct.run(
      1,
      category.id,
      item.name,
      item.subtitle,
      PHOTO(item.image),
      detail,
      item.origin,
      item.price,
      item.stock,
      item.sales,
      item.status,
      item.audit,
      item.deleted || 0
    )
    const productId = Number(info.lastInsertRowid)
    // 首个商品额外给 3 张图集，用于验证详情页图集
    if (item.image === 'rice') {
      insertImage.run(productId, PHOTO('rice-2'), 1)
      insertImage.run(productId, PHOTO('rice-3'), 2)
      insertImage.run(productId, PHOTO('rice-4'), 3)
    } else {
      insertImage.run(productId, PHOTO(item.image), 0)
    }
    count += 1
  }
  console.log(`已创建商品 ${count} 条（5 条上架、1 条下架、1 条待审、1 条软删除）`)
}

// 农户入驻申请：覆盖待审、通过、驳回三种审核状态，便于管理端审核验收
const DEMO_SUPPLIERS = [
  {
    name: '云岭生态农场',
    contactName: '李建国',
    contactPhone: '13700001111',
    province: '云南',
    city: '曲靖市',
    district: '会泽县',
    address: '者海镇新村 12 号',
    status: 0,
    remark: ''
  },
  {
    name: '赣南脐橙合作社',
    contactName: '钟小梅',
    contactPhone: '13700002222',
    province: '江西',
    city: '赣州市',
    district: '信丰县',
    address: '安西镇橙园路 8 号',
    status: 0,
    remark: ''
  },
  {
    name: '东北稻香米业',
    contactName: '王海涛',
    contactPhone: '13700003333',
    province: '黑龙江',
    city: '哈尔滨市',
    district: '五常市',
    address: '民乐乡稻香村 3 组',
    status: 1,
    remark: '资质齐全，已实地核验'
  },
  {
    name: '秦岭蜂场',
    contactName: '赵春花',
    contactPhone: '13700004444',
    province: '陕西',
    city: '汉中市',
    district: '留坝县',
    address: '火烧店镇蜂场',
    status: 2,
    remark: '营业执照照片模糊，请重新上传'
  }
]

function seedSuppliers() {
  const total = db.prepare('SELECT COUNT(*) AS c FROM supplier').get().c
  if (total > 0) {
    console.log(`农户已存在 ${total} 条，跳过`)
    return
  }

  const farmer = userModel.findByUsername('farmer')
  const userId = farmer ? farmer.id : 2
  const insert = db.prepare(`
    INSERT INTO supplier
      (user_id, name, contact_name, contact_phone, province, city, district, address,
       license_url, status, audit_remark)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `)

  for (const item of DEMO_SUPPLIERS) {
    insert.run(
      userId,
      item.name,
      item.contactName,
      item.contactPhone,
      item.province,
      item.city,
      item.district,
      item.address,
      LICENSE_PLACEHOLDER,
      item.status,
      item.remark
    )
  }
  console.log(`已创建农户 ${DEMO_SUPPLIERS.length} 条（2 待审、1 通过、1 驳回）`)
}

// 首页轮播：标题作为幂等键，重复执行不会产生重复数据
function seedBanners() {
  const existing = db.prepare("SELECT title FROM banner WHERE title = ?")
  const insert = db.prepare('INSERT INTO banner (title, image, link, sort, status) VALUES (?, ?, ?, ?, 1)')
  let created = 0
  for (const item of DEMO_BANNERS) {
    if (existing.get(item.title)) continue
    insert.run(item.title, item.image, item.link, item.sort)
    created += 1
  }
  if (created) console.log(`已创建轮播图 ${created} 条`)
}

async function seed({ withDemo = process.env.NODE_ENV !== 'test' } = {}) {
  seedUsers()
  // 业务演示数据只在手动 seed 时写入；测试里只建账号，避免污染用例的期望条数
  if (withDemo) {
    seedCategories()
    seedProducts()
    seedSuppliers()
    seedBanners()
  }
  console.log(`演示数据初始化完成${withDemo ? '' : '（测试环境，仅建账号）'}`)
}

if (require.main === module) {
  seed()
    .then(() => process.exit(0))
    .catch((err) => {
      console.error('初始化失败:', err)
      process.exit(1)
    })
}

module.exports = { seed, DEMO_USERS, DEMO_CATEGORIES, DEMO_PRODUCTS, DEMO_SUPPLIERS, DEMO_BANNERS }