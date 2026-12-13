'use strict'
// 数据访问层：只写单表 SQL，全部参数化，不做业务判断
const db = require('../db')

const findByUsername = (username) =>
  db.prepare('SELECT * FROM sys_user WHERE username = ? AND deleted = 0').get(username)

const findByPhone = (phone) =>
  db.prepare('SELECT * FROM sys_user WHERE phone = ? AND deleted = 0').get(phone)

const findById = (id) => db.prepare('SELECT * FROM sys_user WHERE id = ? AND deleted = 0').get(id)

const countAll = () => db.prepare('SELECT COUNT(*) AS c FROM sys_user WHERE deleted = 0').get().c

function create({ username, passwordHash, nickname, role = 'USER', phone = null, email = null }) {
  const result = db
    .prepare(
      'INSERT INTO sys_user (username, password_hash, nickname, role, phone, email) VALUES (?, ?, ?, ?, ?, ?)'
    )
    .run(username, passwordHash, nickname, role, phone, email)
  return Number(result.lastInsertRowid)
}

function updateProfile(id, { nickname, avatar }) {
  db.prepare(
    "UPDATE sys_user SET nickname = ?, avatar = ?, update_time = datetime('now', 'localtime') WHERE id = ? AND deleted = 0"
  ).run(nickname, avatar, id)
  return findById(id)
}

function touchLoginTime(id) {
  db.prepare("UPDATE sys_user SET update_time = datetime('now', 'localtime') WHERE id = ?").run(id)
}

module.exports = { findByUsername, findByPhone, findById, countAll, create, updateProfile, touchLoginTime }