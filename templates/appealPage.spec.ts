/**
 * 类型 C：申诉/审批页模板（手工参考，不参与执行）
 *
 * 【用例策略】禁止使用 test.skip；无数据/无按钮时用 expect 明确失败，或删除对应用例。
 */
import { test, expect } from '@playwright/test';
import { gotoPage } from '../utils/navigationUtils';
import {
  verifyListQuery,
  verifyTableColumns,
  closeDialog,
} from '../utils/crudUtils';
import {
  openFirstAppealDetail,
  verifyAppealReadonlyFields,
  verifyImagePreviewArea,
} from '../utils/appealUtils';
import { selectRandomDropdownOption, fillRandomInput, setDateRange, clickSelectField, countSelectOptions, closeSelectDropdown } from '../utils/searchUtils';
import { DEFAULT_DATE_RANGE } from '../utils/constants';

const PAGE_PATH = '/licensePlateAppeal';
const MODULE_NAME = '车牌号申诉';
const TC_PREFIX = 'LPA';

const SEARCH_CONFIG = {
  dropdownPlaceholders: ['请选择审核状态'],
  inputPlaceholders: ['请输入会员姓名', '请输入会员编码'],
  dateRange: true,
  dateStartPlaceholder: '开始时间',
  dateEndPlaceholder: '结束时间',
  apiKeyword: '/pvvip/licensePlateAppeal/listPage',
};

// 仅数据列；不含「序号」「选择」「操作」
const TABLE_COLUMNS = ['会员姓名', '会员编码', '申诉车牌号', '审核状态'];
const DETAIL_READONLY_FIELDS = [
  '申请人会员姓名',
  '会员编码',
  '申诉车牌号',
  '申诉原因',
  '原绑定会员姓名',
];
const ROW_VIEW_ACTION = '查看';
const ROW_AUDIT_ACTION = '审核';

const STATIC_DROPDOWN_FIELDS = [
  { placeholder: '请选择审核状态', category: 'normalSelect', ariaLabel: '审核状态' },
] as const;

test.beforeEach(async ({ page }) => {
  await gotoPage(page, PAGE_PATH);
});

test.describe(`${MODULE_NAME}模块`, () => {
  test(`TC-${TC_PREFIX}-001: 页面基础验证 - 表头与列表加载`, async ({ page }) => {
    await verifyTableColumns(page, TABLE_COLUMNS);
    await verifyListQuery(page, `TC-${TC_PREFIX}-001`, SEARCH_CONFIG.apiKeyword);
  });

  test(`TC-${TC_PREFIX}-002: 筛选条件测试 - 审核状态下拉框`, async ({ page }) => {
    expect(STATIC_DROPDOWN_FIELDS.length, '无下拉框时请删除本用例').toBeGreaterThan(0);
    for (const field of STATIC_DROPDOWN_FIELDS) {
      const opened = await clickSelectField(page, field);
      if (!opened) continue;
      const optionCount = await countSelectOptions(page);
      expect(optionCount, `下拉「${field.ariaLabel}」应有选项`).toBeGreaterThan(0);
      await closeSelectDropdown(page);
    }
  });

  test(`TC-${TC_PREFIX}-003: 筛选条件测试 - 输入框可输入`, async ({ page }) => {
    expect(SEARCH_CONFIG.inputPlaceholders.length, '无输入框时请删除本用例').toBeGreaterThan(0);
    for (const placeholder of SEARCH_CONFIG.inputPlaceholders) {
      const input = page.getByPlaceholder(placeholder, { exact: false });
      await input.fill('测试');
    }
  });

  test(`TC-${TC_PREFIX}-004: 搜索功能测试 - 按审核状态搜索`, async ({ page }) => {
    expect(SEARCH_CONFIG.dropdownPlaceholders.length, '无下拉框时请删除本用例').toBeGreaterThan(0);
    await selectRandomDropdownOption(page, SEARCH_CONFIG.dropdownPlaceholders[0]);
    await verifyListQuery(page, `TC-${TC_PREFIX}-004`, SEARCH_CONFIG.apiKeyword);
  });

  test(`TC-${TC_PREFIX}-005: 搜索功能测试 - 组合条件搜索`, async ({ page }) => {
    if (SEARCH_CONFIG.dateRange) {
      await setDateRange(page, DEFAULT_DATE_RANGE.start, DEFAULT_DATE_RANGE.end);
    }
    for (const ph of SEARCH_CONFIG.dropdownPlaceholders) await selectRandomDropdownOption(page, ph);
    for (const ph of SEARCH_CONFIG.inputPlaceholders) await fillRandomInput(page, ph);
    await verifyListQuery(page, `TC-${TC_PREFIX}-005`, SEARCH_CONFIG.apiKeyword);
  });

  test(`TC-${TC_PREFIX}-006: 详情测试 - 查看首条申诉记录`, async ({ page }) => {
    const rowCount = await page.locator('.hy-table table tbody tr').count();
    expect(rowCount, '表格需至少一行申诉数据').toBeGreaterThan(0);
    await openFirstAppealDetail(page, ROW_VIEW_ACTION);
    await verifyAppealReadonlyFields(page, DETAIL_READONLY_FIELDS);
    await verifyImagePreviewArea(page);
    await closeDialog(page);
  });

  test(`TC-${TC_PREFIX}-007: 审批测试 - 审核弹窗字段完整`, async ({ page }) => {
    const rowCount = await page.locator('.hy-table table tbody tr').count();
    expect(rowCount, '表格需至少一行待审核数据').toBeGreaterThan(0);
    const auditButton = page
      .locator('.hy-table table tbody tr')
      .first()
      .getByRole('button', { name: ROW_AUDIT_ACTION });
    await expect(auditButton, '首行应显示审核按钮').toBeVisible();
    await auditButton.click();
    await verifyAppealReadonlyFields(page, [...DETAIL_READONLY_FIELDS, '审核状态', '审核结果备注']);
    await closeDialog(page);
  });
});
