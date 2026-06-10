import { defineConfig, devices } from '@playwright/test';
import path from 'path';

/** 复制到项目根目录为 playwright.config.ts，并按环境修改 baseURL */
export default defineConfig({
  testDir: './tests/generated', // 或 './tests'，与 spec 实际位置一致
  testIgnore: ['**/templates/**', '**/playwrighttest-template/**'],
  outputDir: 'test-results/artifacts',
  fullyParallel: false,
  workers: 4,
  timeout: 120_000,
  reporter: [
    ['list'],
    ['html', { outputFolder: 'playwright-report', open: 'never' }],
    ['json', { outputFile: 'test-results/test-results.json' }],
  ],
  use: {
    // 必须以 / 结尾；业务页用相对路径 goto，避免丢前缀
    baseURL: 'http://your-host/your-app-prefix/',
    trace: 'retain-on-failure',
    screenshot: 'on',
  },
  projects: [
    { name: 'setup', testMatch: /auth\.setup\.ts/ },
    {
      name: 'chromium',
      use: {
        ...devices['Desktop Chrome'],
        storageState: path.join('tests', '.auth', 'user.json'),
      },
      dependencies: ['setup'],
    },
  ],
});
