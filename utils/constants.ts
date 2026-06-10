import path from 'path';

/** Playwright 登录态缓存文件 */
export const AUTH_FILE = path.join('tests', '.auth', 'user.json');

/** 测试账号，可通过环境变量覆盖 */
export const TEST_USER = process.env.TEST_USER ?? 'your-test-user';
export const TEST_PASS = process.env.TEST_PASS ?? 'your-test-password';

/** 报表搜索默认时间范围 */
export const DEFAULT_DATE_RANGE = {
  start: '2023-01-01',
  end: '2026-05-01',
} as const;

/** 对比类报表默认月份范围 */
export const DEFAULT_MONTH_RANGE = {
  start: '2023-01',
  end: '2026-05',
} as const;
