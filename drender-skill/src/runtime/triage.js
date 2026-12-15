/**
 * 数据排查图 · 缩进推理流（Indented Reasoning Flow）+ 可自定义的节点详情
 *
 * 主流程用语义化 DOM 绘制：每个节点是一张可从键盘聚焦的卡片，按层级缩进；
 * 彩色圆角连线由一层 SVG 叠加绘制。状态只来自数据快照：
 *   root（现象，红）/ active（命中下钻，蓝）/ lead（聚焦根因，绿白）
 *   / pruned（已剪枝，淡灰）/ rootcause（已锁定，绿底）
 *
 * 交互只有一个：点击/键盘选择节点，只移动单选高亮，并把下方内容框切换成该节点的
 * 自定义详情模板（可放 <dr-sql>、<dr-chart>、<dr-table>、指标卡、任意 HTML）与结论。
 * 不收起、不展开、不修改任何节点状态。
 */
import { escapeHtml } from './format.js';

const TONE = {
  root: { badge: '', rail: '#2563EB' },
  active: { badge: '命中下钻', rail: '#2563EB' },
  lead: { badge: '聚焦根因', rail: '#10B981' },
  pruned: { badge: '已剪枝', rail: '#CBD5E1' },
  rootcause: { badge: '已锁定', rail: '#059669' },
};

let instanceCounter = 0;

const fmt = (value) => String(Number(Number(value).toFixed(2)));

/* ------------------------------------------------------------------------- */
/* Tree normalization + tone rules                                           */
/* ------------------------------------------------------------------------- */

function normalizeTree(spec) {
  let counter = 0;
  const visit = (raw) => {
    const source = raw && typeof raw === 'object' ? raw : {};
    const node = { ...source };
    node.id = String(node.id ?? `triage-node-${++counter}`);
    node.status = node.status ?? 'active';
    node.children = Array.isArray(node.children) ? node.children.map(visit) : [];
    return node;
  };
  return visit(spec.root || { label: spec.title || '排查图', status: 'active', children: [] });
}

function toneOf(node, kind) {
  if (kind === 'root') return 'root';
  if (node.status === 'pruned') return 'pruned';
  if (node.status === 'root-cause') return 'rootcause';
  // 只让直接托着根因的那一层变成绿白聚焦态；更上游保持蓝色。
  if (kind === 'internal' && node.children.some((child) => child.status === 'root-cause')) return 'lead';
  return 'active';
}

function nodeProcess(node) {
  return String(node.process ?? node.summary ?? node.core ?? node.delta ?? '');
}

function nodeConclusion(node) {
  return String(node.conclusion ?? node.verdict ?? '');
}

function nodeViewKey(node) {
  if (node.view !== undefined) return String(node.view ?? '');
  return String(node.id ?? '');
}

function collectRows(root) {
  let index = 0;
  const rows = [];
  const walk = (node, depth, parent) => {
    const kind = depth === 0 ? 'root' : node.children.length ? 'internal' : 'leaf';
    const tone = toneOf(node, kind);
    const row = {
      id: node.id,
      index: index++,
      node,
      kind,
      depth,
      parent,
      tone,
      label: String(node.label ?? ''),
      children: [],
    };
    rows.push(row);
    if (parent) parent.children.push(row);
    for (const child of node.children) walk(child, depth + 1, row);
    return row;
  };
  const rootRow = walk(root, 0, null);
  return { rows, rootRow };
}

function badgeText(row) {
  if (row.kind === 'root') return '';
  const custom = row.node.badge;
  if (custom !== undefined) return String(custom ?? '');
  return TONE[row.tone]?.badge || '';
}

function statusLabel(row) {
  if (row.kind === 'root') return '现象节点';
  return badgeText(row) || TONE[row.tone]?.badge || row.node.status || 'active';
}

/* ------------------------------------------------------------------------- */
/* Mount                                                                     */
/* ------------------------------------------------------------------------- */

