import { expect, type Page } from '@playwright/test';

/**
 * 导航到业务页面（依赖 auth.setup 已写入的登录态）
 * @param path 路由路径，如 merchantPoints 或 /merchantPoints
 */
export async function gotoPage(page: Page, path: string) {
  // Playwright: 以 / 开头的路径会相对域名根解析，忽略 baseURL 中的 /pcvip_web/
  const relativePath = path.replace(/^\/+/, '');
  await page.goto(relativePath, { waitUntil: 'domcontentloaded' });
  await expect(page).toHaveURL(new RegExp(relativePath.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')));
  await page
    .locator('.hy-table, .hy-search-condition, .hy-tab-button')
    .first()
    .waitFor({ state: 'visible', timeout: 30000 });
}
