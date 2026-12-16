/**
 * drender-skill 的 HTML 组件（自定义元素）
 *
 *   <dr-sql>     证据卡：可视化 / 数据 / SQL 按需组合 + 底部可选备注
 *   <dr-chart>   独立 AntV G2 图表卡
 *   <dr-table>   可排序数据表卡
 *   <dr-triage>  数据排查图（缩进推理流 + 可自定义的节点详情模板）
 *   <dr-testmap> 数据测试用例图（XMind 风格思维导图）
 *
 * 每个元素内部放一段 <script type="application/json"> 配置；运行时负责水合。
 */
import { escapeHtml, formatValue } from './format.js';
import { highlightSql } from './sql-highlight.js';
import { disposeChart, refreshCharts, renderChart } from './charts.js';
import { mountTable } from './table.js';
import { mountTriage } from './triage.js';
import { mountTestmap } from './testmap.js';
import { DrCodeElement, DrFindingsElement, DrKpiElement, DrMetricElement, DrPivotElement, DrProvenanceElement, DrQualityElement, DrRankingElement } from './components-extra.js';
import { DrExcalidrawElement, DrInfographicElement, DrMermaidElement, DrT8Element } from './diagrams.js';
import { DrTocElement } from './toc.js';

let uidCounter = 0;
const nextId = (prefix) => `${prefix}-${++uidCounter}`;

function readSpec(element) {
  const script = element.querySelector('script[type="application/json"]');
  if (!script) return { error: '缺少 <script type="application/json"> 配置。' };
  try {
    const spec = JSON.parse(script.textContent || '{}');
    if (!spec || typeof spec !== 'object' || Array.isArray(spec)) return { error: '配置必须是 JSON 对象。' };
    return { spec };
  } catch (error) {
    return { error: `JSON 配置无法解析：${error && error.message ? error.message : String(error)}` };
  }
}

function componentError(element, message) {
  const box = document.createElement('div');
  box.className = 'dr-card dr-component-error';
  box.setAttribute('role', 'alert');
  box.innerHTML = `<strong>组件配置有误</strong><span>${escapeHtml(message)}</span>`;
  element.replaceChildren(box);
}

function normalizeNotes(notes) {
  if (!notes) return [];
  const list = Array.isArray(notes) ? notes : [notes];
  return list.map((note) => {
    if (typeof note === 'string') return { text: note };
    if (note && typeof note === 'object') return note;
    return null;
  }).filter(Boolean).filter((note) => String(note.text ?? '').trim() !== '');
}

function renderNotes(notes) {
  const list = normalizeNotes(notes);
  if (!list.length) return '';
  const tones = new Set(['info', 'warning', 'success', 'source', 'neutral']);
  return `<footer class="dr-notes">
    <ul class="dr-notes-list">
      ${list.map((note) => {
        const tone = tones.has(note.tone) ? note.tone : 'info';
        return `<li class="dr-note dr-note-${tone}"><span class="dr-note-dot" aria-hidden="true"></span><div class="dr-note-body">${note.label ? `<strong class="dr-note-label">${escapeHtml(note.label)}</strong>` : ''}<span>${escapeHtml(note.text)}</span></div></li>`;
      }).join('')}
    </ul>
  </footer>`;
}

function renderHeader({ kicker, title, subtitle, actions }, titleId) {
  return `<header class="dr-card-head">
    <div class="dr-card-heading">
      ${kicker ? `<div class="dr-kicker">${escapeHtml(kicker)}</div>` : ''}
      <h3 class="dr-card-title" id="${titleId}">${escapeHtml(title)}</h3>
      ${subtitle ? `<p class="dr-card-sub">${escapeHtml(subtitle)}</p>` : ''}
    </div>
    ${actions ? `<div class="dr-card-actions">${actions}</div>` : ''}
  </header>`;
}

