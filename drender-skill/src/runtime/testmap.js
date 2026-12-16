/**
 * 数据测试用例图 · XMind 风格思维导图
 *
 * 中心主题 + 左右分布的彩色分支。非根节点就是一条数据测试用例：
 * code（用例编号）、priority（优先级）、expected（预期断言）、result（结果，可选）。
 * 树形结构与 <dr-triage> 同构：父节点沿彩色曲线向外展开，子用例挂在对应分支下。
 * 布局由 DOM 完成，连接曲线由一层 SVG 按真实几何绘制；窄屏在卡片内横向平移，
 * 不会撑破页面。节点信息同时写入隐藏文字大纲，供读屏器顺序阅读。
 */
import { escapeHtml } from './format.js';

const PALETTE = ['blue', 'teal', 'amber', 'rose', 'violet', 'cyan', 'emerald', 'orange'];
const TONES = {
  blue: { rail: '#3b82f6', accent: '#2563eb' },
  teal: { rail: '#14b8a6', accent: '#0d9488' },
  amber: { rail: '#f59e0b', accent: '#d97706' },
  rose: { rail: '#fb7185', accent: '#e11d48' },
  violet: { rail: '#8b5cf6', accent: '#7c3aed' },
  cyan: { rail: '#0ea5e9', accent: '#0284c7' },
  emerald: { rail: '#10b981', accent: '#059669' },
  orange: { rail: '#fb923c', accent: '#ea580c' },
};
const RESULTS = {
  pass: '通过',
  fail: '未通过',
  pending: '待执行',
  blocked: '阻塞',
};
const RESULT_ICONS = {
  pass: '<svg viewBox="0 0 16 16" aria-hidden="true"><circle cx="8" cy="8" r="7" fill="currentColor"/><path d="M4.7 8.2l2.1 2.1 4.5-4.7" fill="none" stroke="#fff" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  fail: '<svg viewBox="0 0 16 16" aria-hidden="true"><circle cx="8" cy="8" r="7" fill="currentColor"/><path d="M5.5 5.5l5 5M10.5 5.5l-5 5" fill="none" stroke="#fff" stroke-width="1.8" stroke-linecap="round"/></svg>',
  pending: '<svg viewBox="0 0 16 16" aria-hidden="true"><circle cx="8" cy="8" r="7" fill="currentColor"/><path d="M8 4.4V8l2.3 1.5" fill="none" stroke="#fff" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  blocked: '<svg viewBox="0 0 16 16" aria-hidden="true"><circle cx="8" cy="8" r="7" fill="currentColor"/><path d="M5 8h6" fill="none" stroke="#fff" stroke-width="1.9" stroke-linecap="round"/></svg>',
};
const PRIORITY_PATTERN = /^P[0-3]$/;

let mapCounter = 0;
const fmt = (value) => String(Number(Number(value).toFixed(2)));

function subtreeWeight(node) {
  return 1 + node.children.reduce((total, child) => total + subtreeWeight(child), 0);
}

