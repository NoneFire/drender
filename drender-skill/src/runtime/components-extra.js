/**
 * 从旧 drender 迁移的数据与说明组件：
 *   <dr-metric> <dr-kpi> <dr-ranking> <dr-pivot> <dr-findings>
 *   <dr-provenance> <dr-quality> <dr-code>
 * 它们与 <dr-sql>/<dr-chart>/<dr-table>/<dr-triage> 共用同一主题和数值格式。
 */
import { escapeHtml } from './format.js';
import { changeInfo, formatMetricByRef, formatMetricValue, metricSpec, readMetrics } from './metrics.js';
import { highlightSql } from './sql-highlight.js';

let extraUid = 0;
const nextId = (p) => `${p}-x${++extraUid}`;

function readSpec(element, { required = true } = {}) {
  const script = element.querySelector('script[type="application/json"]');
  if (!script) return { error: '缺少 <script type="application/json"> 配置。' };
  try {
    const spec = JSON.parse(script.textContent || '{}');
    if (!spec || typeof spec !== 'object' || Array.isArray(spec)) return { error: '配置必须是 JSON 对象。' };
    return { spec };
  } catch (error) { return { error: `JSON 配置无法解析：${error && error.message ? error.message : String(error)}` }; }
}
function errorCard(element, message) {
  const box = document.createElement('div');
  box.className = 'dr-card dr-component-error';
  box.setAttribute('role', 'alert');
  box.innerHTML = `<strong>组件配置有误</strong><span>${escapeHtml(message)}</span>`;
  element.replaceChildren(box);
}
function header(spec, id) {
  if (!spec.title && !spec.kicker && !spec.subtitle) return '';
  return `<header class="dr-card-head"><div class="dr-card-heading">
    ${spec.kicker ? `<div class="dr-kicker">${escapeHtml(spec.kicker)}</div>` : ''}
    ${spec.title ? `<h3 class="dr-card-title" id="${id}">${escapeHtml(spec.title)}</h3>` : ''}
    ${spec.subtitle ? `<p class="dr-card-sub">${escapeHtml(spec.subtitle)}</p>` : ''}
  </div></header>`;
}
const empty = '<div class="dr-view-empty">没有可展示的数据。</div>';

/** <dr-metric ref="id"> 行内 token，和 KPI / 图表使用同一份指标注册表。 */
class DrMetricElement extends HTMLElement {
  connectedCallback() {
    if (this.__drMounted) return;
    this.__drMounted = true;
    const ref = this.getAttribute('ref') || '';
    const entry = metricSpec(ref);
    const span = document.createElement('span');
    span.className = 'dr-metric';
    if (!entry) {
      span.classList.add('dr-metric-missing');
      span.textContent = `{{${ref}}}`;
      span.title = `未在 [data-dr-metrics] 中找到指标 ${ref}`;
    } else {
      const has = (name) => this.hasAttribute(name);
      const holder = { ...entry };
      if (has('decimals')) holder.decimals = Number(this.getAttribute('decimals'));
      if (has('compact')) holder.compact = this.getAttribute('compact') !== 'false';
      const formatted = formatMetricValue(entry.value, holder, 'auto');
      span.textContent = has('with-unit') && entry.unit ? `${formatted} ${entry.unit}` : formatted;
      if (entry.definition) span.title = String(entry.definition);
    }
    this.replaceChildren(span);
  }
}

function sparklineSvg(points, label) {
  const nums = (Array.isArray(points) ? points : []).map(Number).filter(Number.isFinite);
  if (nums.length < 2) return '';
  const width = 104, height = 30, pad = 3;
  const min = Math.min(...nums), max = Math.max(...nums), span = max - min || 1;
  const stepX = (width - pad * 2) / (nums.length - 1);
  const coords = nums.map((value, index) => [pad + index * stepX, height - pad - ((value - min) / span) * (height - pad * 2)]);
  const path = coords.map(([x, y], index) => `${index === 0 ? 'M' : 'L'}${x.toFixed(1)} ${y.toFixed(1)}`).join(' ');
  const last = coords[coords.length - 1];
  const trend = nums[nums.length - 1] >= nums[0] ? 'up' : 'down';
  const area = `${path} L${(width - pad).toFixed(1)} ${height - pad} L${pad} ${height - pad} Z`;
  return `<svg class="dr-spark dr-spark--${trend}" viewBox="0 0 ${width} ${height}" width="${width}" height="${height}" role="img" aria-label="${escapeHtml(label)} 迷你趋势图"><path class="dr-spark-area" d="${area}"/><path class="dr-spark-line" d="${path}"/><circle class="dr-spark-dot" cx="${last[0].toFixed(1)}" cy="${last[1].toFixed(1)}" r="2.6"/></svg>`;
}

