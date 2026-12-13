'use strict'
// SQLite 数据层：使用 Node 22 内置 node:sqlite，免安装数据库服务
const path = require('node:path')
const fs = require('node:fs')
const { DatabaseSync } = require('node:sqlite')
const config = require('./config')

const file =
  config.dbFile === ':memory:'
    ? ':memory:'
    : path.isAbsolute(config.dbFile)
      ? config.dbFile
      : path.join(__dirname, config.dbFile)

if (file !== ':memory:') fs.mkdirSync(path.dirname(file), { recursive: true })

const db = new DatabaseSync(file)

// WAL 提升读写并发；外键约束默认关闭，必须显式打开
db.exec('PRAGMA journal_mode = WAL')
db.exec('PRAGMA foreign_keys = ON')

// 按文件名顺序执行 schema 下的建表脚本，全部为幂等语句，重复启动不会报错
const schemaDir = path.join(__dirname, 'schema')
const sqlFiles = fs
  .readdirSync(schemaDir)
  .filter((name) => name.endsWith('.sql'))
  .sort()

for (const name of sqlFiles) {
  db.exec(fs.readFileSync(path.join(schemaDir, name), 'utf8'))
}

module.exports = db