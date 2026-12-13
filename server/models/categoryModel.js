'use strict'
// 分类数据访问层：仅操作 category 单表
const db = require('../db')

const listActive = () =>
  db.prepare('SELECT id, parent_id, name, sort, status, deleted FROM category WHERE status = 1 AND deleted = 0 ORDER BY sort ASC, id ASC').all()

module.exports = { listActive }