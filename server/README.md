# final-server 后端骨架

乡村振兴助农商城的后端服务。Express 4 + Node 22 内置 `node:sqlite`，与实验六 `shop-server` 的技术路线一致，本机不需要安装任何数据库服务。

## 为什么不用 MySQL

需求说明书第 4 章的建表语句是 MySQL 语法，但本机没有 MySQL 服务，而实验六、实验十一的课程配套代码用的都是 SQLite（`node:sqlite`，Node 22 内置，无需原生编译）。为保证答辩现场能直接启动、换电脑也能跑，骨架采用 SQLite，表结构与字段名严格对齐说明书：

| MySQL | SQLite | 说明 |
| --- | --- | --- |
| BIGINT AUTO_INCREMENT | INTEGER PRIMARY KEY AUTOINCREMENT | 主键自增 |
| VARCHAR(n) | TEXT | 长度校验放在 service 层 |
| TINYINT | INTEGER | 0/1 标记 |
| DECIMAL(10,2) | REAL | 金额服务端保留两位 |
| DATETIME | TEXT | `datetime('now','localtime')` |
| ENUM | TEXT + CHECK | 枚举用 CHECK 约束兜底 |

后续要切 MySQL，只需替换 `db.js`，参数占位符 `?` 两边通用。

## 分层

```
请求 → routes（路径映射）
     → controllers（取参、调 service、按统一结构返回）
     → services（业务规则、事务、权限判断、脱敏）
     → models（SQL，全部参数化）
```

| 目录 | 职责 | 不允许做的事 |
| --- | --- | --- |
| `routes/` | 路径、方法、中间件绑定 | 写业务逻辑、写 SQL |
| `controllers/` | 取参校验、调 service、组装响应 | 写 SQL、开事务 |
| `services/` | 业务规则、事务、脱敏 | 读写 `req`/`res` |
| `models/` | 单表 SQL | 拼字符串 SQL、做业务判断 |
| `middlewares/` | 鉴权、限流、错误处理 | 写业务 |
| `utils/` | 纯函数（脱敏、JWT、响应、错误码） | 依赖数据库 |

## 当前已实现

| 方法 | 路径 | 说明 | 权限 |
| --- | --- | --- | --- |
| GET | `/api/health` | 健康检查 | 公开 |
| POST | `/api/auth/register` | 注册，用户名与手机号唯一 | 公开 |
| POST | `/api/auth/login` | 登录，返回令牌与用户信息 | 公开 |
| GET | `/api/users/me` | 当前用户资料（手机号脱敏） | 登录 |
| PUT | `/api/users/me` | 修改昵称、头像 | 登录 |
| GET | `/api/users/me/addresses` | 收货地址列表（姓名手机号脱敏，门牌明文） | 登录 |
| POST | `/api/users/me/addresses` | 新增收货地址 | 登录 |
| PUT | `/api/users/me/addresses/:id` | 修改本人地址，回填 `phoneFull` | 登录 |
| DELETE | `/api/users/me/addresses/:id` | 删除本人地址（软删除） | 登录 |
| GET | `/api/categories` | 分类树 | 公开 |
| GET | `/api/products` | 商品列表，支持关键词、分类、排序、分页 | 公开 |
| GET | `/api/products/:id` | 商品详情，含图集 | 公开 |
| POST | `/api/admin/products` | 新增商品，初始待审核 | 管理员 |
| GET | `/api/admin/suppliers` | 农户列表与审核状态 | 管理员 |
| PATCH | `/api/admin/suppliers/:id/audit` | 审核农户资质 | 管理员 |
| GET | `/api/cart` | 购物车列表与金额汇总 | 登录 |
| POST | `/api/cart/items` | 加入购物车，同商品累加 | 登录 |
| PATCH | `/api/cart/items/:id` | 修改数量或勾选状态 | 登录 |
| DELETE | `/api/cart/items/:id` | 删除购物车项（物理删除） | 登录 |
| POST | `/api/orders` | 创建订单，事务内扣库存并写地址快照 | 登录 |
| GET | `/api/orders` | 本人订单列表，按状态筛选 | 登录 |
| GET | `/api/orders/:id` | 订单详情，含明细与物流 | 登录 |
| POST | `/api/orders/:id/pay` | 模拟支付，幂等返回同一流水 | 登录 |
| POST | `/api/orders/:id/cancel` | 取消待支付订单，回补库存与销量 | 登录 |
| POST | `/api/orders/:id/receive` | 确认收货，订单与物流同事务 | 登录 |
| GET | `/api/admin/orders` | 管理端订单列表，支持订单号与收货人搜索 | 管理员 |
| POST | `/api/admin/orders/:id/ship` | 填写物流并发货 | 管理员 |
| GET | `/api/banners` | 首页轮播图（仅启用项） | 公开 |
| POST | `/api/upload` | 上传图片，仅 JPG/PNG/WebP 且不超过 2MB | 管理员 |
| GET | `/api/admin/health` | 管理端探活，验证角色链路 | 管理员 |

