import { expect, type Page } from '@playwright/test';
import { verifyOverlayOpen } from './crudUtils';

/** 验证树形组件已渲染 */
export async function verifyTreeVisible(page: Page, treeSelector = '.el-tree') {
  await expect(page.locator(treeSelector).first()).toBeVisible();
}

/** 点击树节点 */
export async function clickTreeNode(page: Page, nodeText: string) {
  await page.locator('.el-tree-node__content').filter({ hasText: nodeText }).first().click();
}

/** 验证 Tab 切换 */
export async function switchTab(page: Page, tabName: string) {
  await page.getByRole('tab', { name: tabName }).click();
  await page.locator('.hy-table, .el-tab-pane:visible').first().waitFor({ state: 'visible', timeout: 15000 });
}

/** 验证多 Tab 页面各 Tab 可切换 */
export async function verifyTabsSwitchable(page: Page, tabNames: string[]) {
  for (const tabName of tabNames) {
    await switchTab(page, tabName);
    await expect(page.getByRole('tab', { name: tabName })).toHaveAttribute('aria-selected', 'true');
  }
}

/** 打开树形页面的新增/编辑弹窗 */
export async function openTreePageDialog(page: Page, buttonText: string, dialogTitle?: string) {
  await page.getByRole('button', { name: buttonText }).click();
  await verifyOverlayOpen(page, { title: dialogTitle });
}

/** 验证弹窗内表单字段存在 */
export async function verifyFormFields(page: Page, fieldLabels: string[]) {
  const overlay = page.locator('.el-dialog:visible, .el-drawer:visible, .hy-large-pop:visible').first();

  for (const label of fieldLabels) {
    await expect(overlay.getByText(label, { exact: false })).toBeVisible();
  }
}