export function mountTriage(root, rawSpec, options = {}) {
  if (!root) return undefined;
  const spec = rawSpec || {};
  instanceCounter += 1;
  const uid = instanceCounter;
  const selectable = spec.selectable !== false && spec.interactive !== false;
  const templates = options && options.templates instanceof Map ? options.templates : new Map();
  if (!root.classList.contains('dr-triage')) root.classList.add('dr-triage');
  const titleId = `dr-triage-title-${uid}`;
  root.setAttribute('aria-labelledby', titleId);

  const rootNode = normalizeTree(spec);
  const { rows, rootRow } = collectRows(rootNode);
  const byId = new Map(rows.map((row) => [row.id, row]));
  let selectedId = null;
  let destroyed = false;
  let resizeObserver;
  let railFrame = 0;
  const listeners = new AbortController();

  const title = String(spec.title || '数据排查图');
  const subtitle = spec.subtitle ? String(spec.subtitle) : '';
  const legend = spec.legend === false ? '' : `<ul class="dr-triage-legend" aria-label="图例">
      <li class="dr-triage-legend-active"><span class="dr-legend-dot" aria-hidden="true"></span>命中下钻</li>
      <li class="dr-triage-legend-pruned"><span class="dr-legend-dot" aria-hidden="true"></span>已剪枝</li>
      <li class="dr-triage-legend-root"><span class="dr-legend-dot" aria-hidden="true"></span>根因锁定</li>
    </ul>`;
  const defaultHint = '点击任意节点，在下方查看它的详细排查过程与结论；选中只移动高亮，不改变节点状态。';

  /* ---- main flow markup ------------------------------------------------- */

  const renderBadge = (row) => {
    const badge = badgeText(row);
    return badge ? `<span class="dr-flow-badge">${escapeHtml(badge)}</span>` : '';
  };
  const renderNodeInner = (row) => {
    const process = nodeProcess(row.node);
    const conclusion = nodeConclusion(row.node);
    if (row.kind === 'root') {
      const tag = row.node.tag === undefined ? '现象' : String(row.node.tag ?? '');
      const titleRow = `<span class="dr-flow-row"><span class="dr-flow-title">${tag ? `<span class="dr-flow-tag">${escapeHtml(tag)}</span>` : ''}${escapeHtml(row.label)}</span></span>`;
      return `${titleRow}${process ? `<span class="dr-flow-summary">${escapeHtml(process)}</span>` : ''}`;
    }
    const titleRow = `<span class="dr-flow-row"><span class="dr-flow-title">${escapeHtml(row.label)}</span>${renderBadge(row)}</span>`;
    if (row.tone === 'active' || row.tone === 'lead') {
      return `${titleRow}
        <span class="dr-flow-process"><span class="dr-flow-key">过程：</span>${escapeHtml(process)}</span>
        <span class="dr-flow-conclusion"><span class="dr-flow-key">结论：</span>${escapeHtml(conclusion)}</span>`;
    }
    return `${titleRow}
      <span class="dr-flow-compact"><span class="dr-flow-key">过程：</span>${escapeHtml(process)}<span class="dr-flow-arrow" aria-hidden="true"> → </span><span class="dr-flow-key">结论：</span>${escapeHtml(conclusion)}</span>`;
  };
  const renderNode = (row, selected) => {
    const attrs = [
      `class="dr-flow-node dr-flow-node--${row.tone}${selected ? ' is-selected' : ''}"`,
      `data-dr-node-id="${escapeHtml(row.id)}"`,
      `data-tone="${row.tone}"`,
    ];
    if (row.kind === 'root') attrs.push('data-dr-root-node');
    if (selectable) attrs.push('type="button"', `aria-pressed="${selected ? 'true' : 'false'}"`);
    else attrs.push('aria-disabled="true"');
    const tag = selectable ? 'button' : 'div';
    return `<${tag} ${attrs.join(' ')}>${renderNodeInner(row)}</${tag}>`;
  };
  const renderBranch = (row) => {
    const kids = row.children.length
      ? `<div class="dr-flow-children">${row.children.map((child) => `<div class="dr-flow-item" data-dr-flow-item="${escapeHtml(child.id)}">${renderBranch(child)}</div>`).join('')}</div>`
      : '';
    return `<div class="dr-flow-branch" data-dr-branch="${escapeHtml(row.id)}">${renderNode(row, false)}${kids}</div>`;
  };

  const initialHint = String(spec.selectionHint ?? defaultHint);
  root.innerHTML = `<header class="dr-triage-head">
      <div class="dr-triage-heading">
        <h3 class="dr-triage-title" id="${titleId}">${escapeHtml(title)}</h3>
        ${subtitle ? `<p class="dr-triage-sub">${escapeHtml(subtitle)}</p>` : ''}
      </div>
      ${legend}
    </header>
    <div class="dr-triage-main">
      <div class="dr-triage-flow-wrap">
        <div class="dr-flow-canvas" data-dr-flow-canvas role="group" aria-label="${escapeHtml(title)}的缩进推理流程">
          <svg class="dr-flow-lines" aria-hidden="true" focusable="false"></svg>
          <div class="dr-flow-tree" data-dr-flow-tree>${renderBranch(rootRow)}</div>
        </div>
      </div>
      <div class="dr-triage-foot">
        <p class="dr-triage-selection" data-dr-triage-selection>${escapeHtml(initialHint)}</p>
        ${spec.caption ? `<p class="dr-triage-caption">${escapeHtml(spec.caption)}</p>` : ''}
      </div>
    </div>
    <section class="dr-triage-detail" data-dr-triage-detail aria-label="所选节点的详细排查过程与结论"></section>
    <pre class="dr-sr-only" data-dr-triage-summary></pre>
    <div class="dr-sr-only" role="status" aria-live="polite" data-dr-triage-live></div>`;

  const flowCanvas = root.querySelector('[data-dr-flow-canvas]');
  const linesSvg = root.querySelector('.dr-flow-lines');
  const selectionNode = root.querySelector('[data-dr-triage-selection]');
  const detailNode = root.querySelector('[data-dr-triage-detail]');
  const summaryNode = root.querySelector('[data-dr-triage-summary]');
  const liveNode = root.querySelector('[data-dr-triage-live]');
  const buttons = Array.from(root.querySelectorAll('[data-dr-node-id]'));
  const buttonById = new Map(buttons.map((button) => [button.dataset.drNodeId, button]));
  const branches = new Map(Array.from(root.querySelectorAll('[data-dr-branch]')).map((branch) => [branch.dataset.drBranch, branch]));

  /* ---- SVG flow connectors --------------------------------------------- */

  const drawRails = () => {
    if (destroyed || !flowCanvas || !linesSvg || !flowCanvas.isConnected) return;
    const canvasRect = flowCanvas.getBoundingClientRect();
    if (!canvasRect.width) return;
    const paths = [];
    for (const row of rows) {
      if (!row.children.length) continue;
      const button = buttonById.get(row.id);
      if (!button) continue;
      const pRect = button.getBoundingClientRect();
      let previousElbow = pRect.bottom;
      for (const child of row.children) {
        const childButton = buttonById.get(child.id);
        if (!childButton) continue;
        const cRect = childButton.getBoundingClientRect();
        const step = cRect.left - pRect.left;
        const spineOffset = Math.max(6, Math.min(20, step * 0.4));
        const spineX = pRect.left - canvasRect.left + spineOffset;
        const elbowGlobal = cRect.top + Math.min(30, cRect.height * 0.5);
        const startY = previousElbow - canvasRect.top;
        const endY = elbowGlobal - canvasRect.top;
        const childLeft = cRect.left - canvasRect.left;
        const bend = Math.min(8, Math.max(3, (childLeft - spineX) * 0.36));
        const tone = TONE[child.tone] || TONE.active;
        if (endY > startY + 0.5) {
          const d = `M ${fmt(spineX)} ${fmt(startY)} L ${fmt(spineX)} ${fmt(endY - bend)} Q ${fmt(spineX)} ${fmt(endY)} ${fmt(spineX + bend)} ${fmt(endY)} L ${fmt(childLeft)} ${fmt(endY)}`;
          paths.push(`<path d="${d}" fill="none" stroke="${tone.rail}" stroke-width="${child.tone === 'pruned' ? 1.5 : 2}" stroke-linecap="round" stroke-linejoin="round" opacity="${child.tone === 'pruned' ? 0.82 : 1}"/>`);
        } else {
          paths.push(`<path d="M ${fmt(spineX)} ${fmt(endY)} L ${fmt(childLeft)} ${fmt(endY)}" fill="none" stroke="${tone.rail}" stroke-width="${child.tone === 'pruned' ? 1.5 : 1.8}" stroke-linecap="round" opacity="${child.tone === 'pruned' ? 0.82 : 0.9}"/>`);
        }
        previousElbow = elbowGlobal;
      }
    }
    const w = flowCanvas.offsetWidth;
    const h = flowCanvas.offsetHeight;
    linesSvg.setAttribute('width', w);
    linesSvg.setAttribute('height', h);
    linesSvg.setAttribute('viewBox', `0 0 ${w} ${h}`);
    linesSvg.innerHTML = paths.join('');
  };
  const scheduleRails = () => {
    if (destroyed || railFrame) return;
    railFrame = requestAnimationFrame(() => {
      railFrame = 0;
      try { drawRails(); } catch { /* layout not ready */ }
    });
  };

  /* ---- Detail panel: selected node's custom content + conclusion -------- */

  const emptyDetailMarkup = () => `<div class="dr-triage-detail-empty">
      <div class="dr-triage-detail-mark" aria-hidden="true">
        <svg viewBox="0 0 180 54" width="180" height="54" fill="none">
          <rect x="1" y="3" width="178" height="48" rx="11" fill="#F8FAFC" stroke="#E2E8F0"/>
          <rect x="13" y="12" width="46" height="30" rx="6" fill="#EFF6FF" stroke="#BFDBFE"/>
          <path d="M21 33 L29 26 L37 30 L49 19" stroke="#60A5FA" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>
          <circle cx="49" cy="19" r="2.6" fill="#3B82F6"/>
          <rect x="70" y="15" width="38" height="6" rx="3" fill="#CBD5E1"/>
          <rect x="70" y="26" width="58" height="4.5" rx="2.25" fill="#E2E8F0"/>
          <rect x="70" y="35" width="32" height="4.5" rx="2.25" fill="#E2E8F0"/>
          <rect x="143" y="15" width="24" height="8" rx="4" fill="#DBEAFE"/>
          <rect x="143" y="28" width="24" height="8" rx="4" fill="#D1FAE5"/>
        </svg>
      </div>
      <p class="dr-triage-detail-lead">点击上方任意节点，查看该节点的详细排查过程</p>
      <p class="dr-triage-detail-desc">每个节点都可以配置独立的详情内容：SQL 证据卡、数据明细、图表、指标卡或任意 HTML。选中后，这里会展示对应的过程、证据与结论。</p>
      <ul class="dr-triage-detail-hints" aria-label="详情区可放入的内容">
        <li>SQL 证据卡</li><li>数据明细</li><li>图表</li><li>自定义 HTML</li>
      </ul>
    </div>`;

  const writeDetail = () => {
    if (!detailNode) return;
    const row = selectedId !== null ? byId.get(selectedId) : null;
    if (!row) {
      detailNode.innerHTML = emptyDetailMarkup();
      return;
    }
    const tone = row.tone;
    const badge = badgeText(row);
    const viewKey = nodeViewKey(row.node);
    const source = viewKey ? templates.get(viewKey) : null;
    detailNode.innerHTML = `<div class="dr-triage-detail-head">
        <div class="dr-triage-detail-heading">
          <div class="dr-triage-detail-kicker"><span class="dr-kicker-mark" aria-hidden="true"></span>排查过程 · 详细证据</div>
          <h4 class="dr-triage-detail-title">${escapeHtml(row.label)}</h4>
        </div>
        <div class="dr-triage-detail-meta">
          <span class="dr-flow-badge dr-flow-badge--${tone}">${escapeHtml(badge || statusLabel(row))}</span>
        </div>
      </div>
      <div class="dr-triage-detail-body" data-dr-triage-detail-body></div>
      <div class="dr-triage-conclusion dr-triage-conclusion--${tone}" data-dr-triage-conclusion="${escapeHtml(tone)}">
        <div class="dr-conclusion-label">结论</div>
        <p class="dr-conclusion-text">${escapeHtml(nodeConclusion(row.node) || '—')}</p>
      </div>`;
    const body = detailNode.querySelector('[data-dr-triage-detail-body]');
    if (!body) return;
    if (source) {
      body.dataset.drTriageView = viewKey;
      body.appendChild(source.cloneNode(true));
    } else {
      body.classList.add('is-missing');
      body.innerHTML = `<div class="dr-triage-detail-missing">
          <p class="dr-triage-detail-missing-title">该节点暂未配置详细排查内容</p>
          <p>在 <code>&lt;dr-triage&gt;</code> 内加入 <code>&lt;template data-dr-triage-view="${escapeHtml(viewKey || '节点id')}"&gt;…&lt;/template&gt;</code>，即可在该节点被选中时展示自定义的 SQL、数据、图表或任意 HTML${viewKey ? '' : '（当前节点没有 id，建议显式填写）'}。</p>
        </div>`;
    }
  };

  /* ---- Selection sync (the only interaction state) ----------------------- */

  const srSummary = () => {
    const lines = rows.map((row) => {
      const indent = '　'.repeat(row.depth);
      const selected = row.id === selectedId ? '【当前选中】' : '';
      const parts = [];
      if (nodeProcess(row.node)) parts.push(`过程：${nodeProcess(row.node)}`);
      if (nodeConclusion(row.node)) parts.push(`结论：${nodeConclusion(row.node)}`);
      return `${indent}- ${selected}${row.label}（${statusLabel(row)}）。${parts.join('；')}`;
    });
    const row = selectedId !== null ? byId.get(selectedId) : null;
    let extra = '';
    if (row) {
      const viewKey = nodeViewKey(row.node);
      if (viewKey && templates.has(viewKey)) extra = `\n\n当前选中节点已在下方内容框展示自定义详细证据，节点结论：${nodeConclusion(row.node)}`;
    }
    return `数据排查图文字版（只读，状态来自数据快照）：\n${lines.join('\n')}${extra}`;
  };

  const syncSelection = () => {
    for (const button of buttons) {
      const selected = button.dataset.drNodeId === selectedId;
      button.classList.toggle('is-selected', selected);
      if (selectable) button.setAttribute('aria-pressed', selected ? 'true' : 'false');
    }
    const row = selectedId !== null ? byId.get(selectedId) : null;
    if (selectionNode) {
      selectionNode.textContent = row ? `已选中：${row.label}（${statusLabel(row)}）` : initialHint;
      selectionNode.classList.toggle('is-placeholder', !row);
    }
    if (summaryNode) summaryNode.textContent = srSummary();
    writeDetail();
  };

  /* ---- Events ------------------------------------------------------------ */

  const select = async (id) => {
    if (!selectable || destroyed) return;
    const key = String(id);
    const row = byId.get(key);
    if (!row || selectedId === key) return;
    selectedId = key;
    if (liveNode) liveNode.textContent = `已选中：${row.label}（${statusLabel(row)}）`;
    syncSelection();
    scheduleRails();
    root.dispatchEvent(new CustomEvent('dr-triage-select', {
      bubbles: true,
      detail: { id: row.id, label: row.label, status: row.node.status, tone: row.tone, kind: row.kind, node: row.node },
    }));
  };
  const clearSelection = async () => {
    if (destroyed || selectedId === null) return;
    const previous = selectedId;
    selectedId = null;
    if (liveNode) liveNode.textContent = '已取消选择';
    syncSelection();
    scheduleRails();
    root.dispatchEvent(new CustomEvent('dr-triage-select', {
      bubbles: true,
      detail: { id: null, previousId: previous },
    }));
  };

  flowCanvas?.addEventListener('click', (event) => {
    if (!selectable) return;
    const button = event.target?.closest?.('.dr-flow-node');
    if (button && flowCanvas.contains(button)) {
      const id = button.dataset.drNodeId;
      if (id) select(id);
      return;
    }
    if (!event.target?.closest?.('.dr-flow-node') && selectedId !== null) clearSelection();
  }, { signal: listeners.signal });

  flowCanvas?.addEventListener('keydown', (event) => {
    if (!selectable) return;
    const target = event.target?.closest?.('.dr-flow-node');
    if (!target) return;
    const index = buttons.indexOf(target);
    if (index < 0) return;
    let next = -1;
    if (event.key === 'ArrowDown') next = Math.min(buttons.length - 1, index + 1);
    else if (event.key === 'ArrowUp') next = Math.max(0, index - 1);
    else if (event.key === 'Home') next = 0;
    else if (event.key === 'End') next = buttons.length - 1;
    if (next >= 0 && next !== index) {
      event.preventDefault();
      buttons[next].focus();
    }
  }, { signal: listeners.signal });

  root.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && selectedId !== null) {
      event.preventDefault();
      clearSelection();
    }
  }, { signal: listeners.signal });

  window.addEventListener('resize', scheduleRails, { passive: true, signal: listeners.signal });

  if (typeof ResizeObserver !== 'undefined' && flowCanvas) {
    resizeObserver = new ResizeObserver(scheduleRails);
    resizeObserver.observe(flowCanvas);
  }

  const controller = {
    get rows() { return rows; },
    get state() { return { selectedId }; },
    select,
    clearSelection,
    destroy() {
      if (destroyed) return;
      destroyed = true;
      listeners.abort();
      try { resizeObserver?.disconnect(); } catch { /* ignore */ }
      if (railFrame) cancelAnimationFrame(railFrame);
    },
  };
  root.__drTriage = controller;
  syncSelection();
  scheduleRails();
  try {
    if (document.fonts?.ready) {
      document.fonts.ready.then(() => { if (!destroyed) scheduleRails(); }).catch(() => {});
    }
  } catch { /* fonts API unavailable */ }
  return controller;
}
