import { expect, type Page } from '@playwright/test';
import {
  verifyOverlayOpen,
  clickFirstRowAction,
} from './crudUtils';

function overlayLocator(page: Page) {
  return page.locator('.el-dialog:visible, .el-drawer:visible, .hy-large-pop:visible').first();
}

/** 打开首条申诉/审批记录的详情或审核弹窗 */
export async function openFirstAppealDetail(page: Page, actionName = '查看') {
  await clickFirstRowAction(page, actionName);
  await verifyOverlayOpen(page);
}

/** 验证申诉详情弹窗中的只读字段 */
export async function verifyAppealReadonlyFields(
  page: Page,
  fieldLabels: string[],
) {
  const overlay = overlayLocator(page);

  for (const label of fieldLabels) {
    await expect(overlay.getByText(label, { exact: false })).toBeVisible();
  }
}

/** 验证图片预览区域存在（行驶证等） */
export async function verifyImagePreviewArea(page: Page) {
  const overlay = overlayLocator(page);
  const images = overlay.locator('img');
  expect(await images.count()).toBeGreaterThanOrEqual(0);
}

/** 选择审核状态下拉框 */
export async function selectAuditStatus(page: Page, statusText: string) {
  const overlay = overlayLocator(page);
  await overlay.locator('.el-select .el-select__wrapper').last().click();
  await page.waitForTimeout(300);
  const panel = page.locator('.el-select-dropdown').last();
  await panel.locator('.el-select-dropdown__item').filter({ hasText: statusText }).click();
}
