# templates/

**手工编写 spec 的参考模板**，不参与 CI 执行。

```ts
testIgnore: ['**/templates/**']
```

| 文件 | 适用场景 |
|------|----------|
| `reportPage.spec.ts` | 报表统计页 |
| `crudPage.spec.ts` | 列表 CRUD |
| `appealPage.spec.ts` | 申诉/审批流 |
| `complexPage.spec.ts` | 树形、多 Tab、动态表头 |

## 用例策略（与 generate-specs 一致）

1. **禁止使用 `test.skip`** 逃避执行。
2. 页面不具备的条件 → **删除**对应用例块，或在用例开头用 `expect(..., '请删除本用例').toBeTruthy()` 明确失败。
3. 表格无数据时行操作/审核类用例 → `expect(rowCount).toBeGreaterThan(0)`，暴露环境或数据问题。

复制到 `generated/{模块}/` 后改名，**不要**留在 templates/ 下执行。