function wireTabs(root, onChange) {
  const tabs = Array.from(root.querySelectorAll('[role="tab"]'));
  const enabledTabs = tabs.filter((tab) => !tab.disabled);
  if (!enabledTabs.length) return;
  const panels = new Map(Array.from(root.querySelectorAll('[role="tabpanel"]')).map((panel) => [panel.getAttribute('data-dr-panel'), panel]));
  const select = (name, focus) => {
    for (const tab of tabs) {
      const active = !tab.disabled && tab.getAttribute('data-dr-tab') === name;
      tab.setAttribute('aria-selected', active ? 'true' : 'false');
      tab.tabIndex = active ? 0 : -1;
      if (active && focus) tab.focus();
    }
    for (const [key, panel] of panels) panel.hidden = key !== name;
    if (typeof onChange === 'function') onChange(name);
  };
  enabledTabs.forEach((tab, index) => {
    tab.addEventListener('click', () => select(tab.getAttribute('data-dr-tab')));
    tab.addEventListener('keydown', (event) => {
      const steps = { ArrowRight: 1, ArrowLeft: -1, Home: -index, End: enabledTabs.length - 1 - index };
      if (!(event.key in steps)) return;
      event.preventDefault();
      const next = enabledTabs[(index + steps[event.key] + enabledTabs.length) % enabledTabs.length];
      select(next.getAttribute('data-dr-tab'), true);
    });
  });
}

function wireCopy(root) {
  root.querySelectorAll('[data-dr-copy]').forEach((button) => {
    button.addEventListener('click', async () => {
      const scope = button.closest('.dr-sql, .dr-card, .dr-sql-panel') || root;
      const code = scope.querySelector('.dr-sql-panel code') || scope.querySelector('code');
      if (!code) return;
      const text = code.textContent || '';
      const resetLabel = button.dataset.drCopy || '复制';
      let copied = false;
      try {
        if (navigator.clipboard && window.isSecureContext) {
          await navigator.clipboard.writeText(text);
          copied = true;
        } else {
          throw new Error('clipboard unavailable');
        }
      } catch {
        try {
          const selection = window.getSelection();
          const range = document.createRange();
          range.selectNodeContents(code);
          selection.removeAllRanges();
          selection.addRange(range);
          copied = document.execCommand('copy');
        } catch { copied = false; }
      }
      button.textContent = copied ? '已复制' : '请手动复制';
      button.dataset.state = copied ? 'copied' : 'failed';
      clearTimeout(button.__drReset);
      button.__drReset = setTimeout(() => {
        button.textContent = resetLabel;
        delete button.dataset.state;
      }, 1800);
    });
  });
}

function chartAriaLabel(title, viz) {
  return viz && viz.ariaLabel ? String(viz.ariaLabel) : `${title} 可视化图表`;
}

/** <dr-sql> ---------------------------------------------------------------- */
const SQL_VIEWS = [
  { key: 'visualization', name: 'viz', label: '可视化' },
  { key: 'data', name: 'data', label: '数据' },
  { key: 'sql', name: 'sql', label: 'SQL' },
];
const SQL_VIEW_ALIASES = { visualization: 'visualization', viz: 'visualization', data: 'data', sql: 'sql' };

