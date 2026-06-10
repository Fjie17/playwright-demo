/**
 * 类型 B：CRUD 管理页模板（手工参考，不参与执行）
 *
 * 【用例策略】L0 可见性 → L1 查询 → L2 操作；禁止 test.skip。
 */
import { test, expect } from '@playwright/test';
import { gotoPage } from '../utils/navigationUtils';
import {
  verifyListQuery,
  verifyTableColumns,
  verifyToolbarButtonsVisible,
  verifyFirstRowActionsVisible,
  clickToolbarButton,
  verifyOverlayOpen,
  closeOverlay,
  clickFirstRowAction,
  clickDeleteWithConfirmDismiss,
  verifyAddCancelCloses,
  searchByDropdown,
  searchByInput,
  type OverlayType,
} from '../utils/crudUtils';
import {
  selectRandomDropdownOption,
  fillRandomInput,
  setDateRange,
  clickSelectField,
  countSelectOptions,
  closeSelectDropdown,
  resolveSearchFieldLocator,
  verifySearchFieldsVisible,
  verifyPaginationVisible,
} from '../utils/searchUtils';
import { DEFAULT_DATE_RANGE } from '../utils/constants';

const PAGE_PATH = '/xxxManage';
const MODULE_NAME = 'xxx管理';
const TC_PREFIX = 'XM';

const SEARCH_CONFIG = {
  dropdownPlaceholders: ['请选择xxx'],
  inputPlaceholders: ['请输入xxx'],
  dateRange: false,
  apiKeyword: '/pvvip/xxx/listPage',
};

const TABLE_COLUMNS = ['字段1', '字段2'];
const TOOLBAR_BUTTONS = ['新增', '导出'];
const ROW_ACTION_LABELS = ['查看', '修改'];
const ADD_DIALOG_TITLE = '新增xxx';
const ADD_FORM_FIELDS = ['字段A', '字段B'];
const ADD_OVERLAY_TYPE = 'dialog' as OverlayType;
const STATIC_SEARCH_FIELDS = [
  { placeholder: '请选择xxx', category: 'normalSelect', ariaLabel: 'xxx', dateRange: false },
  { placeholder: '请输入xxx', category: 'normalInput', ariaLabel: 'xxx', dateRange: false },
] as const;

const SEARCH_SELECT_CATEGORIES = new Set([
  'normalSelect', 'normalGroupSelect', 'normalTreeSelect',
  'virtualizedNormalSelect', 'normalCascader', 'normalDate', 'normalTimePicker',
]);

test.beforeEach(async ({ page }) => {
  await gotoPage(page, PAGE_PATH);
});

test.describe(`${MODULE_NAME}模块`, () => {
  test(`TC-${TC_PREFIX}-001: 页面基础验证 - 页面加载与表头正确`, async ({ page }) => {
    await expect(page.locator('.hy-table')).toBeVisible();
    await verifyTableColumns(page, TABLE_COLUMNS);
  });

  test(`TC-${TC_PREFIX}-002: 列表查询 - 默认加载`, async ({ page }) => {
    await verifyListQuery(page, `TC-${TC_PREFIX}`, SEARCH_CONFIG.apiKeyword);
  });

  test(`TC-${TC_PREFIX}-003: 筛选条件测试 - 筛选项可见`, async ({ page }) => {
    await verifySearchFieldsVisible(page, STATIC_SEARCH_FIELDS);
  });

  test(`TC-${TC_PREFIX}-004: 筛选条件测试 - 下拉框有数据`, async ({ page }) => {
    for (const field of STATIC_SEARCH_FIELDS.filter((f) => SEARCH_SELECT_CATEGORIES.has(f.category))) {
      const opened = await clickSelectField(page, field);
      if (!opened) continue;
      const optionCount = await countSelectOptions(page);
      expect(optionCount, `下拉「${field.ariaLabel}」应有选项`).toBeGreaterThan(0);
      await closeSelectDropdown(page);
    }
  });

  test(`TC-${TC_PREFIX}-005: 筛选条件测试 - 输入框可输入`, async ({ page }) => {
    for (const field of STATIC_SEARCH_FIELDS.filter((f) => !SEARCH_SELECT_CATEGORIES.has(f.category) && !f.dateRange)) {
      const input = await resolveSearchFieldLocator(page, field);
      if (!(await input.isVisible())) continue;
      await input.fill('测试');
      expect(await input.inputValue()).toBe('测试');
    }
  });

  test(`TC-${TC_PREFIX}-006: 分页组件 - 可见`, async ({ page }) => {
    await verifyPaginationVisible(page);
  });

  test(`TC-${TC_PREFIX}-007: 操作按钮 - 工具栏按钮可见`, async ({ page }) => {
    await verifyToolbarButtonsVisible(page, TOOLBAR_BUTTONS);
  });

  test(`TC-${TC_PREFIX}-008: 数据表格 - 首行操作按钮可见`, async ({ page }) => {
    await verifyFirstRowActionsVisible(page, ROW_ACTION_LABELS);
  });

  test(`TC-${TC_PREFIX}-009: 搜索功能测试 - 单输入框搜索`, async ({ page }) => {
    await searchByInput(page, SEARCH_CONFIG.inputPlaceholders[0]);
    await verifyListQuery(page, `TC-${TC_PREFIX}`, SEARCH_CONFIG.apiKeyword);
  });

  test(`TC-${TC_PREFIX}-010: 操作测试 - 新增面板打开`, async ({ page }) => {
    await clickToolbarButton(page, '新增');
    await verifyOverlayOpen(page, { title: ADD_DIALOG_TITLE, overlayType: ADD_OVERLAY_TYPE });
    await closeOverlay(page, ADD_OVERLAY_TYPE);
  });

  test(`TC-${TC_PREFIX}-011: 操作测试 - 首行修改打开面板`, async ({ page }) => {
    const rowCount = await page.locator('.hy-table table tbody tr').count();
    expect(rowCount).toBeGreaterThan(0);
    await clickFirstRowAction(page, '修改');
    await verifyOverlayOpen(page, { overlayType: 'dialog' });
    await closeOverlay(page, 'dialog');
  });

  test(`TC-${TC_PREFIX}-012: 操作测试 - 删除弹出确认框`, async ({ page }) => {
    const rowCount = await page.locator('.hy-table table tbody tr').count();
    expect(rowCount).toBeGreaterThan(0);
    await clickDeleteWithConfirmDismiss(page, '删除');
  });
});
