import { expect, type Locator, type Page } from '@playwright/test';

export const API_RESPONSE_TIMEOUT = 30_000;
export const SEARCH_FIELD_TIMEOUT = 8_000;

const SELECT_CATEGORIES = new Set([
  'normalSelect',
  'normalGroupSelect',
  'normalTreeSelect',
  'virtualizedNormalSelect',
  'normalCascader',
  'normalDate',
  'normalTimePicker',
]);

const DATE_RANGE_CATEGORIES = new Set([
  'normalRangeDate',
  'normalRangeDate2',
  'normalRangeMonthPicker',
  'normalRangeDateTimePicker',
]);

export type SearchFieldMeta = {
  placeholder: string;
  category: string;
  ariaLabel: string;
  dateRange?: boolean;
  conditional?: boolean;
};

export function isSelectCategory(category: string) {
  return SELECT_CATEGORIES.has(category);
}

/** Element Plus 下拉：placeholder 在 span 上，文案一般为「请选择{ariaLabel}」 */
export function buildSelectPlaceholder(field: Pick<SearchFieldMeta, 'placeholder' | 'ariaLabel'>) {
  if (field.placeholder && /^请选择/.test(field.placeholder)) return field.placeholder;
  return `请选择${field.ariaLabel}`;
}

function searchScope(page: Page) {
  return page.locator('.hy-search-condition, .search-wrapper, .hy-pop-search');
}

/** 定位下拉触发器（必须点 .el-select__wrapper，勿点 combobox input） */
export async function resolveSelectFieldLocator(
  page: Page,
  field: SearchFieldMeta,
): Promise<Locator> {
  const placeholderText = buildSelectPlaceholder(field);
  const scope = searchScope(page);

  const wrapperInFormItem = (item: Locator) =>
    item.locator('.el-select .el-select__wrapper, .el-select-v2 .el-select__wrapper').first();

  // 1. form-item + label
  const formItemByLabel = scope.locator('.el-form-item').filter({
    has: scope.locator('.el-form-item__label, label').getByText(field.ariaLabel, { exact: true }),
  });
  const byLabel = wrapperInFormItem(formItemByLabel);
  if ((await byLabel.count()) > 0) return byLabel;

  // 2. form-item + combobox
  const formItemByCombo = scope.locator('.el-form-item').filter({
    has: scope.getByRole('combobox', { name: field.ariaLabel }),
  });
  const byComboForm = wrapperInFormItem(formItemByCombo);
  if ((await byComboForm.count()) > 0) return byComboForm;

  // 3. wrapper 内含 combobox
  const wrapperByCombo = scope.locator('.el-select__wrapper').filter({
    has: scope.getByRole('combobox', { name: field.ariaLabel }),
  });
  if ((await wrapperByCombo.count()) > 0) return wrapperByCombo.first();

  // 4. 可见文案「请选择xxx」
  const byPlaceholderSpan = scope
    .locator('.el-select, .el-select-v2')
    .filter({ has: scope.getByText(placeholderText, { exact: true }) })
    .locator('.el-select__wrapper')
    .first();
  if ((await byPlaceholderSpan.count()) > 0) return byPlaceholderSpan;

  // 5. input placeholder
  const byInputPh = scope.getByPlaceholder(placeholderText, { exact: false }).first();
  if ((await byInputPh.count()) > 0) {
    const fromInput = byInputPh
      .locator('xpath=ancestor::div[contains(@class,"el-select")][1]')
      .locator('.el-select__wrapper')
      .first();
    if ((await fromInput.count()) > 0) return fromInput;
  }

  return byPlaceholderSpan;
}

/** 多策略定位筛选项 */
export async function resolveSearchFieldLocator(
  page: Page,
  field: SearchFieldMeta,
): Promise<Locator> {
  const { ariaLabel, placeholder, category } = field;

  if (SELECT_CATEGORIES.has(category)) {
    return resolveSelectFieldLocator(page, field);
  }

  const scope = searchScope(page);
  const byPlaceholder = scope.getByPlaceholder(placeholder, { exact: false });
  if ((await byPlaceholder.count()) > 0) return byPlaceholder.first();

  const textbox = scope.getByRole('textbox', { name: ariaLabel });
  if ((await textbox.count()) > 0) return textbox.first();

  const formInput = scope
    .locator('.el-form-item')
    .filter({ has: scope.locator('.el-form-item__label').getByText(ariaLabel, { exact: true }) })
    .locator('input')
    .first();
  if ((await formInput.count()) > 0) return formInput;

  return byPlaceholder.first();
}

