/**
 * 可复核数据表：同一列格式、可点击排序、行数透明。
 * Rows stay as authored; sorting only changes the view.
 */
import { EMPTY, escapeHtml, formatValue } from './format.js';

function inferColumns(rows) {
  const first = rows.find((row) => row && typeof row === 'object') || {};
  return Object.keys(first).map((key) => {
    const sample = rows.find((row) => row && row[key] !== null && row[key] !== undefined)?.[key];
    return {
      key,
      label: key,
      format: typeof sample === 'number' ? { style: 'auto' } : { style: 'text' },
    };
  });
}

function compareValues(a, b) {
  if (a === b) return 0;
  if (a === null || a === undefined || a === '') return 1;
  if (b === null || b === undefined || b === '') return -1;
  if (typeof a === 'number' && typeof b === 'number') return a - b;
  const na = Number(a);
  const nb = Number(b);
  if (Number.isFinite(na) && Number.isFinite(nb) && String(a).trim() !== '' && String(b).trim() !== '') return na - nb;
  return String(a).localeCompare(String(b), 'zh-CN');
}

/**
 * Mount a sortable table into container.
 * options: { columns, rows, maxHeight?, caption?, interactive? }
 */
export function mountTable(container, options) {
  const rows = Array.isArray(options.rows) ? options.rows.filter((row) => row && typeof row === 'object') : [];
  const columns = Array.isArray(options.columns) && options.columns.length ? options.columns : inferColumns(rows);
  const interactive = options.interactive !== false;
  container.innerHTML = '';
  if (!rows.length) {
    const empty = document.createElement('div');
    empty.className = 'dr-view-empty';
    empty.textContent = '该数据集没有可展示的行。';
    container.appendChild(empty);
    return;
  }

  const wrap = document.createElement('div');
  wrap.className = 'dr-table-wrap';
  if (options.maxHeight) wrap.style.maxHeight = `${Number(options.maxHeight)}px`;

  const table = document.createElement('table');
  table.className = 'dr-data-table';
  if (options.caption) {
    const caption = document.createElement('caption');
    caption.className = 'dr-sr-only';
    caption.textContent = options.caption;
    table.appendChild(caption);
  }
  const thead = document.createElement('thead');
  const headRow = document.createElement('tr');
  const preferredSort = options.defaultSort && typeof options.defaultSort === 'object' ? options.defaultSort : undefined;
  const preferredField = preferredSort?.field || preferredSort?.key;
  let sortState = preferredField && columns.some((column) => column.key === preferredField)
    ? { key: preferredField, direction: preferredSort.direction === 'asc' || preferredSort.dir === 'asc' ? 'asc' : 'desc' }
    : { key: null, direction: null };
  let displayRows = rows.slice();

  const renderBody = () => {
    if (sortState.key) {
      const column = columns.find((candidate) => candidate.key === sortState.key);
      if (column) {
        const factor = sortState.direction === 'desc' ? -1 : 1;
        displayRows = rows.slice().sort((a, b) => compareValues(a[column.key], b[column.key]) * factor);
      }
    } else {
      displayRows = rows.slice();
    }
    const tbody = document.createElement('tbody');
    const fragment = document.createDocumentFragment();
    for (const row of displayRows) {
      const tr = document.createElement('tr');
      for (const column of columns) {
        const value = row[column.key];
        const td = document.createElement('td');
        const numeric = typeof value === 'number' || (column.format && ['percent', 'percentage-points', 'currency', 'compact', 'fixed', 'integer'].includes(typeof column.format === 'string' ? column.format : column.format.style));
        const isNumericFormat = column.format && typeof column.format === 'object'
          ? ['percent', 'percentage-points', 'currency', 'compact', 'fixed', 'integer'].includes(column.format.style)
          : ['percent', 'percentage-points', 'currency', 'compact', 'fixed', 'integer'].includes(column.format);
        const align = column.align || (numeric || isNumericFormat ? 'right' : 'left');
        td.className = `dr-cell dr-align-${align}${value === null || value === undefined ? ' dr-cell-empty' : ''}`;
        if (column.badges && Object.prototype.hasOwnProperty.call(column.badges, String(value))) {
          const tone = column.badges[String(value)];
          td.innerHTML = `<span class="dr-badge dr-badge-${escapeHtml(tone)}"><span class="dr-badge-dot"></span>${escapeHtml(value)}</span>`;
        } else if (value === null || value === undefined || value === '') {
          td.textContent = EMPTY;
        } else if (column.format) {
          td.textContent = formatValue(value, column.format);
        } else {
          td.textContent = String(value);
        }
        if (column.width) td.style.minWidth = `${Number(column.width)}px`;
        tr.appendChild(td);
      }
      fragment.appendChild(tr);
    }
    tbody.appendChild(fragment);
    const oldBody = table.querySelector('tbody');
    if (oldBody) oldBody.replaceWith(tbody);
    else table.appendChild(tbody);
  };

  for (const column of columns) {
    const th = document.createElement('th');
    th.scope = 'col';
    const isNumeric = column.format && (typeof column.format === 'string'
      ? ['percent', 'percentage-points', 'currency', 'compact', 'fixed', 'integer'].includes(column.format)
      : ['percent', 'percentage-points', 'currency', 'compact', 'fixed', 'integer'].includes(column.format.style));
    const align = column.align || (isNumeric ? 'right' : 'left');
    th.className = `dr-th dr-align-${align}`;
    if (interactive) {
      const button = document.createElement('button');
      button.type = 'button';
      button.className = 'dr-sort-btn';
      button.innerHTML = `<span>${escapeHtml(column.label ?? column.key)}</span><span class="dr-sort-icon" aria-hidden="true"></span>`;
      button.addEventListener('click', () => {
        const order = ['asc', 'desc', null];
        const current = sortState.key === column.key ? sortState.direction : null;
        const next = order[(order.indexOf(current) + 1) % order.length];
        sortState = next ? { key: column.key, direction: next } : { key: null, direction: null };
        thead.querySelectorAll('th').forEach((cell) => cell.removeAttribute('aria-sort'));
        if (next) th.setAttribute('aria-sort', next === 'asc' ? 'ascending' : 'descending');
        button.dataset.direction = next || '';
        renderBody();
      });
      if (sortState.key === column.key) {
        th.setAttribute('aria-sort', sortState.direction === 'asc' ? 'ascending' : 'descending');
        button.dataset.direction = sortState.direction;
      }
      th.appendChild(button);
    } else {
      th.textContent = column.label ?? column.key;
    }
    headRow.appendChild(th);
  }
  thead.appendChild(headRow);
  table.appendChild(thead);
  renderBody();
  wrap.appendChild(table);
  container.appendChild(wrap);
}
