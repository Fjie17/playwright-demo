# utils/

| 文件 | 职责 |
|------|------|
| `constants.ts` | 账号、日期范围、AUTH_FILE |
| `navigationUtils.ts` | `gotoPage()` |
| `searchUtils.ts` | 筛选项可见、日期/下拉/输入、分页、查询成功 |
| `crudUtils.ts` | 表头、列表查询、overlay、行操作、删除 confirm |
| `appealUtils.ts` | 申诉/审批详情字段 |
| `complexUtils.ts` | 树形、Tab、复杂页 |

## 关键 API

- `verifySearchFieldsVisible` — combobox / placeholder / form-item 多策略（L0 先可见）
- `verifyTableColumns` — 包含匹配；忽略「序号」「选择」「操作」
- `verifyReportSearchSuccess` — 报表弱接口断言（捕获不到 API 则验页面反馈）
- `selectRandomDropdownIfVisible` / `fillStaticSearchInputs` — 不可见 skip
- `verifyOverlayOpen` / `closeOverlay` — dialog / drawer / inlinePanel
- `verifyPaginationVisible` / `verifyToolbarButtonsVisible` / `verifyFirstRowActionsVisible`
- `clickDeleteWithConfirmDismiss` — 删除 confirm 后 dismiss，不删数据