export async function resolveFieldByPlaceholder(
  page: Page,
  placeholder: string,
  ariaLabel?: string,
  isSelect = false,
): Promise<Locator> {
  if (isSelect) {
    return resolveSelectFieldLocator(page, {
      placeholder,
      ariaLabel: ariaLabel || '',
      category: 'normalSelect',
    });
  }

  const scope = searchScope(page);
  const byPlaceholder = scope.getByPlaceholder(placeholder, { exact: false });
  if ((await byPlaceholder.count()) > 0) return byPlaceholder.first();

  if (ariaLabel) {
    const textbox = scope.getByRole('textbox', { name: ariaLabel });
    if ((await textbox.count()) > 0) return textbox.first();
  }

  return byPlaceholder.first();
}

export async function clickFieldForInteraction(locator: Locator): Promise<boolean> {
  if ((await locator.count()) === 0) return false;
  await locator.first().click();
  return true;
}

export async function openSelectDropdown(page: Page, field: SearchFieldMeta): Promise<boolean> {
  const scope = searchScope(page);
  const combo = scope.getByRole('combobox', { name: field.ariaLabel });
  try {
    await combo.waitFor({ state: 'visible', timeout: SEARCH_FIELD_TIMEOUT });
  } catch {
    return false;
  }

  const trigger = await resolveSelectFieldLocator(page, field);
  if ((await trigger.count()) > 0 && (await trigger.isVisible())) {
    await trigger.click();
  } else {
    const selectRoot = scope.locator('.el-select, .el-select-v2').filter({ has: combo });
    const wrapper = selectRoot.locator('.el-select__wrapper').first();
    if ((await wrapper.count()) > 0) {
      await wrapper.click();
    } else if ((await selectRoot.count()) > 0) {
      await selectRoot.first().click();
    } else {
      return false;
    }
  }
  await page.waitForTimeout(400);
  return true;
}

export const setDateRange = async (page: Page, startDate: string, endDate: string) => {
  const startDateInput = page.locator('input[placeholder*="开始日期"]').first();
  if (!(await startDateInput.isVisible())) return;
  await startDateInput.click();
  await startDateInput.fill(startDate);

  const endDateInput = page.locator('input[placeholder*="结束日期"]').first();
  await endDateInput.click();
  await endDateInput.fill(endDate);
};

export const setMonthRange = async (page: Page, startMonth: string, endMonth: string) => {
  const startMonthInput = page.locator('input[placeholder*="开始月份"]').first();
  if (!(await startMonthInput.isVisible())) return;
  await startMonthInput.click();
  await startMonthInput.fill(startMonth);

  const endMonthInput = page.locator('input[placeholder*="结束月份"]').first();
  await endMonthInput.click();
  await endMonthInput.fill(endMonth);
};

export async function expandSearchPanelIfNeeded(page: Page) {
  const expandLink = page.locator('.search-wrapper').getByText('展开', { exact: true });
  if ((await expandLink.count()) > 0 && (await expandLink.isVisible())) {
    await expandLink.click();
    await page.waitForTimeout(300);
  }
}