/** <dr-kpi> JSON 指标卡：字面值或 metricRef、涨跌方向、迷你趋势。 */
class DrKpiElement extends HTMLElement {
  connectedCallback() {
    if (this.__drMounted) return;
    this.__drMounted = true;
    const { spec, error } = readSpec(this);
    if (error) return errorCard(this, error);
    const items = Array.isArray(spec.items) ? spec.items.slice(0, 12) : [];
    const id = nextId('dr-kpi');
    const cards = items.map((raw) => {
      if (!raw || typeof raw !== 'object') return '';
      const metric = typeof raw.metricRef === 'string' ? metricSpec(raw.metricRef) : undefined;
      const holder = { ...(metric || {}), ...raw };
      const value = metric && raw.value === undefined ? metric.value : raw.value;
      const label = String(raw.label || metric?.label || '指标');
      const display = formatMetricValue(value, holder, 'auto');
      const unit = raw.unit ?? metric?.unit ?? '';
      const info = changeInfo(raw, metric);
      const direction = info?.direction || 'neutral';
      const cls = direction === 'positive' ? 'is-good' : direction === 'negative' ? 'is-alert' : '';
      const valueColor = direction === 'positive' ? ' is-green' : direction === 'negative' ? ' is-red' : '';
      const deltaClass = direction === 'positive' ? 'green' : direction === 'negative' ? 'red' : 'gray';
      const spark = Array.isArray(raw.spark) ? raw.spark : Array.isArray(raw.sparkline) ? raw.sparkline : undefined;
      const sparkHtml = spark ? sparklineSvg(spark, String(raw.sparkTitle || raw.label || metric?.label || '趋势')) : '';
      return `<article class="dr-kpi ${cls}">
        <h4 class="dr-kpi-label">${escapeHtml(label)}</h4>
        <div class="dr-kpi-value-row">
          <p class="dr-kpi-value${valueColor}">${escapeHtml(display)}${unit ? `<span class="dr-unit">${escapeHtml(unit)}</span>` : ''}</p>
          ${sparkHtml}
        </div>
        ${info ? `<div class="dr-kpi-foot"><span class="dr-delta dr-delta-${deltaClass}">${escapeHtml(info.text)}</span>${info.period ? `<span>${escapeHtml(info.period)}</span>` : ''}</div>` : ''}
        ${raw.note || metric?.note ? `<p class="dr-kpi-note">${escapeHtml(raw.note || metric?.note)}</p>` : ''}
      </article>`;
    }).join('');
    this.innerHTML = `<section class="dr-card dr-kpi-board" aria-labelledby="${id}-title">
      ${header(spec, `${id}-title`)}
      <div class="dr-kpi-board-body">${cards ? `<div class="dr-kpi-grid dr-kpi-live-grid">${cards}</div>` : empty}</div>
    </section>`;
  }
}

