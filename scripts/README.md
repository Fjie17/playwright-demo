# scripts/

Node 脚本，**不**被 Playwright 直接执行。

| 脚本 | 命令别名 | 输入 | 输出 |
|------|----------|------|------|
| `extract-page-inventory.mjs` | `test:inventory` | routes + views + 子组件 | `pageMeta/page-inventory.json` |
| `generate-specs.mjs` | `test:generate` | page-inventory.json | 各模块 `*.spec.ts` |
| `generate-pages-index.mjs` | `test:index` | test-results.json | pages-index.html |

## 用例策略（L0–L2）

- **禁止** `test.skip`。
- **L0**：表头、筛选项可见、工具栏/行按钮、分页。
- **L1**：列表查询、单字段/组合搜索（接口 200）。
- **L2**：overlay 打开/关闭（dialog/drawer/inlinePanel）、删除 confirm dismiss。
- **L3**：见 `pageMeta/test-data.json` 或 `templates/` 手工维护。

## inventory 要点

- `category` 按字段块解析（normalSelect / normalDate / normalRangeDate 等）。
- `rowActions[].overlayType`：`dialog` | `drawer` | `inlinePanel` | `confirm`。
- `conditional: true` 字段不参与静态 fill/组合搜索。
- 子目录 `.vue`（如 PopupModel）中的 `hy-large-pop` 会被扫描。
