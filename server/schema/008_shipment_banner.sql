-- 发货与轮播配置：字段依据《需求与设计说明书》第 4.3 章
CREATE TABLE IF NOT EXISTS shipment (
  id           INTEGER PRIMARY KEY AUTOINCREMENT,
  order_id     INTEGER NOT NULL,
  company_code TEXT    NOT NULL,
  company_name TEXT    NOT NULL,
  tracking_no  TEXT    NOT NULL UNIQUE,
  status       INTEGER NOT NULL DEFAULT 0 CHECK (status IN (0, 1, 2)),
  ship_time    TEXT    NOT NULL DEFAULT (datetime('now', 'localtime')),
  receive_time TEXT,
  FOREIGN KEY (order_id) REFERENCES order_info(id)
);

CREATE UNIQUE INDEX IF NOT EXISTS uk_shipment_order_id ON shipment (order_id);
CREATE INDEX IF NOT EXISTS idx_shipment_status_ship_time ON shipment (status, ship_time);

CREATE TABLE IF NOT EXISTS banner (
  id          INTEGER PRIMARY KEY AUTOINCREMENT,
  title       TEXT    NOT NULL,
  image       TEXT    NOT NULL,
  link        TEXT,
  sort        INTEGER NOT NULL DEFAULT 0,
  status      INTEGER NOT NULL DEFAULT 1 CHECK (status IN (0, 1)),
  create_time TEXT    NOT NULL DEFAULT (datetime('now', 'localtime'))
);

CREATE INDEX IF NOT EXISTS idx_banner_status_sort ON banner (status, sort);