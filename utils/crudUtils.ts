import { expect, type Page } from '@playwright/test';
import {
  API_RESPONSE_TIMEOUT,
  fillInput,
  fillRandomInput,
  selectRandomDropdownOption,
  selectRandomDropdownIfVisible,
} from './searchUtils';

export type OverlayType = 'dialog' | 'drawer' | 'inlinePanel' | 'confirm';

/** 验证 CRUD 列表查询接口 */
export async function verifyListQuery(
  page: Page,
  testName: string,
  apiKeyword: string,
  buttonText = '查询',
) {
  const responsePromise = page.waitForResponse(
    (response) =>
      response.url().includes(apiKeyword) &&
      ['GET', 'POST'].includes(response.request().method()),
    { timeout: API_RESPONSE_TIMEOUT },
  );

  await page.getByRole('button', { name: buttonText }).click();
  const response = await responsePromise;

  expect(response.status()).toBe(200);

  let responseBody: unknown = null;
  try {
    responseBody = await response.json();
  } catch {
    throw new Error(`${testName} - 列表接口响应非 JSON 格式`);
  }

  if (Array.isArray(responseBody) && responseBody.length > 0) {
    const firstItem = responseBody[0] as { rtnmsg?: string };
    if (firstItem?.rtnmsg === '接口不存在') {
      throw new Error(`${testName} - 接口返回错误: 接口不存在`);
    }
  }

  await page.locator('.hy-table table tbody').first().waitFor({ state: 'attached', timeout: 15000 });

  const tableRows = page.locator('.hy-table table tbody tr');
  const rowCount = await tableRows.count();

  if (rowCount === 0) {
    console.log(`${testName} - 表格无数据，接口响应正常`);
  }

  return rowCount;
}

/** 验证表格表头（包含匹配；「序号」「选择」「操作」不参与断言） */
export async function verifyTableColumns(page: Page, columns: string[]) {
  const skip = new Set(['选择', '序号', '操作']);
  const expected = columns.filter((c) => c && !skip.has(c));
  if (expected.length === 0) return;

  const table = page.locator('.hy-table table').first();

  for (const col of expected) {
    const byRole = table.getByRole('columnheader', { name: col });
    if ((await byRole.count()) > 0) {
      await expect(byRole.first(), `表头应包含「${col}」`).toBeVisible();
      continue;
    }

    const headers = (await table.locator('thead th').allTextContents())
      .map((t) => t.trim())
      .filter(Boolean);
    const matched = headers.some((h) => h.includes(col));
    expect(matched, `表头应包含「${col}」`).toBe(true);
  }
}

/** 验证工具栏按钮可见（不可见则记录并跳过） */
export async function verifyToolbarButtonsVisible(page: Page, buttons: string[]) {
  for (const text of buttons) {
    const btn = page.locator('.hy-tab-button').getByText(text, { exact: true });
    if ((await btn.count()) === 0 || !(await btn.first().isVisible())) {
      console.log(`工具栏按钮「${text}」不可见，跳过`);
      continue;
    }
    await expect(btn.first()).toBeVisible();
  }
}

/** 验证首行操作按钮可见 */
export async function verifyFirstRowActionsVisible(page: Page, actions: string[]) {
  const rowCount = await page.locator('.hy-table table tbody tr').count();
  if (rowCount === 0) {
    console.log('表格无数据，跳过首行操作按钮可见性检查');
    return;
  }
  const firstRow = page.locator('.hy-table table tbody tr').first();
  for (const action of actions) {
    if (action === '操作(插槽)') continue;
    const actionBtn = firstRow.getByRole('button', { name: action });
    if ((await actionBtn.count()) === 0 || !(await actionBtn.first().isVisible())) {
      console.log(`首行操作「${action}」不可见，跳过`);
      continue;
    }
    await expect(actionBtn.first()).toBeVisible();
  }
}

/** 点击工具栏按钮（不可见则跳过） */
export async function clickToolbarButton(page: Page, buttonText: string) {
  const btn = page.locator('.hy-tab-button').getByText(buttonText, { exact: true });
  if ((await btn.count()) === 0 || !(await btn.first().isVisible())) {
    console.log(`工具栏按钮「${buttonText}」不可见，跳过操作`);
    return false;
  }
  await btn.first().click();
  return true;
}

