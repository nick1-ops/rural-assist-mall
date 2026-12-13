-- 收货地址表：字段依据《需求与设计说明书》第 4.3 章
CREATE TABLE IF NOT EXISTS user_address (
  id          INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id     INTEGER NOT NULL,
  receiver    TEXT    NOT NULL,
  phone       TEXT    NOT NULL,
  province    TEXT    NOT NULL,
  city        TEXT    NOT NULL,
  district    TEXT    NOT NULL,
  detail      TEXT    NOT NULL,
  is_default  INTEGER NOT NULL DEFAULT 0 CHECK (is_default IN (0, 1)),
  deleted     INTEGER NOT NULL DEFAULT 0 CHECK (deleted IN (0, 1)),
  create_time TEXT    NOT NULL DEFAULT (datetime('now', 'localtime')),
  FOREIGN KEY (user_id) REFERENCES sys_user(id)
);

CREATE INDEX IF NOT EXISTS idx_user_address_owner_default ON user_address (user_id, is_default, deleted);
CREATE UNIQUE INDEX IF NOT EXISTS uk_user_address_default ON user_address (user_id) WHERE is_default = 1 AND deleted = 0;