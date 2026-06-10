import { test as setup, expect } from '@playwright/test';
import { AUTH_FILE, TEST_PASS, TEST_USER } from '../utils/constants';

setup('authenticate', async ({ page }) => {
  // 相对路径，配合 baseURL 末尾 / → /pcvip_web/login
  await page.goto('login', { waitUntil: 'domcontentloaded' });

  const usernameInput = page.getByPlaceholder('请输入账号');
  await expect(usernameInput).toBeVisible();

  await usernameInput.fill(TEST_USER);
  await page.getByPlaceholder('请输入密码').fill(TEST_PASS);

  const captchaInput = page.getByPlaceholder('请输入验证码');
  if (await captchaInput.isVisible()) {
    console.log('验证码出现，可能是由于之前的登录失败');
  }

  await page.getByRole('button', { name: '登 录' }).click();
  // 登录成功后可能跳 /empty/ 或默认首页（如 memberManage）
  await page.waitForURL((url) => !url.pathname.endsWith('/login'), { timeout: 30_000 });

  await page.context().storageState({ path: AUTH_FILE });
});
