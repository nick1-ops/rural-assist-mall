# 乡村助农商城

《网页前端技术》综合大作业：农产品展示与订购平台。后端一套接口，同时支撑 PC 管理端与 uni-app 移动端。

第三方组件许可证、AIGC 素材来源与字体授权情况见 [docs/开源引用声明.md](docs/开源引用声明.md)；素材逐条登记见 [docs/素材来源与授权清单.docx](docs/素材来源与授权清单.docx)。

## 目录结构

```
final/
├── server/        后端（Express + SQLite，node:sqlite 内置驱动）
├── admin/         PC 管理端（Vue 3 + Element Plus）
├── app/           移动端（uni-app，Vue 3）
├── assets/        AIGC 素材库（WebP，右下角已烧录 AI 生成角标）
├── docs/          交付文档（说明书、接口文档、测试报告、素材清单）
├── .lingma/rules  两端共用的编码规范（通义灵码读取）
└── .githooks/     提交信息校验钩子
```

## 环境要求

| 组件 | 版本 | 说明 |
| --- | --- | --- |
| Node.js | 22 LTS 及以上 | 后端使用 node:sqlite，需 22.5 以上版本 |
| SQLite | 随 Node 内置 | 数据文件 server/data/shop.db，无需单独安装 |
| HBuilderX | 4.x | 移动端开发与发行 |
| Git | 2.40 及以上 | 版本管理 |

## 分支规范

| 分支 | 用途 | 说明 |
| --- | --- | --- |
| `main` | 发布分支 | 只保留可演示、可打包的稳定版本，禁止直接提交 |
| `develop` | 集成分支 | 日常开发的汇总分支，功能自测通过后合入 |
| `feature-xxx` | 功能分支 | 从 `develop` 切出，完成后合并回 `develop` |
| `fix-xxx` | 修复分支 | 从 `develop` 或 `main` 切出，修复线上问题 |

功能分支命名用小写英文加连字符，例如 `feature-product-crud`、`feature-cart-order`、`fix-order-status`。

新增功能一律走分支，合并到 `main` 只在打包验证通过后进行。

## 提交信息格式

```
<type>(<scope>): <subject>
```

- `type` 取 `feat`、`fix`、`docs`、`style`、`refactor`、`perf`、`test`、`build`、`ci`、`chore`、`revert`
- `scope` 取 `server`、`admin`、`app`、`docs`、`config`
- `subject` 用中文陈述做了什么，不超过 30 字，句末不加句号

示例：

```
feat(server): 新增商品列表接口
fix(admin): 修复订单分页参数失效
docs: 补充接口清单与错误码说明
```

详细说明见 [docs/Git协作规范.md](docs/Git协作规范.md)。

## 常用命令

```bash
# 后端
cd server && npm install && npm run dev

# PC 管理端
cd admin && npm install && npm run dev

# 移动端
# 用 HBuilderX 打开 app 目录，运行到浏览器或小程序模拟器
```

## 文档索引

- `docs/需求与设计说明书.docx`：需求、表结构、接口清单、原型、风险与进度
- `docs/Git协作规范.md`：分支模型、提交规范与合并流程