class DrSqlElement extends HTMLElement {
  connectedCallback() {
    if (this.__drMounted) return;
    this.__drMounted = true;
    const { spec, error } = readSpec(this);
    if (error) return componentError(this, error);

    const title = String(spec.title || '数据证据');
    const viz = spec.visualization && typeof spec.visualization === 'object' ? spec.visualization : {};
    const data = spec.data && typeof spec.data === 'object' ? spec.data : {};
    const rows = Array.isArray(data.rows) ? data.rows : [];
    const columns = Array.isArray(data.columns) && data.columns.length ? data.columns : undefined;
    const sql = spec.sql && typeof spec.sql === 'object' ? spec.sql : {};
    const id = nextId('dr-sql');
    const hasSql = typeof sql.code === 'string' && sql.code.trim() !== '';
    const datasetName = String(data.dataset || sql.name || '');
    const dialect = String(sql.dialect || 'sql');
    const rowCount = rows.length;
    if (spec.visualization !== undefined && spec.visualization !== null && (typeof spec.visualization !== 'object' || Array.isArray(spec.visualization))) return componentError(this, 'visualization 必须是对象。');
    if (spec.visualization && typeof spec.visualization === 'object' && !Array.isArray(spec.visualization) && !Object.keys(spec.visualization).length) return componentError(this, 'visualization 不能是空对象；不需要图表时请省略该字段。');
    if (spec.data !== undefined && spec.data !== null && (typeof spec.data !== 'object' || Array.isArray(spec.data))) return componentError(this, 'data 必须是对象。');
    if (spec.views === undefined && spec.data !== undefined && spec.data !== null && !rowCount) return componentError(this, 'data.rows 至少需要一行。');
    if (spec.sql !== undefined && spec.sql !== null && (typeof spec.sql !== 'object' || Array.isArray(spec.sql))) return componentError(this, 'sql 必须是对象。');
    if (sql.code !== undefined && typeof sql.code !== 'string') return componentError(this, 'sql.code 必须是字符串。');
    const metaBits = [`<span>${rowCount.toLocaleString('zh-CN')} 行</span>`];
    if (data.updatedAt) metaBits.push(`<span>数据截至 ${escapeHtml(data.updatedAt)}</span>`);
    if (data.dataset) metaBits.push(`<span>数据集 <code>${escapeHtml(data.dataset)}</code></span>`);

    const hasViz = viz && !Array.isArray(viz) && Object.keys(viz).length > 0;
    const hasData = rowCount > 0;
    const available = { visualization: hasViz, data: hasData, sql: hasSql };
    let activeViews;
    if (spec.views !== undefined) {
      if (!Array.isArray(spec.views) || !spec.views.length) return componentError(this, 'views 必须是非空数组，例如 ["data", "sql"]。');
      const requested = new Set();
      for (const raw of spec.views) {
        const key = SQL_VIEW_ALIASES[String(raw).toLowerCase()];
        if (!key) return componentError(this, `views 包含不支持的视图 "${raw}"，可用值为 visualization、data、sql。`);
        requested.add(key);
      }
      const missing = [...requested].filter((key) => !available[key]);
      if (missing.length) {
        const reason = missing.includes('visualization') && !hasViz ? '缺少 visualization 配置' : missing.includes('data') ? '缺少 data.rows 数据行' : '缺少 sql.code';
        return componentError(this, `views 请求了 ${missing.join('、')}，但${reason}。`);
      }
      activeViews = SQL_VIEWS.filter((view) => requested.has(view.key));
    } else {
      activeViews = SQL_VIEWS.filter((view) => available[view.key]);
    }
    if (!activeViews.length) return componentError(this, '至少需要提供 visualization、data 或 sql 之一。');
    const singleView = activeViews.length === 1;
    const activeNames = new Set(activeViews.map((view) => view.name));

    const tabButtons = activeViews.map((tab, index) => `<button type="button" class="dr-tab" role="tab" id="${id}-tab-${tab.name}" aria-controls="${id}-panel-${tab.name}" aria-selected="${index === 0 ? 'true' : 'false'}" tabindex="${index === 0 ? '0' : '-1'}" data-dr-tab="${tab.name}">${tab.label}</button>`).join('');
    const panelRole = (view, index) => singleView
      ? `role="region" aria-label="${escapeHtml(view.label)}"`
      : `role="tabpanel" aria-labelledby="${id}-tab-${view.name}"`;
    const panelAttrs = (view, index) => `id="${id}-panel-${view.name}" ${panelRole(view, index)} data-dr-panel="${view.name}"${index === 0 ? '' : ' hidden'}`;
    const tabbar = singleView ? '' : `<div class="dr-tabs-bar">
        <div class="dr-tabs" role="tablist" aria-label="${escapeHtml(title)} 视图切换">${tabButtons}</div>
        <div class="dr-tabs-note">${spec.revision ? escapeHtml(spec.revision) : ''}</div>
      </div>`;
    const headerActions = singleView && spec.revision ? `<span class="dr-single-revision">${escapeHtml(spec.revision)}</span>` : '';

    this.innerHTML = `<section class="dr-card dr-sql" aria-labelledby="${id}-title" data-dr-views="${activeViews.map((view) => view.name).join(' ')}">
      ${renderHeader({ kicker: spec.kicker, title, subtitle: spec.subtitle, actions: headerActions }, `${id}-title`)}
      ${tabbar}
      <div class="dr-tab-panels">
        ${hasViz && activeNames.has('viz') ? `<div class="dr-tab-panel dr-viz-panel" ${panelAttrs(activeViews.find((view) => view.name === 'viz'), activeViews.findIndex((view) => view.name === 'viz'))}>
          <div class="dr-chart-canvas" data-dr-chart-canvas role="img" aria-label="${escapeHtml(chartAriaLabel(title, viz))}"></div>
        </div>` : ''}
        ${hasData && activeNames.has('data') ? `<div class="dr-tab-panel" ${panelAttrs(activeViews.find((view) => view.name === 'data'), activeViews.findIndex((view) => view.name === 'data'))}>
          <div class="dr-data-meta">${metaBits.join('')}<span class="dr-data-sort-hint">点击列名可排序</span></div>
          <div data-dr-table-host></div>
        </div>` : ''}
        ${hasSql && activeNames.has('sql') ? `<div class="dr-tab-panel" ${panelAttrs(activeViews.find((view) => view.name === 'sql'), activeViews.findIndex((view) => view.name === 'sql'))}>
          <div class="dr-sql-panel">
            <div class="dr-sql-bar">
              <span class="dr-sql-dialect">${escapeHtml(dialect)}</span>
              <span class="dr-sql-label">${escapeHtml(sql.label || (datasetName ? `源端取数 SQL · ${datasetName}` : '源端取数 SQL'))}</span>
              <button type="button" class="dr-copy-btn" data-dr-copy="复制 SQL" aria-label="复制 SQL">复制 SQL</button>
            </div>
            <pre class="dr-code" tabindex="0"><code class="language-sql">${highlightSql(sql.code)}</code></pre>
          </div>
        </div>` : ''}
      </div>
      ${renderNotes(spec.notes)}
    </section>`;

    const root = this.querySelector('.dr-sql');
    if (activeNames.has('viz')) {
      const canvas = root.querySelector('[data-dr-chart-canvas]');
      renderChart(canvas, viz, rows);
    }
    if (activeNames.has('data')) {
      const tableHost = root.querySelector('[data-dr-table-host]');
      mountTable(tableHost, {
        columns,
        rows,
        caption: `${title} 数据`,
        maxHeight: Number(data.maxHeight) || 360,
      });
    }
    if (!singleView) {
      wireTabs(root, (name) => {
        if (name === 'viz') requestAnimationFrame(() => refreshCharts());
      });
    }
    if (activeNames.has('sql')) wireCopy(root);
    this.__drRoot = root;
  }