/** 验证筛选项可见 */
export async function verifySearchFieldsVisible(page: Page, fields: SearchFieldMeta[]) {
  await expandSearchPanelIfNeeded(page);
  await searchScope(page).first().waitFor({ state: 'visible', timeout: SEARCH_FIELD_TIMEOUT });
  for (const field of fields) {
    if (field.dateRange || DATE_RANGE_CATEGORIES.has(field.category)) {
      if (field.category === 'normalRangeMonthPicker') {
        await expect(page.locator('input[placeholder*="开始月份"]').first()).toBeVisible({
          timeout: SEARCH_FIELD_TIMEOUT,
        });
        await expect(page.locator('input[placeholder*="结束月份"]').first()).toBeVisible({
          timeout: SEARCH_FIELD_TIMEOUT,
        });
      } else {
        await expect(page.locator('input[placeholder*="开始日期"]').first()).toBeVisible({
          timeout: SEARCH_FIELD_TIMEOUT,
        });
        await expect(page.locator('input[placeholder*="结束日期"]').first()).toBeVisible({
          timeout: SEARCH_FIELD_TIMEOUT,
        });
      }
      continue;
    }

    if (SELECT_CATEGORIES.has(field.category)) {
      const placeholderText = buildSelectPlaceholder(field);
      const scope = searchScope(page);
      await expect(
        scope.getByRole('combobox', { name: field.ariaLabel }),
        `下拉「${field.ariaLabel}」（${placeholderText}）应可见`,
      ).toBeVisible({ timeout: SEARCH_FIELD_TIMEOUT });
      continue;
    }

    const locator = await resolveSearchFieldLocator(page, field);
    await expect(locator, `输入框「${field.ariaLabel}」应可见`).toBeVisible({
      timeout: SEARCH_FIELD_TIMEOUT,
    });
  }
}

export async function clickSelectField(page: Page, field: SearchFieldMeta) {
  return openSelectDropdown(page, field);
}

/** Element Plus 下拉面板 teleport 到 body，取最后一个可见面板 */
function activeSelectDropdown(page: Page) {
  return page.locator('.el-select-dropdown').last();
}

export async function countSelectOptions(page: Page, timeout = 8000): Promise<number> {
  const panel = activeSelectDropdown(page);
  try {
    await panel.waitFor({ state: 'visible', timeout });
  } catch {
    const roleOptions = page.getByRole('option');
    if ((await roleOptions.count()) > 0) {
      return roleOptions.filter({ hasNot: page.locator('[aria-disabled="true"]') }).count();
    }
    return 0;
  }
  const items = panel.locator('.el-select-dropdown__item:not(.is-disabled)');
  await items.first().waitFor({ state: 'visible', timeout }).catch(() => {});
  return items.count();
}

export async function closeSelectDropdown(page: Page) {
  await page.keyboard.press('Escape');
  await page.waitForTimeout(200);
}

export async function pickSelectOption(page: Page, index = 0) {
  const optionCount = await countSelectOptions(page);
  if (optionCount === 0) return -1;
  const panel = activeSelectDropdown(page);
  const options = panel.locator('.el-select-dropdown__item:not(.is-disabled)');
  const selectIndex = index < 0 || index >= optionCount ? Math.floor(Math.random() * optionCount) : index;
  await options.nth(selectIndex).click();
  await page.waitForTimeout(200);
  return selectIndex;
}

export const selectDropdownOption = async (
  page: Page,
  placeholderText: string,
  index: number = 0,
  ariaLabel?: string,
) => {
  const field: SearchFieldMeta = {
    placeholder: placeholderText,
    ariaLabel: ariaLabel || placeholderText.replace(/^请选择/, ''),
    category: 'normalSelect',
  };
  if (!(await openSelectDropdown(page, field))) return -1;
  return pickSelectOption(page, index);
};

export const selectRandomDropdownOption = async (
  page: Page,
  placeholderText: string,
  ariaLabel?: string,
) => selectDropdownOption(page, placeholderText, -1, ariaLabel);

export async function selectRandomDropdownIfVisible(
  page: Page,
  placeholderText: string,
  ariaLabel?: string,
) {
  const field: SearchFieldMeta = {
    placeholder: placeholderText,
    ariaLabel: ariaLabel || placeholderText.replace(/^请选择/, ''),
    category: 'normalSelect',
  };
  if (!(await openSelectDropdown(page, field))) {
    console.log(`下拉「${ariaLabel || placeholderText}」不可见，跳过`);
    return -1;
  }
  return pickSelectOption(page, -1);
}

export async function selectFieldRandomOption(page: Page, field: SearchFieldMeta) {
  if (!(await openSelectDropdown(page, field))) {
    console.log(`下拉「${field.ariaLabel}」不可见，跳过`);
    return -1;
  }
  return pickSelectOption(page, -1);
}

export const fillInput = async (
  page: Page,
  placeholderText: string,
  value: string,
  ariaLabel?: string,
) => {
  const input = await resolveFieldByPlaceholder(page, placeholderText, ariaLabel, false);
  await expect(input).toBeVisible({ timeout: SEARCH_FIELD_TIMEOUT });
  await input.fill(value);
};

