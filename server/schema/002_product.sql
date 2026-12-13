-- 分类与商品表：字段依据《需求与设计说明书》第 4.3 章
CREATE TABLE IF NOT EXISTS category (
  id        INTEGER PRIMARY KEY AUTOINCREMENT,
  parent_id INTEGER,
  name      TEXT    NOT NULL,
  sort      INTEGER NOT NULL DEFAULT 0,
  status    INTEGER NOT NULL DEFAULT 1 CHECK (status IN (0, 1)),
  deleted   INTEGER NOT NULL DEFAULT 0 CHECK (deleted IN (0, 1)),
  create_time TEXT NOT NULL DEFAULT (datetime('now', 'localtime')),
  update_time TEXT NOT NULL DEFAULT (datetime('now', 'localtime')),
  FOREIGN KEY (parent_id) REFERENCES category(id)
);

CREATE TABLE IF NOT EXISTS product (
  id           INTEGER PRIMARY KEY AUTOINCREMENT,
  supplier_id  INTEGER NOT NULL,
  category_id  INTEGER NOT NULL,
  name         TEXT    NOT NULL,
  subtitle     TEXT,
  main_image   TEXT,
  detail       TEXT,
  origin       TEXT,
  price        REAL    NOT NULL CHECK (price > 0),
  stock        INTEGER NOT NULL DEFAULT 0 CHECK (stock >= 0),
  sales        INTEGER NOT NULL DEFAULT 0 CHECK (sales >= 0),
  status       INTEGER NOT NULL DEFAULT 0 CHECK (status IN (0, 1)),
  audit_status INTEGER NOT NULL DEFAULT 0 CHECK (audit_status IN (0, 1, 2)),
  deleted      INTEGER NOT NULL DEFAULT 0 CHECK (deleted IN (0, 1)),
  create_time  TEXT    NOT NULL DEFAULT (datetime('now', 'localtime')),
  update_time  TEXT    NOT NULL DEFAULT (datetime('now', 'localtime')),
  FOREIGN KEY (category_id) REFERENCES category(id)
);

CREATE TABLE IF NOT EXISTS product_image (
  id         INTEGER PRIMARY KEY AUTOINCREMENT,
  product_id INTEGER NOT NULL,
  image_url  TEXT    NOT NULL,
  sort       INTEGER NOT NULL DEFAULT 0,
  FOREIGN KEY (product_id) REFERENCES product(id) ON DELETE CASCADE
);

CREATE INDEX IF NOT EXISTS idx_category_parent_status ON category (parent_id, status, deleted);
CREATE INDEX IF NOT EXISTS idx_product_category_status ON product (category_id, status);
CREATE INDEX IF NOT EXISTS idx_product_supplier_status ON product (supplier_id, status);
CREATE INDEX IF NOT EXISTS idx_product_publication ON product (status, audit_status, deleted);
CREATE INDEX IF NOT EXISTS idx_product_image_product_sort ON product_image (product_id, sort);