  disconnectedCallback() {
    try { disposeChart(this.__drRoot?.querySelector('[data-dr-chart-canvas]')); } catch { /* ignore */ }
  }
}

/** <dr-chart> -------------------------------------------------------------- */
class DrChartElement extends HTMLElement {
  connectedCallback() {
    if (this.__drMounted) return;
    this.__drMounted = true;
    const { spec, error } = readSpec(this);
    if (error) return componentError(this, error);
    const title = String(spec.title || '数据图表');
    const id = nextId('dr-chart');
    const data = spec.data && typeof spec.data === 'object' ? spec.data : {};
    const rows = Array.isArray(data.rows) ? data.rows : (Array.isArray(spec.rows) ? spec.rows : []);
    const visualization = spec.visualization && typeof spec.visualization === 'object' ? spec.visualization : (spec.chart || {});
    const height = Number(visualization.height) || Number(spec.height) || 300;
    this.innerHTML = `<section class="dr-card dr-chart-card" aria-labelledby="${id}-title">
      ${renderHeader({ kicker: spec.kicker, title, subtitle: spec.subtitle }, `${id}-title`)}
      <div class="dr-chart-body">
        <div class="dr-chart-canvas" data-dr-chart-host role="img" aria-label="${escapeHtml(chartAriaLabel(title, visualization))}" style="height:${height}px"></div>
        ${spec.caption ? `<p class="dr-chart-caption">${escapeHtml(spec.caption)}</p>` : ''}
      </div>
      ${renderNotes(spec.notes)}
    </section>`;
    renderChart(this.querySelector('[data-dr-chart-host]'), visualization, rows);
    this.__drRoot = this.querySelector('.dr-chart-card');
  }

