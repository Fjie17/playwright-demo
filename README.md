# Playwright Demo

[![License](https://img.shields.io/badge/License-Apache%202.0-blue.svg)](LICENSE)
[![Playwright](https://img.shields.io/badge/Playwright-Test-green.svg)](https://playwright.dev/)

**AI + Playwright 驱动的后台管理系统 E2E 测试模板**

从 Vue 源码自动提取页面元素清单，批量生成 Playwright 用例，覆盖列表页、报表页、CRUD 与复杂交互——**无需逐页 F12 猜 locator**。

> 适用场景：Vue 3 / React 后台 SPA · Element Plus / Ant Design · 列表 + 筛选 + 表格 + 弹窗

---

## 特性

| 能力 | 说明 |
|------|------|
| **Inventory 驱动** | `page-inventory.json` 为唯一配置源，改 Vue 后重跑脚本即可同步 |
| **批量生成 spec** | 按页面类型（报表 / CRUD / 申诉）自动输出 L0–L2 用例 |
| **组件规则对齐** | placeholder、下拉、日期范围与 SearchCondition 组件逻辑一致 |
| **可复用 Utils** | 导航、搜索、表头校验、弹窗/抽屉/行操作封装完备 |
| **AI 友好** | 清单 + 模板 + 文档构成最小提示包，便于 Agent 协作维护 |

### 测试边界

| ✅ 测什么 | ❌ 不测什么 |
|-----------|-------------|
| 页面打开、表头/按钮可见 | 数据是否正确、权限策略 |
| 输入框可填、下拉有选项 | 表单校验规则、提交副作用 |
| 列表/报表接口 HTTP 200 | 完整审批流、真实删除 |
| 新增弹窗打开、删除 confirm | 业务状态机 |

---

## 架构

```mermaid
flowchart LR
  A["src/router + views + components"] -->|test:inventory| B["page-inventory.json"]
  B -->|test:generate| C["generated/**/*.spec.ts"]
  C -->|test| D["playwright-report/"]
  E["fixtures/auth.setup.ts"] --> C
  F["utils/"] --> C
```

**核心原则**：改页面 → 重跑 `inventory` + `generate` → 再 `test`；**不要**手改自动生成的 spec。

---

## 快速开始

### 1. 复制模板

将本仓库内容复制到目标项目的 `tests/`（或 `e2e/`）目录：

```bash
git clone https://github.com/Fjie17/playwright-demo.git tests
# 或只复制需要的子目录
```

### 2. 安装依赖

```bash
pnpm add -D @playwright/test
pnpm exec playwright install chromium
```

### 3. 配置项目

| 文件 | 操作 |
|------|------|
| `playwright.config.example.ts` | 复制到项目根目录为 `playwright.config.ts`，修改 `baseURL` |
| `package.scripts.example.json` | 将 scripts 合并进 `package.json` |
| `fixtures/auth.setup.ts` | 适配登录 URL、表单 placeholder、成功跳转 |
| `utils/constants.ts` | 设置测试账号（或通过 `TEST_USER` / `TEST_PASS` 环境变量） |
| `scripts/extract-page-inventory.mjs` | 适配路由路径、组件 tag、placeholder 规则 |

`baseURL` **必须以 `/` 结尾**，例如：`http://host/your-app-prefix/`

### 4. 运行工作流

```bash
# ① 从源码提取元素清单
pnpm test:inventory

# ② 生成 Playwright spec
pnpm test:generate

# 一键同步 ① + ②
pnpm test:sync

# ③ 执行测试（需先完成登录 setup）
pnpm test

# ④ 查看 HTML 报告
pnpm test:report
```

---

## 目录结构

```
.
├── fixtures/           # 登录 setup → storageState
├── utils/              # navigation / search / crud 公共函数
├── templates/          # 手工 spec 参考（testIgnore，不参与执行）
├── pageMeta/           # ★ page-inventory.json（唯一配置源）
├── scripts/            # inventory 提取 & spec 生成
├── generated/          # 自动生成的 *.spec.ts
├── docs/               # 从 0 指南、工作流、讲解 PPT
├── playwright.config.example.ts
└── package.scripts.example.json
```

各子目录均有 `README.md` 说明用途与约定。

---

## 页面分类

提取脚本 `extract-page-inventory.mjs` 自动将路由分为：

| 类型 | 说明 | 自动生成 |
|------|------|----------|
| **A-report** | 报表统计页 | ✅ `reportPage` 模板 |
| **B-crud** | 列表 + 筛选 + 工具栏 | ✅ `crudPage` 模板 |
| **C-appeal** | 申诉/审批页 | ✅ 同 CRUD |
| **D-tree** | 树形管理页 | ❌ 需手工 spec |
| **跳过** | 配置在 `SKIP_ROUTES` | ❌ |

---

## 用例分级

| 级别 | 内容 | 来源 |
|------|------|------|
| **L0** | 表头、筛选项、工具栏/行按钮、分页可见 | 自动生成 |
| **L1** | 默认查询、单字段/组合搜索（接口 200） | 自动生成 |
| **L2** | 新增/修改 overlay、删除 confirm dismiss | 按 inventory 条件生成 |
| **L3** | 关键词搜索验表格、写库提交 | `test-data.json` 或 `templates/` 手工 |

生成策略：**禁止 `test.skip`**；页面不具备的条件在生成阶段省略对应用例。

---

## 常用命令

| 命令 | 说明 |
|------|------|
| `pnpm test` | 运行全部 E2E 测试 |
| `pnpm test:ui` | Playwright UI 模式 |
| `pnpm test:inventory` | 提取 `page-inventory.json` |
| `pnpm test:generate` | 从 inventory 生成 spec |
| `pnpm test:sync` | inventory + generate |
| `pnpm test:report` | 打开 HTML 报告 |
| `pnpm test:index` | 生成页面索引 `pages-index.html` |
| `pnpm test:all` | 测试 + 页面索引 |

---

## 环境变量

| 变量 | 说明 |
|------|------|
| `TEST_USER` | 测试账号（默认见 `utils/constants.ts`） |
| `TEST_PASS` | 测试密码 |

---

## 文档

| 文档 | 内容 |
|------|------|
| [docs/从0开始指南.md](docs/从0开始指南.md) | 首次搭建、每步输入输出、AI 协作提示包 |
| [docs/工作流.md](docs/工作流.md) | 日常 4 步流程、FAQ、Element Plus 定位说明 |
| [docs/playwright-guide.html](docs/playwright-guide.html) | 浏览器打开的讲解幻灯片 |

---

## 接入检查清单

- [ ] `playwright.config.ts` 中 `baseURL` 以 `/` 结尾
- [ ] `auth.setup.ts` 登录成功判定已适配
- [ ] `extract-page-inventory.mjs` 路由与组件 tag 已替换
- [ ] `generate-specs.mjs` 中报表 API 前缀、`SKIP_ROUTES` 已配置
- [ ] 跑通 `pnpm test:sync` 并 spot check 3 个页面
- [ ] `.auth/` 已加入 `.gitignore`（模板已含）

---

## 参考项目

本模板在 Vue 3 + Element Plus + hy-* 组件的后台系统中验证，可覆盖 70+ 页面的列表、报表与 CRUD 场景。

---

## License

[Apache License 2.0](LICENSE) © 2026 [Fjie17](https://github.com/Fjie17)