未实现的接口（说明书标注为“否”或本期不做）：`/api/suppliers/apply`、`/api/admin/dashboard`、`/api/articles`、`/api/orders/:id/refunds`、`/api/admin/refunds/:id/audit`、`/api/products/:id/reviews`、`/api/messages`。

## 启动

```bash
cd server
npm install
copy .env.example .env     # 首次
npm run seed               # 初始化演示数据：2 账号、9 分类、8 商品、4 农户、3 轮播
npm run dev                # 开发模式，改文件自动重启
```

演示账号：`admin / 123456`（管理员）、`farmer / 123456`（普通用户）。

## 自测

```bash
npm test
```

当前 62 个用例，覆盖健康检查、鉴权与角色、参数校验、限流、脱敏口径、分页上限、订单事务回滚、支付幂等、发货与收货状态机、上传类型与大小校验。Postman 集合 `docs/postman/助农商城-接口自测-v2.postman_collection.json` 共 9 组 47 个请求、65 条断言，`npx newman run` 可复现全绿。

## 接口约定

成功：

```json
{ "code": 200, "message": "success", "data": {} }
```

分页接口的 `data` 固定为 `{ list, total, page, size }`，`page` 从 1 开始，`size` 默认 10、上限 50，超出按 50 处理不报错。

错误码规则（依据说明书 5.1 表 18、5.4 表 20）：

- 框架级错误直接用 HTTP 语义码：400 参数、401 未登录、403 无权限、404 不存在
- 业务冲突用分段业务码，HTTP 状态 409：1001 账号已存在、1002 账号或密码错误、1003 账号停用、1004 令牌失效、1005 角色不足、2001 商品不存在、2002 购物车项不存在、2007 库存不足、4001 订单不存在、4002 状态不允许
- 限流用 5004，HTTP 状态 429
- 未捕获异常统一 500，`code` 为 5000，响应只给"服务器内部错误"

业务码常量集中在 `utils/errors.js` 的 `BIZ` 对象，新增模块按区间补充。

## 安全基线

- 所有 SQL 走 `db.prepare(...)` 参数化，禁止字符串拼接
- 密码 bcrypt（10 轮）存储，登录失败不区分"账号不存在"与"密码错误"
- 手机号一律掩码（`utils/mask.js`）；收货地址只在本人地址簿与管理员订单详情出现，其他账号请求同一资源返回 404
- 脱敏的两处例外：修改本人收货地址的响应带 `phoneFull` 供表单回填；管理员发货场景可读完整收货信息
- 未知异常只返回通用文案，堆栈只写日志
- 全局限流 120 次/分钟、登录 10 次/分钟；已登录请求按用户 id 计数，未登录按 IP 计数，超限 429 + 业务码 5004
- JWT 载荷只放 `id` 与 `role`

## 新增一个模块的固定动作

1. `schema/00X_xxx.sql` 建表（`CREATE TABLE IF NOT EXISTS`，可重复执行）
2. `models/xxxModel.js` 写单表 SQL
3. `services/xxxService.js` 写业务规则（分页上限、状态校验、脱敏）
4. `controllers/xxxController.js` 取参调 service
5. `routes/xxx.js` 绑路径与中间件（写操作加 `requireAuth`，管理端加 `requireRole('ADMIN')`）
6. `routes/index.js` 挂一行
7. `test/xxx.test.js` 补用例，`npm test` 全绿再进下一个模块