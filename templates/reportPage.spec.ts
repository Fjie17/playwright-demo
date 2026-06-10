/**
 * 类型 A：报表统计页模板（手工参考，不参与执行）
 */
import { test, expect } from '@playwright/test';
import { gotoPage } from '../utils/navigationUtils';
import { verifyTableColumns } from '../utils/crudUtils';
import { DEFAULT_DATE_RANGE, DEFAULT_MONTH_RANGE } from '../utils/constants';
import {
  setDateRange,
  setMonthRange,
  selectRandomDropdownOption,
  fillRandomInput,
  verifySearchSuccess,
  verifySearchFieldsVisible,
  verifyPaginationVisible,
} from '../utils/searchUtils';

const PAGE_PATH = '/xxxStatistics';
const MODULE_NAME = 'xxx统计';
const TC_PREFIX = 'XXX';
const PAGE_TITLE = 'xxx统计';
const DATE_FILTER_TYPE: 'date' | 'month' | 'none' = 'date';

const SEARCH_CONFIG = {
  dropdownPlaceholders: ['请选择xxx'],
  inputPlaceholders: ['请输入zzz'],
  apiKeyword: 'VIP_REPORT_XXX',
};

const TABLE_COLUMNS = ['字段1', '字段2'];
const STATIC_SEARCH_FIELDS = [
  { placeholder: '请选择xxx', category: 'normalSelect', ariaLabel: 'xxx', dateRange: false },
] as const;

test.beforeEach(async ({ page }) => {
  await gotoPage(page, PAGE_PATH);
});

test.describe(`${MODULE_NAME}模块`, () => {
  test(`TC-${TC_PREFIX}-001: 页面基础验证 - 表头与标题`, async ({ page }) => {
    await verifyTableColumns(page, TABLE_COLUMNS);
    await expect(page.locator('.table-title')).toContainText(PAGE_TITLE);
  });

  test(`TC-${TC_PREFIX}-002: 筛选条件测试 - 筛选项可见`, async ({ page }) => {
    await verifySearchFieldsVisible(page, STATIC_SEARCH_FIELDS);
  });

  test(`TC-${TC_PREFIX}-003: 分页组件 - 可见`, async ({ page }) => {
    await verifyPaginationVisible(page);
  });

  test(`TC-${TC_PREFIX}-004: 搜索功能测试 - 默认/时间范围查询`, async ({ page }) => {
    if (DATE_FILTER_TYPE === 'date') {
      await setDateRange(page, DEFAULT_DATE_RANGE.start, DEFAULT_DATE_RANGE.end);
    } else if (DATE_FILTER_TYPE === 'month') {
      await setMonthRange(page, DEFAULT_MONTH_RANGE.start, DEFAULT_MONTH_RANGE.end);
    }
    await verifySearchSuccess(page, `TC-${TC_PREFIX}`, SEARCH_CONFIG.apiKeyword);
  });
});