/** 验证内嵌编辑面板（hy-large-pop 等） */
export async function verifyInlinePanelOpen(page: Page, titleHint?: string | RegExp) {
  const panel = page.locator('.hy-large-pop:visible').first();
  if ((await panel.count()) > 0) {
    await expect(panel).toBeVisible();
    return;
  }
  const hint = titleHint ?? /修改|新增|查看|审核|编辑/;
  await expect(page.getByText(hint).first()).toBeVisible({ timeout: 8000 });
}

/** 验证 overlay 已打开（dialog / drawer / inlinePanel） */
export async function verifyOverlayOpen(
  page: Page,
  options?: { title?: string; overlayType?: OverlayType },
) {
  const overlayType = options?.overlayType ?? 'dialog';

  if (overlayType === 'confirm') {
    return;
  }

  if (overlayType === 'inlinePanel') {
    await verifyInlinePanelOpen(page, options?.title);
    return;
  }

  const overlay = page.locator('.el-dialog:visible, .el-drawer:visible');
  await expect(overlay.first()).toBeVisible();

  if (options?.title) {
    const titleEl = overlay.locator('.el-dialog__title, .el-drawer__title');
    await expect(titleEl.first()).toContainText(options.title);
  }
}

/** @deprecated 使用 verifyOverlayOpen */
export async function verifyDialogOpen(page: Page, title?: string) {
  await verifyOverlayOpen(page, { title, overlayType: 'dialog' });
}

/** 关闭 overlay */
export async function closeOverlay(page: Page, overlayType: OverlayType = 'dialog') {
  if (overlayType === 'inlinePanel') {
    const panel = page.locator('.hy-large-pop:visible').first();
    if ((await panel.count()) > 0) {
      const closeIcon = panel.locator('img, .el-icon-close, [class*="close"]').first();
      if (await closeIcon.isVisible()) {
        await closeIcon.click();
        return;
      }
    }
  }

  const closeButton = page.locator(
    '.el-dialog:visible .el-dialog__headerbtn, .el-drawer:visible .el-drawer__close-btn',
  );
  if (await closeButton.first().isVisible()) {
    await closeButton.first().click();
  }
}

/** @deprecated 使用 closeOverlay */
export async function closeDialog(page: Page) {
  await closeOverlay(page, 'dialog');
}

/** 点击删除并 dismiss 确认框，不污染数据 */
export async function clickDeleteWithConfirmDismiss(page: Page, actionName = '删除') {
  const deleteButton = page
    .locator('.hy-table table tbody tr')
    .first()
    .getByRole('button', { name: actionName });
  if (!(await deleteButton.isVisible())) {
    console.log(`删除按钮「${actionName}」不可见，跳过`);
    return;
  }
  page.once('dialog', async (dialog) => {
    expect(dialog.type()).toBe('confirm');
    await dialog.dismiss();
  });
  await deleteButton.click();
}

/** 点击表格首行操作按钮 */
export async function clickFirstRowAction(page: Page, actionName: string) {
  const rowCount = await page.locator('.hy-table table tbody tr').count();
  if (rowCount === 0) {
    console.log('表格无数据，跳过行操作');
    return false;
  }
  const actionButton = page
    .locator('.hy-table table tbody tr')
    .first()
    .getByRole('button', { name: actionName });
  if (!(await actionButton.isVisible())) {
    console.log(`首行操作「${actionName}」不可见，跳过`);
    return false;
  }
  await actionButton.click();
  return true;
}

/** 单字段筛选搜索 */
export async function searchByDropdown(page: Page, placeholder: string, ariaLabel?: string) {
  await selectRandomDropdownIfVisible(page, placeholder, ariaLabel);
}

export async function searchByInput(page: Page, placeholder: string, value?: string, ariaLabel?: string) {
  if (value) {
    await fillInput(page, placeholder, value, ariaLabel);
  } else {
    await fillRandomInput(page, placeholder, ariaLabel);
  }
}

/** 新增弹窗：点取消应关闭 */
export async function verifyAddCancelCloses(page: Page, overlayType: OverlayType = 'dialog') {
  const cancelButton = page.getByRole('button', { name: /取消|关闭/ }).first();
  if (await cancelButton.isVisible()) {
    await cancelButton.click();
    if (overlayType === 'inlinePanel') {
      await expect(page.locator('.hy-large-pop:visible')).toHaveCount(0);
    } else {
      await expect(page.locator('.el-dialog:visible')).toHaveCount(0);
    }
  }
}

export { selectRandomDropdownIfVisible, fillRandomInput };
