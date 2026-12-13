-- 订单与订单明细：表名和字段依据《需求与设计说明书》第 4.3 章
CREATE TABLE IF NOT EXISTS order_info (
  id              INTEGER PRIMARY KEY AUTOINCREMENT,
  order_no        TEXT    NOT NULL UNIQUE,
  user_id         INTEGER NOT NULL,
  address_snapshot TEXT   NOT NULL,
  total_amount    REAL    NOT NULL CHECK (total_amount >= 0),
  pay_amount      REAL    NOT NULL CHECK (pay_amount >= 0),
  freight         REAL    NOT NULL DEFAULT 0 CHECK (freight >= 0),
  status          INTEGER NOT NULL DEFAULT 0 CHECK (status IN (0, 1, 2, 3, 4, 5)),
  pay_type        TEXT,
  pay_time        TEXT,
  ship_time       TEXT,
  receive_time    TEXT,
  cancel_time     TEXT,
  remark          TEXT,
  deleted         INTEGER NOT NULL DEFAULT 0 CHECK (deleted IN (0, 1)),
  create_time     TEXT    NOT NULL DEFAULT (datetime('now', 'localtime')),
  update_time     TEXT    NOT NULL DEFAULT (datetime('now', 'localtime')),
  FOREIGN KEY (user_id) REFERENCES sys_user(id)
);

CREATE TABLE IF NOT EXISTS order_item (
  id            INTEGER PRIMARY KEY AUTOINCREMENT,
  order_id      INTEGER NOT NULL,
  product_id    INTEGER NOT NULL,
  supplier_id   INTEGER NOT NULL,
  product_name  TEXT    NOT NULL,
  product_image TEXT,
  unit_price    REAL    NOT NULL CHECK (unit_price >= 0),
  quantity      INTEGER NOT NULL CHECK (quantity > 0),
  total_amount  REAL    NOT NULL CHECK (total_amount >= 0),
  FOREIGN KEY (order_id) REFERENCES order_info(id),
  FOREIGN KEY (product_id) REFERENCES product(id),
  FOREIGN KEY (supplier_id) REFERENCES supplier(id)
);

CREATE INDEX IF NOT EXISTS idx_order_info_user_status_time ON order_info (user_id, status, create_time);
CREATE INDEX IF NOT EXISTS idx_order_item_order_id ON order_item (order_id);
CREATE INDEX IF NOT EXISTS idx_order_item_product_id ON order_item (product_id);