'use strict'
// 初始化演示账号：admin（管理员）/ farmer（农户账号）
// 密码统一为 123456，仅供本地演示；交付说明中已注明上线前必须修改
const bcrypt = require('bcryptjs')
const config = require('../config')
const userModel = require('../models/userModel')

const DEMO_USERS = [
  { username: 'admin', nickname: '平台管理员', role: 'ADMIN', phone: '13800000001' },
  { username: 'farmer', nickname: '示范农户', role: 'USER', phone: '13800000002' }
]

async function seed() {
  const exists = userModel.countAll()
  if (exists > 0) {
    console.log(`已存在 ${exists} 个账号，跳过初始化`)
    return
  }

  for (const item of DEMO_USERS) {
    const passwordHash = await bcrypt.hash('123456', config.bcryptRounds)
    userModel.create({
      username: item.username,
      passwordHash,
      nickname: item.nickname,
      role: item.role,
      phone: item.phone
    })
    console.log(`已创建账号: ${item.username} / 123456（${item.role}）`)
  }

  console.log('演示账号初始化完成')
}

if (require.main === module) {
  seed()
    .then(() => process.exit(0))
    .catch((err) => {
      console.error('初始化失败:', err)
      process.exit(1)
    })
}

module.exports = { seed, DEMO_USERS }