-- 模拟支付流水：字段依据《需求与设计说明书》第 4.3 章
CREATE TABLE IF NOT EXISTS payment (
  id              INTEGER PRIMARY KEY AUTOINCREMENT,
  order_id        INTEGER NOT NULL,
  pay_no          TEXT    NOT NULL UNIQUE,
  channel         TEXT    NOT NULL,
  amount          REAL    NOT NULL CHECK (amount >= 0),
  status          INTEGER NOT NULL CHECK (status IN (0, 1, 2, 3)),
  third_party_no  TEXT,
  paid_at         TEXT,
  create_time     TEXT    NOT NULL DEFAULT (datetime('now', 'localtime')),
  FOREIGN KEY (order_id) REFERENCES order_info(id)
);

-- 订单与支付流水是一对一（4.2 关系说明），唯一索引同时承担支付幂等
CREATE UNIQUE INDEX IF NOT EXISTS uk_payment_order_id ON payment (order_id);
-- 与附录 A 建表 SQL 保持一致：按订单与状态查询
CREATE INDEX IF NOT EXISTS idx_payment_order_status ON payment (order_id, status);