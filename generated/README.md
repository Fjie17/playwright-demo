# generated/

**自动生成**的 Playwright spec 存放目录（可按业务模块分子文件夹）。

示例：

```
generated/
├── report-statistics/    # A-report 类页面
├── mall-manage/          # B-crud 类页面
└── member-manage/
```

也可不用 `generated/`，直接在 `tests/{模块名}/` 下生成——在 `generate-specs.mjs` 里改输出路径即可。

**注意**：`test:generate` 会**覆盖**同名 spec；手工维护的 spec 应放在 templates 复制后的固定路径，或加入生成脚本的 skip 列表。
