/**
 * 从 routes.ts + views/*.vue 提取页面交互元素清单
 * 与 src/components（SearchCondition/TableItem/TabButton 等）规则联合推导 placeholder
 *
 * 用法: node tests/scripts/extract-page-inventory.mjs
 * 输出: tests/pageMeta/page-inventory.json
 */
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const projectRoot = path.join(__dirname, '../..');
const viewsDir = path.join(projectRoot, 'src/views');
const componentsDir = path.join(projectRoot, 'src/components');
const routesFile = path.join(projectRoot, 'src/router/routes.ts');
const outFile = path.join(__dirname, '../pageMeta/page-inventory.json');

const SELECT_CATEGORIES = new Set([
  
  'normalSelect',
  'normalDate',
  'normalTimePicker',
  'normalCascader',
  'normalGroupSelect',
  'normalTreeSelect',
  'virtualizedNormalSelect',
]);
const DATE_CATEGORIES = new Set([
  'normalRangeDate',
  'normalRangeDate2',
  'normalRangeMonthPicker',
  'normalRangeDateTimePicker',
]);

/** 与 SearchCondition/index.vue 一致的 placeholder 规则 */
function buildPlaceholder(field) {
  if (field.placeholder) return field.placeholder;
  if (field.startPlaceholder) return field.startPlaceholder;
  const prefix = SELECT_CATEGORIES.has(field.category) ? '请选择' : '请输入';
  return `${prefix}${field.ariaLabel}`;
}

/** 从 fieldList 数组文本中拆出每个 `{ ... }` 项 */
function splitObjectItems(arrayContent) {
  const items = [];
  let depth = 0;
  let start = -1;
  for (let i = 0; i < arrayContent.length; i++) {
    const ch = arrayContent[i];
    if (ch === '{') {
      if (depth === 0) start = i;
      depth++;
    } else if (ch === '}') {
      depth--;
      if (depth === 0 && start >= 0) {
        items.push(arrayContent.slice(start, i + 1));
        start = -1;
      }
    }
  }
  return items;
}