/** <dr-ranking> 排行榜 / 条形排名。 */
class DrRankingElement extends HTMLElement {
  connectedCallback() {
    if (this.__drMounted) return;
    this.__drMounted = true;
    const { spec, error } = readSpec(this);
    if (error) return errorCard(this, error);
    const rows = Array.isArray(spec.data?.rows) ? spec.data.rows : Array.isArray(spec.rows) ? spec.rows : [];
    const xField = typeof spec.x === 'string' ? spec.x : 'label';
    const yField = typeof spec.y === 'string' ? spec.y : 'value';
    const holder = { ...spec, format: spec.format ?? spec.valueFormat ?? 'auto' };
    const limit = Math.max(1, Math.min(50, Number.isFinite(Number(spec.limit)) ? Number(spec.limit) : 10));
    const points = rows.flatMap((row) => {
      const value = typeof row[yField] === 'number' ? row[yField] : Number(row[yField]);
      return Number.isFinite(value) && row[yField] !== null && row[yField] !== '' ? [{ label: String(row[xField] ?? ''), value }] : [];
    }).sort((a, b) => b.value - a.value || a.label.localeCompare(b.label, 'zh-CN'));
    const id = nextId('dr-ranking');
    const shown = points.slice(0, limit);
    const total = points.reduce((sum, point) => sum + point.value, 0);
    const max = Math.max(...shown.map((point) => Math.abs(point.value)), 0);
    const showShare = spec.share !== false;
    const list = shown.map((point, index) => {
      const width = max === 0 ? 0 : Math.max(2, Math.min(100, Math.abs(point.value / max) * 100));
      const share = showShare && total !== 0 ? `<span class="dr-ranking-share">${((point.value / total) * 100).toFixed(1)}%</span>` : '';
      return `<li class="dr-ranking-row">
        <span class="dr-ranking-rank">${index + 1}</span>
        <span class="dr-ranking-label" title="${escapeHtml(point.label)}">${escapeHtml(point.label)}</span>
        <span class="dr-ranking-track" aria-hidden="true"><span class="dr-ranking-bar${index === 0 ? ' is-top' : ''}" style="width:${width.toFixed(1)}%"></span></span>
        <span class="dr-ranking-value">${escapeHtml(formatMetricValue(point.value, holder, 'auto'))}</span>
        ${share}
      </li>`;
    }).join('');
    const note = points.length > shown.length ? `<p class="dr-card-footnote">显示前 ${shown.length} 项，共 ${points.length} 项</p>` : '';
    this.innerHTML = `<section class="dr-card dr-ranking-card" aria-labelledby="${id}-title">
      ${header({ ...spec, title: spec.title === undefined ? '排行' : spec.title }, `${id}-title`)}
      <div class="dr-card-body">${shown.length ? `<ol class="dr-ranking-list">${list}</ol>${note}` : empty}</div>
    </section>`;
  }
}

const AGGREGATIONS = new Set(['sum', 'avg', 'min', 'max', 'count', 'first']);
function aggregate(values, agg) {
  if (agg === 'count') return values.length;
  if (!values.length) return undefined;
  if (agg === 'sum') return values.reduce((a, b) => a + b, 0);
  if (agg === 'avg') return values.reduce((a, b) => a + b, 0) / values.length;
  if (agg === 'min') return Math.min(...values);
  if (agg === 'max') return Math.max(...values);
  return values[0];
}

/** <dr-pivot> 交叉表：rows × columns × 一个聚合度量。 */
class DrPivotElement extends HTMLElement {
  connectedCallback() {
    if (this.__drMounted) return;
    this.__drMounted = true;
    const { spec, error } = readSpec(this);
    if (error) return errorCard(this, error);
    const rows = Array.isArray(spec.data?.rows) ? spec.data.rows : Array.isArray(spec.rowsData) ? spec.rowsData : [];
    const rowField = typeof spec.rows === 'string' ? spec.rows : '';
    const columnField = typeof spec.columns === 'string' ? spec.columns : '';
    const valueField = typeof spec.value === 'string' ? spec.value : '';
    const agg = AGGREGATIONS.has(spec.agg) ? spec.agg : 'sum';
    const holder = { ...spec, format: spec.format ?? spec.valueFormat ?? 'auto' };
    const rowKeys = [...new Set(rows.map((row) => String(row[rowField] ?? '')))];
    const columnKeys = [...new Set(rows.map((row) => String(row[columnField] ?? '')))];
    const id = nextId('dr-pivot');
    const values = (filter) => rows.filter(filter).flatMap((row) => {
      const raw = row[valueField];
      const numeric = typeof raw === 'number' ? raw : typeof raw === 'string' && raw.trim() !== '' ? Number(raw) : NaN;
      return Number.isFinite(numeric) ? [numeric] : [];
    });
    const cell = (rowKey, columnKey) => aggregate(values((row) => String(row[rowField] ?? '') === rowKey && String(row[columnField] ?? '') === columnKey), agg);
    const rowTotals = rowKeys.map((rowKey) => aggregate(values((row) => String(row[rowField] ?? '') === rowKey), agg));
    const columnTotals = columnKeys.map((columnKey) => aggregate(values((row) => String(row[columnField] ?? '') === columnKey), agg));
    const grandTotal = aggregate(values(() => true), agg);
    const rowTotal = spec.rowTotal !== false;
    const columnTotal = spec.columnTotal === true;
    const rowLabel = typeof spec.rowsLabel === 'string' ? spec.rowsLabel : rowField;
    const columnLabel = typeof spec.columnsLabel === 'string' ? spec.columnsLabel : columnField;
    const fmt = (value) => (value === undefined ? '—' : formatMetricValue(value, holder, 'auto'));
    const head = `<tr><th scope="col" class="dr-pivot-corner">${escapeHtml(rowLabel)} \\ ${escapeHtml(columnLabel)}</th>${columnKeys.map((key) => `<th scope="col">${escapeHtml(key)}</th>`).join('')}${rowTotal ? '<th scope="col" class="dr-pivot-total-head">合计</th>' : ''}</tr>`;
    const body = rowKeys.map((rowKey, rowIndex) => `<tr><th scope="row">${escapeHtml(rowKey)}</th>${columnKeys.map((columnKey) => `<td>${escapeHtml(fmt(cell(rowKey, columnKey)))}</td>`).join('')}${rowTotal ? `<td class="dr-pivot-total">${escapeHtml(fmt(rowTotals[rowIndex]))}</td>` : ''}</tr>`).join('');
    const footer = columnTotal ? `<tfoot><tr><th scope="row">合计</th>${columnTotals.map((value) => `<td>${escapeHtml(fmt(value))}</td>`).join('')}${rowTotal ? `<td class="dr-pivot-total">${escapeHtml(fmt(grandTotal))}</td>` : ''}</tr></tfoot>` : '';
    this.innerHTML = `<section class="dr-card dr-pivot-card" aria-labelledby="${id}-title">
      ${header({ ...spec, title: spec.title === undefined ? '交叉表' : spec.title }, `${id}-title`)}
      <div class="dr-card-body">${rows.length && rowKeys.length && columnKeys.length ? `<div class="dr-table-wrap dr-pivot-wrap"><table class="dr-pivot-table"><caption class="dr-sr-only">${escapeHtml(spec.title || '交叉表')}</caption><thead>${head}</thead><tbody>${body}</tbody>${footer}</table></div>` : empty}</div>
    </section>`;
  }
}

