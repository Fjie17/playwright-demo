/**
 * 类型 D：特殊复杂页模板（手工参考，不参与执行）
 *
 * 【用例策略】禁止使用 test.skip。
 * - 按 PAGE_TYPE 只保留适用的 test 块（tree / tabs / form 三选一）。
 * - 不适用的整段 test 请删除，勿用 skip。
 */
import { test, expect } from '@playwright/test';
import { gotoPage } from '../utils/navigationUtils';
import {
  verifyTreeVisible,
  clickTreeNode,
  verifyTabsSwitchable,
  openTreePageDialog,
  verifyFormFields,
} from '../utils/complexUtils';
import { verifyListQuery, verifyTableColumns, closeDialog } from '../utils/crudUtils';

const PAGE_PATH = '/menuManage';
const MODULE_NAME = '菜单管理';
const TC_PREFIX = 'MM';

/** tree | tabs | form — 页面主要交互类型（仅保留与类型匹配的用例） */
const PAGE_TYPE: 'tree' | 'tabs' | 'form' = 'tree';

const SEARCH_CONFIG = {
  apiKeyword: '/pvvip/menu/listPage',
};

const TREE_ROOT_NODE = '会员系统';
const TAB_NAMES = ['Tab1', 'Tab2'];
const TABLE_COLUMNS: string[] = [];
const FORM_FIELDS = ['菜单名称', '菜单URL', '菜单类型'];
const ADD_BUTTON_TEXT = '新增';
const ADD_DIALOG_TITLE = '新增菜单';

test.beforeEach(async ({ page }) => {
  await gotoPage(page, PAGE_PATH);
});

test.describe(`${MODULE_NAME}模块`, () => {
  test(`TC-${TC_PREFIX}-001: 页面基础验证 - 核心组件渲染`, async ({ page }) => {
    if (PAGE_TYPE === 'tree') {
      await verifyTreeVisible(page);
      return;
    }
    if (PAGE_TYPE === 'tabs') {
      for (const tabName of TAB_NAMES) {
        await expect(page.getByRole('tab', { name: tabName })).toBeVisible();
      }
      return;
    }
    await expect(page.locator('.hy-table, .el-form').first()).toBeVisible();
  });

  test(`TC-${TC_PREFIX}-002: 树形交互 - 点击根节点`, async ({ page }) => {
    expect(PAGE_TYPE, '非 tree 页面请删除本用例').toBe('tree');
    await clickTreeNode(page, TREE_ROOT_NODE);
    await page.waitForLoadState('networkidle');
  });

  test(`TC-${TC_PREFIX}-003: Tab 切换 - 各 Tab 可正常切换`, async ({ page }) => {
    expect(PAGE_TYPE, '非 tabs 页面请删除本用例').toBe('tabs');
    await verifyTabsSwitchable(page, TAB_NAMES);
  });

  test(`TC-${TC_PREFIX}-004: 表格验证 - 表头正确`, async ({ page }) => {
    expect(TABLE_COLUMNS.length, '无表格列时请删除本用例').toBeGreaterThan(0);
    await verifyTableColumns(page, TABLE_COLUMNS);
  });

  test(`TC-${TC_PREFIX}-005: 数据加载 - 列表/树接口正常`, async ({ page }) => {
    expect(SEARCH_CONFIG.apiKeyword, '须配置 API').toBeTruthy();
    if (PAGE_TYPE === 'tree') {
      await clickTreeNode(page, TREE_ROOT_NODE);
    }
    await verifyListQuery(page, `TC-${TC_PREFIX}-005`, SEARCH_CONFIG.apiKeyword);
  });

  test(`TC-${TC_PREFIX}-006: 表单操作 - 新增弹窗字段完整`, async ({ page }) => {
    expect(FORM_FIELDS.length, '无表单字段时请删除本用例').toBeGreaterThan(0);
    if (PAGE_TYPE === 'tree') {
      await openTreePageDialog(page, ADD_BUTTON_TEXT, ADD_DIALOG_TITLE);
    } else {
      await page.getByRole('button', { name: ADD_BUTTON_TEXT }).click();
    }
    await verifyFormFields(page, FORM_FIELDS);
    await closeDialog(page);
  });

  test(`TC-${TC_PREFIX}-007: 表单操作 - 编辑首条记录`, async ({ page }) => {
    expect(FORM_FIELDS.length, '无表单字段时请删除本用例').toBeGreaterThan(0);
    const rowCount = await page.locator('.hy-table table tbody tr').count();
    expect(rowCount, '表格需至少一行数据').toBeGreaterThan(0);
    const editButton = page
      .locator('.hy-table table tbody tr')
      .first()
      .getByRole('button', { name: '修改' });
    await expect(editButton, '首行应显示修改按钮').toBeVisible();
    await editButton.click();
    await verifyFormFields(page, FORM_FIELDS);
    await closeDialog(page);
  });
});