function parseFieldObject(itemStr) {
  const ariaLabel = itemStr.match(/ariaLabel:\s*['"`]([^'"`]+)['"`]/)?.[1];
  if (!ariaLabel || ariaLabel.trim() === '') return null;

  const field = {
    ariaLabel,
    field: itemStr.match(/field:\s*['"`]([^'"`]+)['"`]/)?.[1] || '',
    category: itemStr.match(/category:\s*['"`]([^'"`]+)['"`]/)?.[1] || 'normalInput',
    placeholder: itemStr.match(/placeholder:\s*['"`]([^'"`]+)['"`]/)?.[1] || '',
    startPlaceholder: itemStr.match(/startPlaceholder:\s*['"`]([^'"`]+)['"`]/)?.[1] || '',
    endPlaceholder: itemStr.match(/endPlaceholder:\s*['"`]([^'"`]+)['"`]/)?.[1] || '',
  };
  const conditional = /showFlag\s*:|computed\s*\(\s*\(\)/.test(itemStr);

  return {
    ariaLabel: field.ariaLabel,
    field: field.field,
    category: field.category,
    componentType: mapCategoryToComponent(field.category),
    placeholder: buildPlaceholder(field),
    dateRange: DATE_CATEGORIES.has(field.category),
    conditional,
    locatorHint: field.startPlaceholder
      ? `input[placeholder*="${field.startPlaceholder}"]`
      : `input[placeholder*="${buildPlaceholder(field)}"]`,
    labelLocator: `text=${field.ariaLabel}`,
  };
}

function inferRowActionOverlay(label, script, template, components) {
  if (label === '删除' || label === '移除') return 'confirm';
  const usesLargePop = pageUsesLargePop(script, template, components);
  if (usesLargePop && (label === '修改' || label === '编辑' || label === '新增')) return 'inlinePanel';
  if (template.includes('el-drawer') && (label === '查看' || label === '审核')) return 'drawer';
  if (components.used.some((c) => c.tag === 'hy-view-item') && label === '查看') return 'drawer';
  return 'dialog';
}

function inferAddOverlay(components, template, script) {
  if (pageUsesLargePop(script, template, components)) return 'inlinePanel';
  if (template.includes('el-drawer')) return 'drawer';
  return 'dialog';
}

function pageUsesLargePop(script, template, components) {
  if (components.used.some((c) => c.tag === 'hy-large-pop')) return true;
  return /hy-large-pop|large-pop|popup-model|PopupModel|largePop/i.test(`${script}\n${template}`);
}

function collectViewContent(viewPath) {
  const fullPath = path.join(projectRoot, viewPath);
  if (!fs.existsSync(fullPath)) return { script: '', template: '', extra: '' };
  const content = fs.readFileSync(fullPath, 'utf8');
  const scriptMatch = content.match(/<script[^>]*>([\s\S]*?)<\/script>/);
  const templateMatch = content.match(/<template>([\s\S]*?)<\/template>/);
  let extra = '';
  const viewDir = path.dirname(fullPath);
  if (fs.existsSync(viewDir)) {
    const stack = [viewDir];
    while (stack.length) {
      const dir = stack.pop();
      for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
        const abs = path.join(dir, entry.name);
        if (entry.isDirectory()) stack.push(abs);
        else if (entry.name.endsWith('.vue') && abs !== fullPath) {
          extra += fs.readFileSync(abs, 'utf8');
        }
      }
    }
  }
  return {
    script: scriptMatch ? scriptMatch[1] : '',
    template: templateMatch ? templateMatch[1] : '',
    extra,
  };
}

function parseFieldListBlock(script, blockName) {
  const fields = [];
  let block = '';
  let isComputed = false;

  let scoped = script;
  if (blockName) {
    const reactiveRe = new RegExp(
      `${blockName}\\s*=\\s*reactive\\(\\s*\\{([\\s\\S]*?)\\n\\}\\);`,
    );
    const reactiveMatch = script.match(reactiveRe);
    if (reactiveMatch) {
      scoped = reactiveMatch[1];
    } else {
      const plainRe = new RegExp(`${blockName}\\s*=\\s*\\{([\\s\\S]*?)\\n\\};`);
      const plainMatch = script.match(plainRe);
      if (plainMatch) scoped = plainMatch[1];
    }
  }

  const patterns = [
    { re: /fieldList:\s*computed\s*\(\s*\(\)\s*=>\s*\[([\s\S]*?)\]\s*\)/m, computed: true },
    {
      re: /fieldList:\s*computed\s*\(\s*\(\)\s*=>\s*\{[\s\S]*?return\s*\[([\s\S]*?)\]\s*\n\s*\}/m,
      computed: true,
    },
    { re: /fieldList:\s*\[([\s\S]*?)\]/m, computed: false },
    { re: /fieldList:\s*markRaw\s*\(\s*\[([\s\S]*?)\]\s*\)/m, computed: false },
  ];

  for (const { re, computed } of patterns) {
    const m = scoped.match(re);
    if (m) {
      block = m[1];
      isComputed = computed;
      break;
    }
  }
  if (!block) return { fields: [], isComputed: false };

  // 去掉行注释，避免 // { ariaLabel: 'xxx' } 被误解析为有效筛选项
  block = block
    .split('\n')
    .map((line) => {
      const idx = line.indexOf('//');
      return idx >= 0 ? line.slice(0, idx) : line;
    })
    .join('\n');

  const spreadRe =
    /\.\.\.\s*\(\s*\w+\s*\?\s*\[\{\s*ariaLabel:\s*['"`]([^'"`]+)['"`][\s\S]*?category:\s*['"`]([^'"`]+)['"`]/g;
  let spreadMatch;
  const spreadFields = [];
  while ((spreadMatch = spreadRe.exec(block)) !== null) {
    spreadFields.push({
      ariaLabel: spreadMatch[1],
      category: spreadMatch[2],
      conditional: true,
      dependsOn: '见源码 computed 条件',
    });
  }

  for (const itemStr of splitObjectItems(block)) {
    const parsed = parseFieldObject(itemStr);
    if (!parsed) continue;
    fields.push(parsed);
  }
  for (const sf of spreadFields) {
    const existing = fields.find((f) => f.ariaLabel === sf.ariaLabel);
    if (existing) {
      existing.conditional = true;
      existing.dependsOn = sf.dependsOn;
      continue;
    }
    const field = { ariaLabel: sf.ariaLabel, category: sf.category, placeholder: '' };
      fields.push({
        ariaLabel: sf.ariaLabel,
        field: '',
        category: sf.category,
        componentType: mapCategoryToComponent(sf.category),
        placeholder: buildPlaceholder(field),
        dateRange: false,
        conditional: true,
        dependsOn: sf.dependsOn,
        locatorHint: `input[placeholder*="${buildPlaceholder(field)}"]`,
        labelLocator: `text=${field.ariaLabel}`,
      });
  }
  return { fields, isComputed };
}

function mapCategoryToComponent(category) {
  const map = {
    normalInput: 'el-input',
    normalSelect: 'el-select',
    normalGroupSelect: 'el-select-group',
    normalRangeDate: 'el-date-picker(daterange)',
    normalRangeDate2: 'el-date-picker(daterange)',
    normalRangeMonthPicker: 'el-date-picker(monthrange)',
    normalTextArea: 'el-input(textarea)',
    normalCascader: 'el-cascader',
    normalTreeSelect: 'el-tree-select',
  };
  return map[category] || category;
}

function parseColumns(script) {
  const columns = [];
  const m = script.match(/columns:\s*\[([\s\S]*?)\],\s*\n\s*(?:selectData|options|formModel)/m);
  if (!m) return columns;

  const labelRe = /label:\s*['"`]([^'"`]+)['"`]/g;
  const buttonRe = /name:\s*['"`]([^'"`]+)['"`]/g;
  let lm;
  while ((lm = labelRe.exec(m[1])) !== null) {
    const before = m[1].slice(Math.max(0, lm.index - 100), lm.index);
    if (/type:\s*['"`]index['"`]/.test(before) && lm[1] === '序号') continue;
    if (lm[1] !== '操作') columns.push({ label: lm[1], type: 'column' });
  }
  const opBlock = m[1].match(/label:\s*['"`]操作['"`][\s\S]*?buttons:\s*\[([\s\S]*?)\]/);
  if (opBlock) {
    let bm;
    while ((bm = buttonRe.exec(opBlock[1])) !== null) {
      columns.push({ label: bm[1], type: 'rowAction', event: 'command', overlayType: 'dialog' });
    }
  }
  const slotOp = /slot:\s*['"`]buttonsSlot['"`]/.test(m[1]);
  if (slotOp && !columns.some((c) => c.type === 'rowAction')) {
    columns.push({ label: '操作(插槽)', type: 'rowAction', event: 'command' });
  }
  const typeSelection = /type:\s*['"`]selection['"`]/.test(m[1]);
  if (typeSelection) columns.unshift({ label: '选择', type: 'selection' });
  const typeIndex = /type:\s*['"`]index['"`]/.test(m[1]);
  if (typeIndex) columns.unshift({ label: '序号', type: 'index' });

  return columns;
}

function parseToolbar(script, template) {
  const titles = [];
  const m = script.match(/functionTabLists\s*=\s*\[([\s\S]*?)\]/m);
  if (m) {
    for (const itemStr of splitObjectItems(m[1])) {
      const title = itemStr.match(/title:\s*['"`]([^'"`]+)['"`]/)?.[1];
      if (!title) continue;
      if (/show:\s*false|showFlag:\s*false|isShow:\s*false|visible:\s*false/.test(itemStr)) continue;
      titles.push(title);
    }
  }
  return [...new Set(titles)];
}

function parseApis(script) {
  const apis = [];
  const listRe = /url:\s*['"`]([^'"`]+)['"`]/g;
  let m;
  while ((m = listRe.exec(script)) !== null) {
    if (!apis.includes(m[1])) apis.push(m[1]);
  }
  const reportRe = /VIP_REPORT_[A-Z0-9_]+/g;
  let rm;
  while ((rm = reportRe.exec(script)) !== null) {
    if (!apis.includes(rm[0])) apis.push(rm[0]);
  }
  return apis;
}

function parseTemplateComponents(template) {
  const used = [];
  const map = {
    'hy-search-condition': 'SearchCondition',
    'hy-table': 'TableItem',
    'hy-tab-button': 'TabButton',
    'hy-large-pop': 'LargePop',
    'hy-view-item': 'ViewItem',
    'hy-small-pop': 'SmallPop',
    'hy-tree-item': 'TreeItem',
    'hy-form': 'FormItems',
    'hy-pop-search': 'PopSearch',
    'login-item': 'LoginItem',
  };
  for (const [tag, comp] of Object.entries(map)) {
    if (template.includes(tag)) used.push({ tag, component: comp });
  }
  const events = [];
  if (/@search/.test(template)) events.push({ name: 'search', source: 'hy-search-condition', action: 'click查询' });
  if (/@reset/.test(template)) events.push({ name: 'reset', source: 'hy-search-condition', action: 'click重置' });
  if (/@command/.test(template)) events.push({ name: 'command', source: 'hy-table', action: '行操作按钮' });
  if (/@click="handleCommand"/.test(template) || /@click='handleCommand'/.test(template)) {
    events.push({ name: 'toolbarClick', source: 'hy-tab-button', action: '工具栏点击' });
  }
  if (/\.table-title/.test(template)) events.push({ name: 'tableTitle', source: 'page', action: '报表标题区域' });
  return { used, events };
}

function parseRoutes() {
  const content = fs.readFileSync(routesFile, 'utf8');
  const routes = [];
  const re =
    /\{\s*path:\s*['"`]([^'"`]+)['"`],\s*name:\s*['"`]([^'"`]+)['"`],\s*component:\s*\(\)\s*=>\s*import\(['"`](@\/views\/[^'"`]+)['"`]\)\s*\}(?:\s*,\s*\/\/\s*([^\n]+))?/g;
  let m;
  while ((m = re.exec(content)) !== null) {
    routes.push({
      path: m[1],
      name: m[2],
      viewImport: m[3],
      viewPath: m[3].replace('@/', 'src/').replace(/\.vue$/, '') + '.vue',
      moduleName: (m[4] || '').trim(),
    });
  }
  return routes;
}

function classifyPage(inventory) {
  const { components, apis, dialog, table, route, viewPath } = inventory;
  const tags = components.used.map((c) => c.tag);
  if (apis.some((a) => a.includes('VIP_REPORT'))) return 'A-report';
  if (tags.includes('hy-tree-item') && !tags.includes('hy-table')) return 'D-tree';
  if (/Appeal|申诉/i.test(route) || /Appeal/i.test(viewPath)) return 'C-appeal';
  if (dialog.fields.length >= 8 && /audit|审核|申诉/i.test(JSON.stringify(dialog.fields))) {
    return 'C-appeal';
  }
  return 'B-crud';
}

function extractPage(viewPath, route) {
  const fullPath = path.join(projectRoot, viewPath);
  if (!fs.existsSync(fullPath)) {
    return { ...route, error: 'file_not_found' };
  }
  const { script, template, extra } = collectViewContent(viewPath);
  const mergedTemplate = template + extra;
  const mergedScript = script + extra;

  const search = parseFieldListBlock(script, 'searchOption');
  const form = parseFieldListBlock(script, 'formData');
  const columns = parseColumns(script);
  const toolbar = parseToolbar(script, mergedTemplate);
  const apis = parseApis(script);
  const components = parseTemplateComponents(mergedTemplate);

  const rowActions = columns
    .filter((c) => c.type === 'rowAction')
    .map((c) => ({
      ...c,
      overlayType: inferRowActionOverlay(c.label, mergedScript, mergedTemplate, components),
    }));

  const tableTitleMatch = script.match(/tableTitle|PAGE_TITLE|table-title|\.table-title/);
  const dynamicColumns = /tableColumns\s*=\s*computed|columns:\s*computed/.test(script);
  const conditionalSearch = search.isComputed || /fieldList:\s*computed/.test(script);

  const inventory = {
    route: route.path,
    routeName: route.name,
    viewPath: route.viewPath,
    pageTitle: route.moduleName,
    pageType: null,
    components,
    search: {
      fields: search.fields,
      buttons: ['查询', '重置'],
      isComputed: search.isComputed,
      warnings: conditionalSearch ? ['fieldList 为 computed，存在条件显示字段，需人工补充依赖关系'] : [],
    },
    table: {
      columns,
      rowActions,
      hasPagination: /showPagination:\s*true/.test(script),
    },
    toolbar: {
      buttons: toolbar,
    },
    dialog: {
      fields: form.fields,
      trigger: toolbar.includes('新增') ? '新增' : null,
    },
    apis,
    flags: {
      dynamicColumns,
      conditionalSearch,
      isReport: apis.some((a) => String(a).includes('VIP_REPORT')),
      addOverlayType: inferAddOverlay(components, mergedTemplate, mergedScript),
      hasLargePop: pageUsesLargePop(mergedScript, mergedTemplate, components),
    },
    suggestedTests: [],
  };

  inventory.pageType = classifyPage(inventory);
  inventory.suggestedTests = buildSuggestedTests(inventory);
  return inventory;
}

function buildSuggestedTests(inv) {
  const tests = ['页面加载', '核心区域可见'];
  if (inv.table.columns.length) tests.push('表头列校验');
  if (inv.search.fields.length) {
    tests.push('筛选项可见');
    tests.push('查询按钮点击');
    inv.search.fields.forEach((f) => {
      if (f.category.includes('Input')) tests.push(`输入:${f.ariaLabel}`);
      if (SELECT_CATEGORIES.has(f.category)) tests.push(`下拉:${f.ariaLabel}`);
      if (f.dateRange) tests.push(`日期范围:${f.ariaLabel}`);
    });
  }
  if (inv.flags.isReport) tests.push('报表查询接口响应');
  if (inv.toolbar.buttons.includes('新增')) tests.push('新增弹窗打开');
  inv.table.rowActions.slice(0, 2).forEach((a) => tests.push(`行操作:${a.label}`));
  if (inv.flags.dynamicColumns) tests.push('【需拆分】动态表头切换');
  if (inv.flags.conditionalSearch) tests.push('【需拆分】条件联动筛选');
  return tests;
}

function loadComponentRegistry() {
  const indexFile = path.join(componentsDir, 'index.ts');
  const content = fs.readFileSync(indexFile, 'utf8');
  const registry = {};
  const re = /import\s+(\w+)\s+from\s+'\.\/([^/]+)\/index\.vue'\s*\/\/\s*(.+)/g;
  let m;
  while ((m = re.exec(content)) !== null) {
    registry[`hy-${m[2].replace(/([A-Z])/g, '-$1').toLowerCase().replace(/^-/, '')}`] = {
      name: m[1],
      comment: m[3].trim(),
      path: `src/components/${m[2]}/index.vue`,
    };
  }
  return registry;
}

// --- main ---
const routes = parseRoutes();
const componentRegistry = loadComponentRegistry();
const pages = routes.map((route) => extractPage(route.viewPath, route));

const summary = {
  generatedAt: new Date().toISOString(),
  totalPages: pages.length,
  byType: {},
  warnings: [],
};
const warningMap = new Map();
for (const p of pages) {
  summary.byType[p.pageType] = (summary.byType[p.pageType] || 0) + 1;
  if (p.flags?.conditionalSearch || p.search?.warnings?.length) {
    const entry = warningMap.get(p.route) || { route: p.route, types: [] };
    if (p.flags?.conditionalSearch && !entry.types.includes('conditionalSearch')) {
      entry.types.push('conditionalSearch');
    }
    if (p.search?.warnings?.length) entry.types.push(...p.search.warnings);
    warningMap.set(p.route, entry);
  }
}
summary.warnings = [...warningMap.values()];

const output = {
  meta: {
    description: '页面交互元素清单 - 由 extract-page-inventory.mjs 从 views + components 规则生成',
    componentRegistry,
    placeholderRule: "SearchCondition: 请+选择/输入+ariaLabel；自定义 placeholder 优先",
  },
  summary,
  pages,
};

fs.mkdirSync(path.dirname(outFile), { recursive: true });
fs.writeFileSync(outFile, JSON.stringify(output, null, 2), 'utf8');
console.log(`Extracted ${pages.length} pages -> ${outFile}`);
console.log('By type:', summary.byType);
console.log('Warnings:', summary.warnings.length);
