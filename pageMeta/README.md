# pageMeta/

**元素清单（inventory）** — 生成 spec 的唯一数据源。

| 文件 | 来源 | 说明 |
|------|------|------|
| `page-inventory.json` | `pnpm test:inventory` | 每页的 route、筛选项、表头、API、flags |

单页关键字段：

- `search.fields[]` → placeholder、是否 `conditional`
- `table.columns` / `rowActions`
- `toolbar.buttons`
- `pageType` → A-report / B-crud / …
- `suggestedTests` → 人工补用例时的提示

**维护**：改 Vue 后重跑 inventory，不要长期手改 JSON（除非临时修 conditional 顺序）。