export const fillRandomInput = async (
  page: Page,
  placeholderText: string,
  ariaLabel?: string,
): Promise<string | null> => {
  const input = await resolveFieldByPlaceholder(page, placeholderText, ariaLabel, false);
  if (!(await input.isVisible())) {
    console.log(`输入框「${ariaLabel || placeholderText}」不可见，跳过`);
    return null;
  }
  const randomString = Math.random().toString(36).substring(2, 10);
  await input.fill(randomString);
  return randomString;
};

export async function fillStaticSearchInputs(page: Page, fields: readonly SearchFieldMeta[]) {
  await expandSearchPanelIfNeeded(page);
  for (const field of fields) {
    if (field.dateRange || field.conditional || SELECT_CATEGORIES.has(field.category)) continue;
    await fillRandomInput(page, field.placeholder, field.ariaLabel);
  }
}

export async function selectStaticSearchDropdowns(page: Page, fields: readonly SearchFieldMeta[]) {
  await expandSearchPanelIfNeeded(page);
  for (const field of fields) {
    if (field.dateRange || field.conditional || !SELECT_CATEGORIES.has(field.category)) continue;
    await selectFieldRandomOption(page, field);
  }
}

export const clickSearchButton = async (page: Page, buttonText: string = '查询') => {
  await page.getByRole('button', { name: buttonText }).click();
};

async function assertListTableReady(page: Page, testName: string) {
  await page.locator('.hy-table table tbody').first().waitFor({ state: 'attached', timeout: 15000 });
  const rowCount = await page.locator('.hy-table table tbody tr').count();
  if (rowCount === 0) {
    console.log(`${testName} - 表格无数据，接口响应正常`);
  }
  return rowCount;
}

function parseResponseBody(testName: string, responseBody: unknown) {
  if (Array.isArray(responseBody) && responseBody.length > 0) {
    const firstItem = responseBody[0] as { rtnmsg?: string };
    if (firstItem?.rtnmsg === '接口不存在') {
      throw new Error(`${testName} - 接口返回错误: 接口不存在`);
    }
  }
}

export const verifySearchSuccess = async (
  page: Page,
  testName: string,
  apiKeyword: string,
) => {
  const responsePromise = page.waitForResponse(
    (response) =>
      response.url().includes(apiKeyword) &&
      ['GET', 'POST'].includes(response.request().method()),
    { timeout: API_RESPONSE_TIMEOUT },
  );

  await clickSearchButton(page);
  const response = await responsePromise;

  expect(response.status()).toBe(200);

  let responseBody: unknown = null;
  try {
    responseBody = await response.json();
  } catch {
    throw new Error(`${testName} - 接口响应非JSON格式`);
  }

  parseResponseBody(testName, responseBody);
  return assertListTableReady(page, testName);
};

export async function verifyReportSearchSuccess(
  page: Page,
  testName: string,
  apiKeyword?: string,
) {
  let response = null;
  if (apiKeyword) {
    const responsePromise = page
      .waitForResponse(
        (r) =>
          r.url().includes(apiKeyword) &&
          ['GET', 'POST'].includes(r.request().method()) &&
          r.status() === 200,
        { timeout: API_RESPONSE_TIMEOUT },
      )
      .catch(() => null);
    await clickSearchButton(page);
    response = await responsePromise;
    if (!response) {
      console.log(`${testName} - 未捕获接口 ${apiKeyword}，改验页面查询反馈`);
    }
  } else {
    await clickSearchButton(page);
  }

  await page
    .locator('.hy-table table, .table-title')
    .first()
    .waitFor({ state: 'visible', timeout: 15000 })
    .catch(async () => {
      await page.getByText('暂无数据').first().waitFor({ state: 'visible', timeout: 15000 });
    });

  if (response) {
    try {
      parseResponseBody(testName, await response.json());
    } catch {
      console.log(`${testName} - 接口响应非 JSON，页面已刷新`);
    }
  }

  return page.locator('.hy-table table tbody tr').count();
}

export async function verifyPaginationVisible(page: Page) {
  await expect(page.getByText(/共\s*\d+\s*条/)).toBeVisible({ timeout: SEARCH_FIELD_TIMEOUT });
  await expect(page.getByRole('button', { name: '下一页' })).toBeVisible();
}
