# Git 协作规范

本规范用于单人开发场景，但按多人协作的方式组织分支与提交，目的是让历史清晰、可回滚、可追溯，也便于答辩时讲解开发过程。

## 一、分支模型

仓库长期保留两条分支，其余为临时分支。

| 分支 | 生命周期 | 来源 | 合并去向 | 保护规则 |
| --- | --- | --- | --- | --- |
| `main` | 长期 | 初始化 | 无 | 只接受来自 `develop` 的合并，不直接提交 |
| `develop` | 长期 | `main` | `main` | 功能自测通过后合入，保持随时可运行 |
| `feature-xxx` | 临时 | `develop` | `develop` | 完成即删除 |
| `fix-xxx` | 临时 | `develop` 或 `main` | 对应分支 | 修复线上问题后删除 |

分支流转：

```
main ──●──────────────●──────────●──▶
        \            /          /
develop  ●──●──●──●──●──●──●───●──▶
             \    /
feature-xxx   ●──●
```

## 二、分支命名

格式：`类型-模块-简述`，全小写，用连字符连接，避免中文与空格。

| 场景 | 命名示例 |
| --- | --- |
| 新增商品增删改查 | `feature-product-crud` |
| 购物车与下单 | `feature-cart-order` |
| 管理端订单页 | `feature-admin-order` |
| 修复订单状态错误 | `fix-order-status` |
| 修复登录令牌过期 | `fix-auth-token` |

一个分支只做一件事。发现顺带要改的其他问题，另开分支，不要混在同一次提交里。

## 三、提交信息规范

### 3.1 结构

```
<type>(<scope>): <subject>

<body>

<footer>
```

第一行为标题，必填；正文与脚注按需填写，与标题之间空一行。

### 3.2 类型（type）

| 类型 | 含义 | 示例 |
| --- | --- | --- |
| `feat` | 新增功能 | `feat(server): 新增商品列表接口` |
| `fix` | 修复缺陷 | `fix(admin): 修复订单分页参数失效` |
| `docs` | 文档变更 | `docs: 补充接口清单与错误码说明` |
| `style` | 格式调整，不影响逻辑 | `style(app): 统一按钮圆角与间距` |
| `refactor` | 重构，不改变外部行为 | `refactor(server): 抽取统一响应方法` |
| `perf` | 性能优化 | `perf(server): 商品列表增加组合索引` |
| `test` | 测试相关 | `test(server): 补充下单库存校验用例` |
| `build` | 构建与依赖 | `build: 升级 vite 到 5.4` |
| `ci` | 持续集成配置 | `ci: 增加提交信息校验` |
| `chore` | 杂项，如忽略文件 | `chore: 补充 .gitignore 忽略上传目录` |
| `revert` | 回滚某次提交 | `revert: 回滚 feat(server) 商品审核接口` |

### 3.3 范围（scope）

与目录对应，便于按模块检索历史：`server`、`admin`、`app`、`docs`、`config`。跨模块或全局改动可省略括号。

### 3.4 标题（subject）

用中文写清“做了什么”，不超过 30 字，动词开头，句末不加句号。避免“修改代码”“更新一下”这类无信息量的描述。

### 3.5 正文（body）

解释“为什么改”以及关键取舍，每行不超过 72 个字符。改动本身在 diff 里已经能看到，正文不必复述。

### 3.6 脚注（footer）

用于关联任务或标注破坏性变更：

```
Refs: 任务2-商品模块
BREAKING CHANGE: 订单列表接口返回结构由数组改为分页对象
```

## 四、提交粒度

一次提交对应一个可独立理解的改动，做到“能单独回滚而不牵连其他功能”。判断标准：如果这次提交被撤销，项目是否还能运行。

不要出现下列提交：

- 把格式调整与功能开发放在同一次提交
- 一次提交改动超过 20 个文件且互不相关
- 提交信息与实际改动不符，例如标题写 `feat` 实际只改了样式

## 五、合并与发布

1. 功能完成后，先切回 `develop` 拉取最新代码，再合并功能分支。
2. 合并前自测：后端接口可用、两端页面无报错。
3. 使用 `--no-ff` 合并，保留功能分支的历史节点，便于回溯：

```bash
git checkout develop
git merge --no-ff feature-product-crud
git branch -d feature-product-crud
```

4. 打包验证通过后，`develop` 合并到 `main`：

```bash
git checkout main
git merge --no-ff develop
git tag -a v1.0.0 -m "综合大作业提交版本"
git push origin main --tags
```

5. 版本号按 `v主版本.次版本.修订号` 递增，里程碑版本打附注标签。

## 六、提交信息校验

仓库提供了 `commit-msg` 钩子，按本规范校验标题格式。启用方式（只需执行一次）：

```bash
git config core.hooksPath .githooks
```

启用后，不符合 `<type>(<scope>): <subject>` 的提交会被拒绝，并提示可用类型。临时绕过用 `git commit --no-verify`，但不应成为习惯。

## 七、日常操作速查

```bash
# 查看状态与差异
git status
git diff

# 查看历史（图形化）
git log --oneline --graph --all

# 新建功能分支
git checkout develop
git checkout -b feature-cart-order

# 提交
git add server/src/controllers/cart.js
git commit -m "feat(server): 新增购物车增删改查接口"

# 撤销工作区修改（未 add）
git restore server/src/app.js

# 撤销暂存（已 add 未 commit）
git restore --staged server/src/app.js

# 修改最近一次提交信息
git commit --amend -m "feat(server): 新增购物车接口"

# 回滚某次提交（生成反向提交，不改写历史）
git revert <commit-id>
```

已推送到远程的分支不要使用 `reset --hard` 改写历史，用 `revert` 生成反向提交。

## 八、不应提交的内容

依赖目录、构建产物、HBuilderX 编译缓存、`.env` 环境变量、数据库导出文件、商品上传的原图。以上内容已在 `.gitignore` 中排除，新增目录时同步维护该文件。