  disconnectedCallback() {
    try { disposeChart(this.querySelector('[data-dr-chart-host]')); } catch { /* ignore */ }
  }
}

/** <dr-table> -------------------------------------------------------------- */
function toCsv(rows, columns) {
  const list = Array.isArray(columns) && columns.length ? columns : Object.keys(rows[0] || {}).map((key) => ({ key, label: key }));
  const cell = (value) => {
    const text = value === null || value === undefined ? '' : String(value);
    return /[",\n\r]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
  };
  const head = list.map((column) => cell(column.label ?? column.key)).join(',');
  // Join with CRLF and a UTF-8 BOM for Excel-friendly CSV.
  return `\uFEFF${[head, ...rows.map((row) => list.map((column) => cell(row[column.key])).join(','))].join('\r\n')}`;
}

class DrTableElement extends HTMLElement {
  connectedCallback() {
    if (this.__drMounted) return;
    this.__drMounted = true;
    const { spec, error } = readSpec(this);
    if (error) return componentError(this, error);
    const title = String(spec.title || '数据明细');
    const id = nextId('dr-table');
    const rows = (Array.isArray(spec.rows) ? spec.rows : Array.isArray(spec.data?.rows) ? spec.data.rows : []).filter((row) => row && typeof row === 'object');
    const columns = Array.isArray(spec.columns) && spec.columns.length ? spec.columns : (Array.isArray(spec.data?.columns) && spec.data.columns.length ? spec.data.columns : undefined);
    const exportable = spec.exportable !== false;
    const meta = [`<span>共 ${rows.length.toLocaleString('zh-CN')} 行</span>`];
    if (spec.dataset) meta.push(`<span>数据集 <code>${escapeHtml(spec.dataset)}</code></span>`);
    if (spec.updatedAt) meta.push(`<span>数据截至 ${escapeHtml(spec.updatedAt)}</span>`);
    const actions = exportable ? `<div class="dr-table-actions"><button type="button" class="dr-table-action" data-dr-table-export="csv">导出 CSV</button><button type="button" class="dr-table-action" data-dr-table-export="clipboard">复制表格</button></div>` : '';
    this.innerHTML = `<section class="dr-card dr-table-card" aria-labelledby="${id}-title">
      ${renderHeader({ kicker: spec.kicker, title, subtitle: spec.subtitle }, `${id}-title`)}
      <div class="dr-table-body">
        <div class="dr-table-toolbar"><div class="dr-data-meta">${meta.join('')}<span class="dr-data-sort-hint">点击列名可排序</span></div>${actions}</div>
        <p class="dr-table-status" role="status" aria-live="polite"></p>
        <div data-dr-table-host></div>
      </div>
      ${renderNotes(spec.notes)}
    </section>`;
    mountTable(this.querySelector('[data-dr-table-host]'), {
      columns,
      rows,
      caption: title,
      maxHeight: Number(spec.maxHeight) || 420,
      defaultSort: spec.defaultSort,
    });
    const status = this.querySelector('.dr-table-status');
    const announce = (message) => { if (status) { status.textContent = message; clearTimeout(status.__drTimer); status.__drTimer = setTimeout(() => { status.textContent = ''; }, 3200); } };
    this.querySelectorAll('[data-dr-table-export]').forEach((button) => {
      button.addEventListener('click', async () => {
        if (!rows.length) return;
        const csv = toCsv(rows, columns);
        if (button.dataset.drTableExport === 'clipboard') {
          try {
            if (navigator.clipboard?.writeText) { await navigator.clipboard.writeText(csv.replace(/^\uFEFF/, '')); announce(`已复制 ${rows.length} 行到剪贴板。`); return; }
            throw new Error('clipboard unavailable');
          } catch { announce('当前环境无法写入剪贴板，请改用导出 CSV。'); return; }
        }
        try {
          const blob = new Blob([csv], { type: 'text/csv;charset=utf-8' });
          const url = URL.createObjectURL(blob);
          const link = document.createElement('a');
          link.href = url; link.download = `${title}.csv`;
          document.body.appendChild(link); link.click(); link.remove();
          setTimeout(() => URL.revokeObjectURL(url), 2000);
          announce(`已导出 ${rows.length} 行 CSV。`);
        } catch { announce('导出失败，请更换浏览器重试。'); }
      });
    });
    this.__drRoot = this.querySelector('.dr-table-card');
  }

  disconnectedCallback() {
    const status = this.querySelector('.dr-table-status');
    if (status?.__drTimer) clearTimeout(status.__drTimer);
  }
}

/** <dr-triage> ------------------------------------------------------------- */
class DrTriageElement extends HTMLElement {
  connectedCallback() {
    if (this.__drMounted) return;
    this.__drMounted = true;
    const { spec, error } = readSpec(this);
    if (error) return componentError(this, error);
    // 详情模板是惰性的：先保存模板内容，再渲染组件外壳。选中节点时克隆模板，
    // 让其中的 <dr-sql>/<dr-chart>/<dr-table> 等真实挂载到详情内容框。
    const templates = new Map();
    for (const template of this.querySelectorAll('template[data-dr-triage-view]')) {
      const key = template.getAttribute('data-dr-triage-view');
      if (key && !templates.has(key)) templates.set(key, template.content.cloneNode(true));
    }
    this.innerHTML = '<section class="dr-triage"></section>';
    this.__drRoot = this.querySelector('.dr-triage');
    mountTriage(this.__drRoot, spec, { templates });
  }

  disconnectedCallback() {
    try { this.__drRoot?.__drTriage?.destroy?.(); } catch { /* ignore */ }
  }
}

/** <dr-testmap> ------------------------------------------------------------ */
class DrTestmapElement extends HTMLElement {
  connectedCallback() {
    if (this.__drMounted) return;
    this.__drMounted = true;
    const { spec, error } = readSpec(this);
    if (error) return componentError(this, error);
    mountTestmap(this, spec);
    this.__drRoot = this.querySelector('.dr-testmap') || this;
  }

  disconnectedCallback() {
    try { this.__drRoot?.__drTestmap?.destroy?.(); } catch { /* ignore */ }
  }
}

if (typeof window !== 'undefined' && typeof customElements !== 'undefined') {
  const definitions = [
    ['dr-sql', DrSqlElement],
    ['dr-chart', DrChartElement],
    ['dr-table', DrTableElement],
    ['dr-triage', DrTriageElement],
    ['dr-testmap', DrTestmapElement],
    ['dr-metric', DrMetricElement],
    ['dr-kpi', DrKpiElement],
    ['dr-ranking', DrRankingElement],
    ['dr-pivot', DrPivotElement],
    ['dr-findings', DrFindingsElement],
    ['dr-provenance', DrProvenanceElement],
    ['dr-quality', DrQualityElement],
    ['dr-code', DrCodeElement],
    ['dr-mermaid', DrMermaidElement],
    ['dr-infographic', DrInfographicElement],
    ['dr-t8', DrT8Element],
    ['dr-excalidraw', DrExcalidrawElement],
    ['dr-toc', DrTocElement],
  ];
  for (const [name, ctor] of definitions) {
    if (!customElements.get(name)) customElements.define(name, ctor);
  }
}

export { formatValue };