/** <dr-findings> 发现卡：severity、metricRef、行动/责任方、证据锚点。 */
class DrFindingsElement extends HTMLElement {
  connectedCallback() {
    if (this.__drMounted) return;
    this.__drMounted = true;
    const { spec, error } = readSpec(this);
    if (error) return errorCard(this, error);
    const labels = { risk: '风险', opportunity: '机会', info: '说明', positive: '正常' };
    const tokens = (value) => String(value ?? '').replace(/\{\{\s*([A-Za-z][A-Za-z0-9._-]{0,127})\s*\}\}/g, (match, id) => formatMetricByRef(id) ?? match);
    const items = Array.isArray(spec.items) ? spec.items.slice(0, 12) : [];
    const id = nextId('dr-findings');
    const cards = items.filter((item) => item && typeof item === 'object').map((item) => {
      const severity = labels[item.severity] ? item.severity : 'info';
      const evidence = Array.isArray(item.evidence) ? item.evidence : [];
      const links = evidence.map((entry) => {
        if (entry && typeof entry === 'object' && entry.id) return `<a class="dr-finding-link" href="#${escapeHtml(entry.id)}">${escapeHtml(entry.label || entry.id)}</a>`;
        return `<a class="dr-finding-link" href="#${escapeHtml(entry)}">${escapeHtml(entry)}</a>`;
      }).join('');
      const value = typeof item.metricRef === 'string' ? formatMetricByRef(item.metricRef) : item.value !== undefined ? formatMetricValue(item.value, item, 'auto') : undefined;
      const detail = item.detail ? `<p class="dr-finding-detail">${escapeHtml(tokens(item.detail))}</p>` : '';
      const action = item.action ? `<p class="dr-finding-action"><span>行动</span>${escapeHtml(tokens(item.action))}${item.owner ? `<em>${escapeHtml(tokens(item.owner))}</em>` : ''}</p>` : (item.owner ? `<p class="dr-finding-action"><span>责任方</span>${escapeHtml(tokens(item.owner))}</p>` : '');
      return `<li class="dr-finding-card dr-finding-card--${severity}">
        <div class="dr-finding-card-head"><span class="dr-finding-severity">${labels[severity]}</span><span class="dr-finding-card-title">${escapeHtml(tokens(item.title) || '发现')}</span>${value !== undefined ? `<span class="dr-finding-value">${escapeHtml(value)}</span>` : ''}</div>
        ${detail}${action}${links ? `<p class="dr-finding-evidence"><span>证据</span>${links}</p>` : ''}
      </li>`;
    }).join('');
    this.innerHTML = `<section class="dr-card dr-findings-board" aria-labelledby="${id}-title">
      ${header({ ...spec, title: spec.title ?? '关键发现' }, `${id}-title`)}
      <div class="dr-card-body">${cards ? `<ul class="dr-finding-cards">${cards}</ul>` : empty}</div>
    </section>`;
  }
}

