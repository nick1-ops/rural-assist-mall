'use strict'
// 轮播图数据访问层：仅返回启用中的 banner
const db = require('../db')

const listActive = () =>
  db.prepare(`SELECT id, title, image, link, sort, status, create_time
    FROM banner WHERE status = 1 ORDER BY sort ASC, id ASC`).all()

module.exports = { listActive }