function normalizeTree(spec) {
  const rawRoot = spec && typeof spec.root === 'object' && !Array.isArray(spec.root) ? spec.root : null;
  if (!rawRoot) return { error: '缺少 root 中心主题配置。' };
  if (typeof rawRoot.label !== 'string' || !rawRoot.label.trim()) return { error: 'root.label 必须是非空字符串。' };

  let autoId = 0;
  const seen = new Set();
  const visit = (raw, depth, parentId, inherited) => {
    if (!raw || typeof raw !== 'object' || Array.isArray(raw)) throw new Error('每个节点都必须是对象。');
    if (typeof raw.label !== 'string' || !raw.label.trim()) throw new Error(`第 ${autoId + 1} 个节点缺少 label。`);
    let id;
    if (raw.id === undefined || raw.id === null) {
      do { id = `topic-${++autoId}`; } while (seen.has(id));
    } else {
      id = String(raw.id);
    }
    if (!id.trim()) throw new Error('节点 id 不能为空。');
    if (seen.has(id)) throw new Error(`节点 id 重复："${id}"。`);
    seen.add(id);
    const children = raw.children === undefined ? [] : raw.children;
    if (!Array.isArray(children)) throw new Error(`节点 ${id} 的 children 必须是数组。`);
    if (depth > 0) {
      if (typeof raw.code !== 'string' || !raw.code.trim()) throw new Error(`节点 ${id} 缺少 code（用例编号）。`);
      if (typeof raw.expected !== 'string' || !raw.expected.trim()) throw new Error(`节点 ${id} 缺少 expected（预期断言）。`);
      if (typeof raw.priority !== 'string' || !PRIORITY_PATTERN.test(raw.priority)) throw new Error(`节点 ${id} 的 priority 必须是 P0、P1、P2 或 P3。`);
      if (raw.result !== undefined && !Object.prototype.hasOwnProperty.call(RESULTS, raw.result)) throw new Error(`节点 ${id} 的 result 不支持 "${raw.result}"。`);
    }
    return {
      id,
      raw,
      label: raw.label,
      depth,
      parentId,
      tone: inherited,
      side: null,
      children: children.map((child) => visit(child, depth + 1, id, depth === 0 ? null : inherited)),
      rows: null,
    };
  };

  let root;
  try {
    root = visit(rawRoot, 0, null, null);
  } catch (error) {
    return { error: error && error.message ? error.message : String(error) };
  }

  // 顶层分支分配颜色与左右侧。显式 side 优先；其余按子树大小左右平衡。
  const topChildren = root.children;
  topChildren.forEach((child, index) => {
    child.tone = child.raw.color && TONES[child.raw.color] ? child.raw.color : PALETTE[index % PALETTE.length];
  });
  const weights = { left: 0, right: 0 };
  topChildren.forEach((child) => {
    const explicit = child.raw.side === 'left' || child.raw.side === 'right' ? child.raw.side : null;
    if (explicit) {
      child.side = explicit;
      weights[explicit] += subtreeWeight(child);
    }
  });
  topChildren.forEach((child) => {
    if (child.side) return;
    const side = weights.left < weights.right ? 'left' : weights.right < weights.left ? 'right' : 'right';
    child.side = side;
    weights[side] += subtreeWeight(child);
  });

  const rows = [];
  const rootRow = { id: root.id, node: root, depth: 0, parentId: null, tone: null, side: null, children: [] };
  const assign = (item, row, side, tone) => {
    item.side = side;
    item.tone = tone;
    row.side = side;
    row.tone = tone;
    row.children = item.children.map((child) => {
      const childRow = { id: child.id, node: child, depth: child.depth, parentId: item.id, tone, side, children: [] };
      rows.push(childRow);
      return assign(child, childRow, side, tone);
    });
    return row;
  };
  topChildren.forEach((child, index) => {
    const toneName = child.tone || PALETTE[index % PALETTE.length];
    const row = { id: child.id, node: child, depth: child.depth, parentId: root.id, tone: toneName, side: child.side, children: [] };
    rows.push(row);
    rootRow.children.push(row);
    assign(child, row, child.side, toneName);
  });
  return { root, rootRow, rows, error: null };
}

function renderResult(result) {
  if (!result) return '';
  return `<span class="dr-tm-result dr-tm-result--${result}">${RESULT_ICONS[result]}<span>${RESULTS[result]}</span></span>`;
}

function renderNode(row) {
  const { node, depth } = row;
  if (depth === 0) {
    const eyebrow = node.raw.eyebrow ? `<span class="dr-tm-root-eyebrow">${escapeHtml(node.raw.eyebrow)}</span>` : '';
    const meta = node.raw.meta ? `<span class="dr-tm-root-meta">${escapeHtml(node.raw.meta)}</span>` : '';
    return `<div class="dr-tm-node dr-tm-node--root" data-dr-tm-node="${escapeHtml(node.id)}" data-dr-tm-depth="0">${eyebrow}<span class="dr-tm-root-label">${escapeHtml(node.label)}</span>${meta}</div>`;
  }
  const primary = depth === 1;
  const code = `<span class="dr-tm-code">${escapeHtml(node.raw.code)}</span>`;
  const priority = `<span class="dr-tm-priority dr-tm-priority--${node.raw.priority.toLowerCase()}">${escapeHtml(node.raw.priority)}</span>`;
  const result = renderResult(node.raw.result);
  return `<div class="dr-tm-node ${primary ? 'dr-tm-node--primary' : 'dr-tm-node--case'} dr-tm-tone-${row.tone}" data-dr-tm-node="${escapeHtml(node.id)}" data-dr-tm-depth="${depth}" data-dr-tm-tone="${row.tone}">
      <div class="dr-tm-node-meta">${code}${priority}${result}</div>
      <div class="dr-tm-label">${escapeHtml(node.label)}</div>
      <div class="dr-tm-expected"><span class="dr-tm-expected-key">预期</span><span>${escapeHtml(node.raw.expected)}</span></div>
    </div>`;
}

function renderBranch(row) {
  const node = renderNode(row);
  if (!row.children.length) return `<div class="dr-tm-branch dr-tm-branch--${row.side}" data-dr-tm-branch="${escapeHtml(row.id)}">${node}</div>`;
  const children = `<div class="dr-tm-children">${row.children.map((child) => renderBranch(child)).join('')}</div>`;
  return `<div class="dr-tm-branch dr-tm-branch--${row.side}" data-dr-tm-branch="${escapeHtml(row.id)}">${row.side === 'left' ? `${children}${node}` : `${node}${children}`}</div>`;
}

