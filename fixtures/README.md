# fixtures/

Playwright **setup 项目**用的固定脚本。

| 文件 | 用途 |
|------|------|
| `auth.setup.ts` | 登录一次，保存 `tests/.auth/user.json` |

`playwright.config.ts` 中配置：

```ts
projects: [
  { name: 'setup', testMatch: /auth\.setup\.ts/ },
  { name: 'chromium', dependencies: ['setup'], use: { storageState: 'tests/.auth/user.json' } },
]
```

复制 `auth.setup.ts.example` 为 `auth.setup.ts` 后按项目改登录字段。
