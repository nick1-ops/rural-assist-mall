-- 购物车表：字段依据《需求与设计说明书》第 4.3 章
CREATE TABLE IF NOT EXISTS shopping_cart (
  id          INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id     INTEGER NOT NULL,
  product_id  INTEGER NOT NULL,
  quantity    INTEGER NOT NULL CHECK (quantity > 0),
  selected    INTEGER NOT NULL DEFAULT 1 CHECK (selected IN (0, 1)),
  create_time TEXT    NOT NULL DEFAULT (datetime('now', 'localtime')),
  update_time TEXT    NOT NULL DEFAULT (datetime('now', 'localtime')),
  FOREIGN KEY (user_id) REFERENCES sys_user(id),
  FOREIGN KEY (product_id) REFERENCES product(id)
);

CREATE UNIQUE INDEX IF NOT EXISTS uk_shopping_cart_user_product ON shopping_cart (user_id, product_id);
CREATE INDEX IF NOT EXISTS idx_shopping_cart_user_selected ON shopping_cart (user_id, selected);