function outlineText(rootRow) {
  const lines = [];
  const walk = (row, level) => {
    const { node } = row;
    if (row.depth === 0) {
      lines.push(`[中心主题] ${node.label}${node.raw.meta ? `（${node.raw.meta}）` : ''}`);
    } else {
      const result = node.raw.result ? ` · ${RESULTS[node.raw.result]}` : '';
      lines.push(`${'  '.repeat(level - 1)}- ${node.raw.code} [${node.raw.priority}${result}] ${node.label}；预期：${node.raw.expected}`);
    }
    row.children.forEach((child) => walk(child, level + 1));
  };
  walk(rootRow, 0);
  return lines.join('\n');
}

export function mountTestmap(root, rawSpec) {
  if (!root) return undefined;
  const spec = rawSpec || {};
  const uid = ++mapCounter;
  const normalized = normalizeTree(spec);
  if (normalized.error) {
    const box = document.createElement('div');
    box.className = 'dr-card dr-component-error';
    box.setAttribute('role', 'alert');
    box.innerHTML = `<strong>组件配置有误</strong><span>${escapeHtml(normalized.error)}</span>`;
    root.replaceChildren(box);
    return undefined;
  }
  const { rootRow, rows } = normalized;
  const title = String(spec.title || '数据测试用例图');
  const titleId = `dr-testmap-title-${uid}`;
  root.classList.add('dr-testmap');
  root.setAttribute('aria-labelledby', titleId);

  const caseRows = rows;
  const usedResults = [...new Set(caseRows.map((row) => row.node.raw.result).filter(Boolean))];
  const legend = usedResults.length
    ? `<ul class="dr-testmap-legend" aria-label="用例结果图例">${usedResults.map((result) => `<li class="dr-tm-legend-item dr-tm-result--${result}">${RESULT_ICONS[result]}<span>${RESULTS[result]}</span></li>`).join('')}</ul>`
    : '';
  const priorityCounts = ['P0', 'P1', 'P2', 'P3'].map((priority) => ({ priority, count: caseRows.filter((row) => row.node.raw.priority === priority).length })).filter((entry) => entry.count);
  const maxDepth = rows.reduce((max, row) => Math.max(max, row.depth), 0);
  const summaryBits = [
    `<span><strong>${caseRows.length}</strong> 条用例</span>`,
    `<span><strong>${maxDepth}</strong> 层分支</span>`,
    ...priorityCounts.map((entry) => `<span class="dr-tm-summary-priority dr-tm-priority--${entry.priority.toLowerCase()}">${entry.priority} <strong>${entry.count}</strong></span>`),
  ];
  const leftRows = rootRow.children.filter((row) => row.side === 'left');
  const rightRows = rootRow.children.filter((row) => row.side === 'right');

  root.innerHTML = `<header class="dr-testmap-head">
      <div class="dr-testmap-heading">
        <div class="dr-testmap-title-line">
          <h3 class="dr-testmap-title" id="${titleId}">${escapeHtml(title)}</h3>
          ${spec.revision ? `<span class="dr-testmap-revision">${escapeHtml(spec.revision)}</span>` : ''}
        </div>
        ${spec.subtitle ? `<p class="dr-testmap-sub">${escapeHtml(spec.subtitle)}</p>` : ''}
      </div>
      ${legend}
    </header>
    <div class="dr-testmap-scroll" data-dr-testmap-scroll role="group" aria-label="${escapeHtml(title)}；可用方向键或触控横向平移画布">
      <div class="dr-testmap-board" data-dr-testmap-board aria-hidden="true">
        <svg class="dr-testmap-lines" aria-hidden="true" focusable="false"></svg>
        <div class="dr-tm-side dr-tm-side--left" data-dr-tm-side="left">${leftRows.map((row) => renderBranch(row)).join('')}</div>
        ${renderNode(rootRow)}
        <div class="dr-tm-side dr-tm-side--right" data-dr-tm-side="right">${rightRows.map((row) => renderBranch(row)).join('')}</div>
      </div>
    </div>
    <footer class="dr-testmap-foot">
      ${spec.caption ? `<p class="dr-testmap-caption">${escapeHtml(spec.caption)}</p>` : ''}
      <span class="dr-testmap-pan-hint" aria-hidden="true">左右滑动查看全图</span>
      <div class="dr-testmap-summary">${summaryBits.join('')}</div>
    </footer>
    <pre class="dr-sr-only" data-dr-testmap-outline>${escapeHtml(outlineText(rootRow))}</pre>`;

  const board = root.querySelector('[data-dr-testmap-board]');
  const scroller = root.querySelector('[data-dr-testmap-scroll]');
  const linesSvg = root.querySelector('.dr-testmap-lines');
  const nodeEls = new Map(Array.from(root.querySelectorAll('[data-dr-tm-node]')).map((element) => [element.dataset.drTmNode, element]));
  const rootNodeEl = nodeEls.get(rootRow.id);

  let destroyed = false;
  let railFrame = 0;
  let resizeObserver;
  const viewportEvents = new AbortController();
  let centered = false;
  let lastClientWidth = 0;

  const boardRectOf = (element, boardRect) => {
    const rect = element.getBoundingClientRect();
    return {
      left: rect.left - boardRect.left,
      right: rect.right - boardRect.left,
      top: rect.top - boardRect.top,
      bottom: rect.bottom - boardRect.top,
      cy: rect.top - boardRect.top + rect.height / 2,
      width: rect.width,
      height: rect.height,
    };
  };

  const drawRails = () => {
    if (destroyed || !board || !linesSvg || !board.isConnected) return;
    const boardRect = board.getBoundingClientRect();
    if (!boardRect.width) return;
    const paths = [];
    for (const row of rows) {
      if (!row.parentId) continue;
      const parent = nodeEls.get(row.parentId);
      const child = nodeEls.get(row.id);
      if (!parent || !child) continue;
      const p = boardRectOf(parent, boardRect);
      const c = boardRectOf(child, boardRect);
      const toRight = c.left >= p.right - 1;
      const toLeft = c.right <= p.left + 1;
      if (!toRight && !toLeft) continue;
      const sx = toRight ? p.right : p.left;
      const ex = toRight ? c.left : c.right;
      const dx = ex - sx;
      const c1 = sx + dx * 0.48;
      const c2 = ex - dx * 0.48;
      const d = `M ${fmt(sx)} ${fmt(p.cy)} C ${fmt(c1)} ${fmt(p.cy)} ${fmt(c2)} ${fmt(c.cy)} ${fmt(ex)} ${fmt(c.cy)}`;
      const tone = TONES[row.tone] || TONES.blue;
      const primary = row.depth === 1;
      paths.push(`<path d="${d}" fill="none" stroke="${tone.rail}" stroke-width="${primary ? '2.8' : '1.9'}" stroke-linecap="round" opacity="${primary ? '0.94' : '0.86'}"/>`);
    }
    const width = board.offsetWidth;
    const height = board.offsetHeight;
    linesSvg.setAttribute('width', width);
    linesSvg.setAttribute('height', height);
    linesSvg.setAttribute('viewBox', `0 0 ${width} ${height}`);
    linesSvg.innerHTML = paths.join('');
  };

  const updateOverflow = () => {
    if (destroyed || !scroller) return;
    const width = scroller.clientWidth;
    const overflow = scroller.scrollWidth > width + 1;
    root.classList.toggle('is-scrollable', overflow);
    if (overflow) scroller.setAttribute('tabindex', '0');
    else scroller.removeAttribute('tabindex');
    if (!centered || Math.abs(width - lastClientWidth) > 1) {
      if (overflow && rootNodeEl) {
        // 初始视野对准中心主题，左右分支可继续平移查看。
        const scrollerRect = scroller.getBoundingClientRect();
        const rootRect = rootNodeEl.getBoundingClientRect();
        const rootCenter = rootRect.left - scrollerRect.left + scroller.scrollLeft + rootRect.width / 2;
        scroller.scrollLeft = Math.max(0, Math.round(rootCenter - width / 2));
      }
      lastClientWidth = width;
      centered = true;
    }
  };

  const scheduleRails = () => {
    if (destroyed || railFrame) return;
    railFrame = requestAnimationFrame(() => {
      railFrame = 0;
      try {
        updateOverflow();
        drawRails();
      } catch { /* 布局尚未完成时下一帧或 ResizeObserver 会重试 */ }
    });
  };

  if (typeof ResizeObserver !== 'undefined') {
    resizeObserver = new ResizeObserver(scheduleRails);
    resizeObserver.observe(board);
    resizeObserver.observe(scroller);
  }
  window.addEventListener('resize', scheduleRails, { passive: true, signal: viewportEvents.signal });
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(scheduleRails).catch(() => {});
  scheduleRails();

  const controller = {
    rows,
    rootRow,
    destroy() {
      if (destroyed) return;
      destroyed = true;
      if (railFrame) cancelAnimationFrame(railFrame);
      if (resizeObserver) resizeObserver.disconnect();
      viewportEvents.abort();
    },
    redraw: scheduleRails,
  };
  root.__drTestmap = controller;
  return controller;
}