/** <dr-provenance> 口径附录：读取指标注册表中的定义字段。 */
class DrProvenanceElement extends HTMLElement {
  connectedCallback() {
    if (this.__drMounted) return;
    this.__drMounted = true;
    const { spec, error } = readSpec(this);
    if (error) return errorCard(this, error);
    const metrics = readMetrics();
    const requested = Array.isArray(spec.items) ? spec.items.filter((entry) => typeof entry === 'string') : Object.keys(metrics);
    const rows = requested.flatMap((id) => {
      const metric = metrics[id];
      if (!metric || typeof metric !== 'object') return [];
      return [`<tr><th scope="row">${escapeHtml(metric.label ?? id)}</th><td>${escapeHtml(metric.definition ?? '—')}</td><td>${metric.numerator || metric.denominator ? `${escapeHtml(metric.numerator ?? '—')} / ${escapeHtml(metric.denominator ?? '—')}` : '—'}</td><td>${escapeHtml(metric.source ?? '—')}</td><td>${escapeHtml(metric.asOf ?? '—')}</td><td>${escapeHtml(metric.owner ?? '—')}</td></tr>`];
    }).join('');
    const id = nextId('dr-provenance');
    this.innerHTML = `<section class="dr-card dr-provenance-card" aria-labelledby="${id}-title">
      ${header({ ...spec, title: spec.title ?? '口径与来源' }, `${id}-title`)}
      <div class="dr-card-body">${rows ? `<div class="dr-table-wrap dr-provenance-wrap"><table class="dr-provenance-table"><thead><tr><th scope="col">指标</th><th scope="col">口径</th><th scope="col">分子 / 分母</th><th scope="col">来源</th><th scope="col">数据截至</th><th scope="col">责任方</th></tr></thead><tbody>${rows}</tbody></table></div>` : '<div class="dr-view-empty">指标注册表为空，或 items 中的指标不存在。</div>'}</div>
    </section>`;
  }
}

/** <dr-quality> 数据质量：从行快照自动统计行数、列数与缺失值。 */
class DrQualityElement extends HTMLElement {
  connectedCallback() {
    if (this.__drMounted) return;
    this.__drMounted = true;
    const { spec, error } = readSpec(this);
    if (error) return errorCard(this, error);
    const rawDatasets = spec.datasets ?? spec.data;
    const datasets = Array.isArray(rawDatasets) ? rawDatasets.map((item, index) => ({ id: item?.id || item?.name || `dataset_${index + 1}`, ...item }))
      : rawDatasets && typeof rawDatasets === 'object' ? Object.entries(rawDatasets).map(([id, item]) => ({ id, ...(item || {}) })) : [];
    const cards = datasets.map((dataset) => {
      const rows = Array.isArray(dataset.rows) ? dataset.rows.filter((row) => row && typeof row === 'object') : [];
      const columns = rows.length ? Object.keys(rows[0]) : Array.isArray(dataset.columns) ? dataset.columns.map((column) => typeof column === 'string' ? column : column.name) : [];
      const missing = columns.map((column) => ({ column, count: rows.filter((row) => row[column] === null || row[column] === undefined || row[column] === '').length })).filter((entry) => entry.count > 0).sort((a, b) => b.count - a.count).slice(0, 4);
      const missingText = missing.length ? missing.map((entry) => `${entry.column} ${entry.count}`).join('、') : '无';
      const meta = [dataset.source ? `来源 ${String(dataset.source).replace(/^\s*来源\s*/, '')}` : '', dataset.updatedAt ? `截至 ${dataset.updatedAt}` : '', dataset.fetchedAt ? `抓取于 ${dataset.fetchedAt}` : ''].filter(Boolean).join(' · ');
      const missingRate = rows.length && columns.length ? missing.reduce((sum, entry) => sum + entry.count, 0) / (rows.length * columns.length) * 100 : 0;
      return `<li class="dr-quality-card">
        <div class="dr-quality-head"><span class="dr-quality-id">${escapeHtml(dataset.id)}</span><span class="dr-quality-size">${rows.length.toLocaleString('zh-CN')} 行 · ${columns.length} 列</span></div>
        <div class="dr-quality-bar" aria-hidden="true"><span style="width:${Math.max(0.5, Math.min(100, 100 - missingRate)).toFixed(1)}%"></span></div>
        <dl class="dr-quality-meta"><div><dt>缺失值</dt><dd>${escapeHtml(missingText)}</dd></div>${meta ? `<div><dt>来源</dt><dd>${escapeHtml(meta)}</dd></div>` : ''}</dl>
      </li>`;
    }).join('');
    const notes = Array.isArray(spec.notes) ? spec.notes.filter((entry) => typeof entry === 'string') : [];
    const noteList = notes.length ? `<ul class="dr-quality-notes">${notes.map((note) => `<li>${escapeHtml(note)}</li>`).join('')}</ul>` : '';
    const id = nextId('dr-quality');
    this.innerHTML = `<section class="dr-card dr-quality-live" aria-labelledby="${id}-title">
      ${header({ ...spec, title: spec.title ?? '数据质量' }, `${id}-title`)}
      <div class="dr-card-body">${cards ? `<ul class="dr-quality-grid">${cards}</ul>` : ''}${noteList}${!cards && !notes.length ? empty : ''}</div>
    </section>`;
  }
}

