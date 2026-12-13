-- 农户与供应商表：字段依据《需求与设计说明书》第 4.3 章
CREATE TABLE IF NOT EXISTS supplier (
  id            INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id       INTEGER NOT NULL,
  name          TEXT    NOT NULL,
  contact_name  TEXT    NOT NULL,
  contact_phone TEXT    NOT NULL,
  province      TEXT    NOT NULL,
  city          TEXT    NOT NULL,
  district      TEXT,
  address       TEXT,
  license_url   TEXT,
  status        INTEGER NOT NULL DEFAULT 0 CHECK (status IN (0, 1, 2)),
  audit_remark  TEXT,
  create_time   TEXT    NOT NULL DEFAULT (datetime('now', 'localtime')),
  update_time   TEXT    NOT NULL DEFAULT (datetime('now', 'localtime')),
  FOREIGN KEY (user_id) REFERENCES sys_user(id)
);

CREATE INDEX IF NOT EXISTS idx_supplier_status_create_time ON supplier (status, create_time);
CREATE INDEX IF NOT EXISTS idx_supplier_user_id ON supplier (user_id);