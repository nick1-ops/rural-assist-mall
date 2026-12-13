-- 001 初始化：用户表
-- 表名与字段严格对齐《需求与设计说明书》表 4-1（sys_user），
-- 字段类型按 SQLite 映射：VARCHAR→TEXT、TINYINT→INTEGER、DATETIME→TEXT
CREATE TABLE IF NOT EXISTS sys_user (
  id            INTEGER PRIMARY KEY AUTOINCREMENT,
  username      TEXT    NOT NULL,
  password_hash TEXT    NOT NULL,
  phone         TEXT,
  email         TEXT,
  nickname      TEXT,
  avatar        TEXT,
  role          TEXT    NOT NULL DEFAULT 'USER' CHECK (role IN ('USER', 'ADMIN')),
  status        INTEGER NOT NULL DEFAULT 1,
  deleted       INTEGER NOT NULL DEFAULT 0,
  create_time   TEXT    NOT NULL DEFAULT (datetime('now', 'localtime')),
  update_time   TEXT    NOT NULL DEFAULT (datetime('now', 'localtime'))
);

-- 软删除与唯一索引的冲突：唯一索引带上 deleted，注销后同名账号可重新注册
CREATE UNIQUE INDEX IF NOT EXISTS uk_sys_user_username ON sys_user (username, deleted);
CREATE UNIQUE INDEX IF NOT EXISTS uk_sys_user_phone ON sys_user (phone, deleted);
CREATE INDEX IF NOT EXISTS idx_sys_user_role ON sys_user (role);
CREATE INDEX IF NOT EXISTS idx_sys_user_status ON sys_user (status);