/** <dr-code> 独立代码块（默认折叠）：SQL 语法高亮 + 复制。 */
class DrCodeElement extends HTMLElement {
  connectedCallback() {
    if (this.__drMounted) return;
    this.__drMounted = true;
    const { spec, error } = readSpec(this);
    if (error) return errorCard(this, error);
    const language = String(spec.language || spec.dialect || 'text').toLowerCase();
    const code = String(spec.code ?? '');
    const lines = code ? code.split('\n').length : 0;
    const highlighted = language === 'sql' || language === 'postgresql' || language === 'mysql' || language === 'sqlite' ? highlightSql(code) : escapeHtml(code);
    const label = spec.title || (language === 'sql' ? 'SQL 查询' : '代码');
    this.innerHTML = `<details class="dr-card dr-codeblock"${spec.open === true ? ' open' : ''}>
      <summary class="dr-codeblock-summary">
        <span class="dr-codeblock-heading">${spec.kicker ? `<span class="dr-kicker">${escapeHtml(spec.kicker)}</span>` : ''}<span class="dr-codeblock-title">${escapeHtml(label)}</span></span>
        <span class="dr-codeblock-meta">${escapeHtml(spec.dialect || language)} · ${lines} 行</span>
        <svg class="dr-codeblock-chevron" viewBox="0 0 16 16" width="14" height="14" fill="none" aria-hidden="true"><path d="m4 6 4 4 4-4" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/></svg>
      </summary>
      <div class="dr-codeblock-body">
        <div class="dr-sql-panel"><div class="dr-sql-bar"><span class="dr-sql-dialect">${escapeHtml(spec.dialect || language)}</span><span class="dr-sql-label">${escapeHtml(spec.caption || `${label} · 仅供查看，不在浏览器中执行`)}</span><button type="button" class="dr-copy-btn" data-dr-code-copy>复制代码</button></div><pre class="dr-code" tabindex="0"><code class="language-${escapeHtml(language)}">${highlighted}</code></pre></div>
      </div>
    </details>`;
    const button = this.querySelector('[data-dr-code-copy]');
    button?.addEventListener('click', async () => {
      let copied = false;
      try {
        if (navigator.clipboard && window.isSecureContext) { await navigator.clipboard.writeText(code); copied = true; }
        else throw new Error('clipboard unavailable');
      } catch {
        try {
          const range = document.createRange(); const selection = window.getSelection();
          range.selectNodeContents(this.querySelector('code')); selection.removeAllRanges(); selection.addRange(range);
          copied = document.execCommand('copy');
        } catch { copied = false; }
      }
      button.textContent = copied ? '已复制' : '请手动复制';
      button.dataset.state = copied ? 'copied' : 'failed';
      clearTimeout(button.__drReset);
      button.__drReset = setTimeout(() => { button.textContent = '复制代码'; delete button.dataset.state; }, 1800);
    });
  }
}

export { DrMetricElement, DrKpiElement, DrRankingElement, DrPivotElement, DrFindingsElement, DrProvenanceElement, DrQualityElement, DrCodeElement };
