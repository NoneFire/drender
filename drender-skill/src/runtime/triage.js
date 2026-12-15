/**
 * 数据排查树 · AntV G6 canvas
 *
 * 读法：中间层级是一条缩进线索（标题 + 结论摘要），只在叶子节点落成卡片，
 * 卡片上固定出现「名称 / 核心数据 / 剪枝状态」。根因路径变绿，剪枝分支变灰。
 *
 * 交互：点击任意节点只会选中它（单选框 + 底部读出行）。状态、剪枝结论、连线颜色
 * 全部是数据快照，不会因点击、收起或恢复而改变；点击空白处取消选择。
 */
import { escapeHtml } from './format.js';

const FONT = '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "PingFang SC", "Microsoft YaHei", sans-serif';
const BLUE = '#2563EB';
const GREEN = '#059669';
const RED = '#DC2626';

const TONE = {
  blue: { line: '#3B82F6', chipBg: '#EFF6FF', chipStroke: '#DBEAFE', text: '#1D4ED8', dot: '#3B82F6' },
  green: { line: '#059669', chipBg: '#ECFDF5', chipStroke: '#A7F3D0', text: '#047857', dot: '#10B981' },
  gray: { line: '#CBD5E1', chipBg: '#F1F5F9', chipStroke: '#E2E8F0', text: '#64748B', dot: '#94A3B8' },
};

const LEAF = {
  gray: {
    fill: '#FFFFFF', stroke: '#E2E8F0', lineWidth: 1.2, opacity: 0.94,
    title: '#475569', titleSize: 13, titleWeight: 600,
    core: '#64748B', coreWeight: 400, verdict: '#94A3B8', verdictWeight: 400, verdictSize: 11,
    pillBg: '#F1F5F9', pillText: '#64748B', pillWeight: 600, pill: '已剪枝', pillW: 48,
  },
  blue: {
    fill: '#EFF6FF', stroke: '#60A5FA', lineWidth: 1.5, opacity: 1,
    title: '#1E3A8A', titleSize: 13, titleWeight: 700,
    core: '#1D4ED8', coreWeight: 500, verdict: '#2563EB', verdictWeight: 500, verdictSize: 11,
    pillBg: '#DBEAFE', pillText: '#1D4ED8', pillWeight: 700, pill: '未剪枝', pillW: 48,
  },
  green: {
    fill: '#ECFDF5', stroke: '#10B981', lineWidth: 1.6, opacity: 1,
    title: '#064E3B', titleSize: 13.2, titleWeight: 700,
    core: '#065F46', coreWeight: 600, verdict: '#047857', verdictWeight: 500, verdictSize: 11.2,
    pillBg: '#D1FAE5', pillText: '#047857', pillWeight: 700, pill: '根因块', pillW: 52,
    shadowColor: 'rgba(5, 150, 105, 0.16)', shadowBlur: 10, shadowOffsetY: 3,
  },
};

const TOP = 12;
const GAP = 9;

let measureContext;
function measure(text, size, weight = 400) {
  if (!measureContext) measureContext = document.createElement('canvas').getContext('2d');
  measureContext.font = `${weight} ${size}px ${FONT}`;
  return measureContext.measureText(String(text ?? '')).width;
}

function normalizeTree(spec) {
  let counter = 0;
  const visit = (raw) => {
    const node = { ...raw };
    node.id = String(node.id ?? `triage-node-${++counter}`);
    node.children = Array.isArray(node.children) ? node.children.map(visit) : [];
    return node;
  };
  return visit(spec.root || { label: spec.title || '排查树', children: [] });
}

/**
 * Pure layout: statuses come from the data snapshot and never change on click.
 * The only interaction state is `selectedId`, which changes the selection ring only.
 */
function createLayout(root, selectedId) {
  const rows = [];
  const byId = new Map();
  const topRef = { value: TOP };

  function walk(node, depth, parent) {
    const hasChildren = node.children.length > 0;
    const kind = depth === 0 ? 'root' : hasChildren ? 'internal' : 'leaf';
    const top = topRef.value;
    const base = { id: node.id, node, kind, depth, top, parent, children: [], selected: node.id === selectedId };

    let tone = 'blue';
    if (kind === 'root') tone = 'blue';
    // Only the level that directly owns the root-cause block turns green; upstream levels stay blue.
    else if (kind === 'internal') tone = node.status === 'pruned' ? 'gray' : node.children.some((child) => child.status === 'root-cause') ? 'green' : 'blue';
    else if (node.status === 'root-cause') tone = 'green';
    else if (node.status === 'pruned') tone = 'gray';
    else tone = 'blue';

    if (kind === 'root') {
      const title = String(node.label ?? '');
      const delta = node.delta ? String(node.delta) : '';
      const titleW = measure(title, 12, 600);
      const pillW = Math.max(170, Math.ceil(titleW + 30));
      const deltaW = delta ? Math.ceil(measure(delta, 11.5, 600)) + 24 : 0;
      const width = pillW + (delta ? 10 + deltaW : 0);
      Object.assign(base, {
        left: 24, width, height: 26, pillW, deltaW, title, delta,
        spineX: 46, anchorY: top + 13, trunkStart: top + 26, tone,
      });
    } else if (kind === 'internal') {
      const title = String(node.label ?? '');
      const originalSummary = String(node.summary ?? '');
      const summary = tone === 'gray' && originalSummary && !originalSummary.startsWith('↳') ? `↳ ${originalSummary}` : originalSummary;
      const titleW = measure(title, 13, tone === 'gray' ? 500 : 600);
      const summaryW = Math.ceil(measure(summary, 11.5, tone === 'gray' ? 500 : 600));
      const chipW = summaryW + 24;
      if (parent) base.left = parent.spineX + 22;
      const width = Math.ceil(titleW + 10 + chipW + 4);
      Object.assign(base, {
        left: base.left, width, height: 26, title, titleW, summary, summaryW, chipW,
        tone: tone === 'gray' ? 'gray' : tone === 'green' ? 'green' : 'blue',
        spineX: base.left + 16, anchorY: top + 13,
        trunkStart: tone === 'gray' ? top + 13 : top + 24,
      });
    } else {
      const toneKey = tone === 'green' ? 'green' : tone === 'blue' ? 'blue' : 'gray';
      const look = LEAF[toneKey];
      if (parent) base.left = parent.spineX + 22;
      const title = String(node.label ?? '');
      const core = node.core ? `核心数据：${node.core}` : '';
      let verdict = '';
      if (toneKey === 'green') verdict = node.verdict ? `剪枝状态：${node.verdict}` : '';
      else if (toneKey === 'gray') verdict = node.verdict ? `剪枝结论：${node.verdict}` : '';
      else verdict = node.verdict ? `核验状态：${node.verdict}` : '';
      const height = toneKey === 'green' ? 72 : 62;
      const titleW = measure(title, look.titleSize, look.titleWeight);
      const coreW = core ? measure(core, 11.5, look.coreWeight) : 0;
      const verdictW = verdict ? measure(verdict, look.verdictSize, look.verdictWeight) : 0;
      const autoWidth = Math.ceil(Math.max(280, 13 + titleW + 11 + look.pillW + 13, coreW + 27, verdictW + 27));
      const width = Number.isFinite(Number(node.width)) ? Math.max(240, Number(node.width)) : autoWidth;
      Object.assign(base, {
        left: base.left, width, height, title, core, verdict, titleW,
        tone: toneKey,
        spineX: base.left + 16, anchorY: top + height / 2,
      });
    }

    topRef.value = top + base.height + GAP;
    rows.push(base);
    byId.set(base.id, base);
    if (parent) parent.children.push(base);

    // The full investigation path is always visible; there is no collapse/expand state.
    for (const child of node.children) walk(child, depth + 1, base);
    if (base.children.length) base.trunkEnd = base.children[base.children.length - 1].anchorY;
    return base;
  }

  walk(root, 0, null);
  return { rows, byId, height: Math.ceil(topRef.value - GAP + 16) };
}

function statusLabel(row) {
  if (row.kind === 'root') return '根节点';
  if (row.kind === 'internal') return row.node.status === 'pruned' ? '已剪枝分支' : '活跃分支';
  if (row.node.status === 'root-cause') return '根因块';
  return row.node.status === 'pruned' ? '已剪枝' : '未剪枝（活跃）';
}

function srSummary(rows, selectedId) {
  return rows.map((row) => {
    const node = row.node;
    const status = statusLabel(row);
    const indent = '　'.repeat(Math.max(0, row.depth));
    const extras = row.kind === 'internal' ? `：${row.summary || ''}` : row.kind === 'leaf' ? `。${row.core || ''}。${row.verdict || ''}` : row.delta ? `（${row.delta}）` : '';
    const selected = row.id === selectedId ? '【当前选中】' : '';
    return `${indent}- ${selected}${row.title || node.label}（${status}）${extras}`;
  }).join('\n');
}

let registered = false;
function ensureRegistered(G6) {
  if (registered) return;
  registered = true;

  class DrTriageNode extends G6.BaseNode {
    drawKeyShape(attributes, container) {
      const a = attributes;
      const W = a.boxW;
      const H = a.boxH;
      const rx = (absoluteX) => absoluteX - a.x;
      const ry = (absoluteY) => absoluteY - a.y;
      const boxLeft = rx(a.absLeft);
      const boxTop = ry(a.absTop);
      const tone = TONE[a.tone] || TONE.blue;

      const upsert = (name, type, style) => (type === false ? this.upsert(name, 'rect', false, container) : this.upsert(name, type, style, container));
      const cursor = a.selectable ? 'pointer' : 'default';

      // Selection ring. This is the ONLY visual an interaction can change: status colors,
      // pills ("已剪枝" / "根因块") and lines are always read from the data snapshot.
      if (a.selected) {
        const ring = a.kind === 'root'
          ? { left: a.absLeft - 4, top: a.absTop - 4, width: W + 8, height: H + 8, radius: 11, fill: 'rgba(59,130,246,0.08)' }
          : a.kind === 'internal'
            ? { left: a.absLeft - 8, top: a.absTop - 4, width: W + 16, height: H + 8, radius: 9, fill: 'rgba(59,130,246,0.07)' }
            : { left: a.absLeft - 4, top: a.absTop - 4, width: W + 8, height: H + 8, radius: 12, fill: 'rgba(59,130,246,0.05)' };
        upsert('selection', 'rect', {
          x: rx(ring.left), y: ry(ring.top), width: ring.width, height: ring.height, radius: ring.radius,
          fill: ring.fill, stroke: '#2563EB', lineWidth: 1.8, pointerEvents: 'none',
        });
      }

      // Incoming elbow: from the parent's spine to this row's left edge.
      if (a.kind !== 'root' && Number.isFinite(a.parentSpine)) {
        const y = a.anchorY;
        const startX = a.parentSpine;
        const endX = a.kind === 'leaf' ? a.absLeft : a.absLeft - 6;
        const curve = 7;
        const d = `M ${rx(startX)} ${ry(y - curve)} Q ${rx(startX)} ${ry(y)} ${rx(startX + curve)} ${ry(y)} L ${rx(endX)} ${ry(y)}`;
        upsert('connector-in', 'path', {
          d,
          stroke: tone.line,
          lineWidth: a.tone === 'gray' ? 1.6 : 1.9,
          lineCap: 'round',
          lineJoin: 'round',
          fill: 'none',
          opacity: a.tone === 'gray' ? 0.9 : 1,
          pointerEvents: 'none',
        });
      }

      // Outgoing trunk: from below this internal row down to its last visible child.
      if (Number.isFinite(a.trunkEnd) && a.trunkEnd > (a.trunkStart ?? 0)) {
        const trunkTone = a.kind === 'root' ? TONE.blue : tone;
        const d = `M ${rx(a.spineX)} ${ry(a.trunkStart)} L ${rx(a.spineX)} ${ry(a.trunkEnd)}`;
        upsert('trunk', 'path', {
          d,
          stroke: trunkTone.line,
          lineWidth: a.kind === 'internal' && a.tone === 'gray' ? 1.6 : 1.9,
          lineCap: 'round',
          fill: 'none',
          opacity: a.tone === 'gray' ? 0.88 : 0.95,
          pointerEvents: 'none',
        });
      } else {
        upsert('trunk', false);
      }

      if (a.kind === 'root') {
        upsert('key', 'rect', {
          x: boxLeft, y: boxTop, width: W, height: H, radius: 8,
          fill: 'rgba(0,0,0,0.001)', stroke: 'transparent', lineWidth: 0, cursor,
        });
        upsert('pill', 'rect', {
          x: boxLeft, y: boxTop, width: a.pillW, height: 26, radius: 8, fill: '#0F172A', cursor,
          shadowColor: 'rgba(15,23,42,0.16)', shadowBlur: 8, shadowOffsetY: 2,
        });
        upsert('title', 'text', {
          x: rx(a.absLeft + 14), y: ry(a.absTop + 13), text: a.title, fill: '#FFFFFF',
          fontSize: 12, fontWeight: 600, fontFamily: FONT, textBaseline: 'middle', textAlign: 'left', cursor,
        });
        if (a.delta && a.deltaW) {
          const deltaLeft = a.absLeft + a.pillW + 10;
          upsert('delta-bg', 'rect', {
            x: rx(deltaLeft), y: ry(a.absTop), width: a.deltaW, height: 26, radius: 8,
            fill: '#FEF2F2', stroke: '#FECACA', lineWidth: 1, cursor,
          });
          upsert('delta', 'text', {
            x: rx(deltaLeft + a.deltaW / 2), y: ry(a.absTop + 13), text: a.delta, fill: '#DC2626',
            fontSize: 11.5, fontWeight: 600, fontFamily: FONT, textBaseline: 'middle', textAlign: 'center', cursor,
          });
        } else {
          upsert('delta', false);
        }
        upsert('pill-bg', false); upsert('pill-text', false);
        upsert('summary', false); upsert('summary-bg', false); upsert('summary-dot', false); upsert('underline', false);
        upsert('core', false); upsert('verdict', false);
        return this.getShape('key');
      }

      if (a.kind === 'internal') {
        upsert('key', 'rect', {
          x: boxLeft, y: boxTop, width: W, height: H, radius: 6,
          fill: 'rgba(0,0,0,0.001)', stroke: 'transparent', lineWidth: 0,
          cursor,
        });
        upsert('pill', false); upsert('pill-bg', false); upsert('pill-text', false); upsert('core', false); upsert('verdict', false); upsert('delta', false); upsert('delta-bg', false);
        const centerY = a.absTop + 13;
        upsert('title', 'text', {
          x: rx(a.absLeft), y: ry(centerY), text: a.title,
          fill: a.tone === 'gray' ? '#475569' : '#0F172A',
          fontSize: 13, fontWeight: a.tone === 'gray' ? 500 : 600,
          fontFamily: FONT, textBaseline: 'middle', textAlign: 'left',
          cursor,
        });
        const chipLeft = a.absLeft + a.titleW + 10;
        upsert('summary-bg', 'rect', {
          x: rx(chipLeft), y: ry(a.absTop + 2.5), width: a.chipW, height: 21, radius: 6.5,
          fill: tone.chipBg, stroke: tone.chipStroke, lineWidth: 1, cursor,
        });
        upsert('summary-dot', 'circle', {
          cx: rx(chipLeft + 10), cy: ry(centerY), r: 2.4, fill: tone.dot, cursor,
        });
        upsert('summary', 'text', {
          x: rx(chipLeft + 16), y: ry(centerY), text: a.summary,
          fill: tone.text, fontSize: 11.5, fontWeight: a.tone === 'gray' ? 500 : 600,
          fontFamily: FONT, textBaseline: 'middle', textAlign: 'left',
          cursor,
        });
        upsert('underline', false);
        return this.getShape('key');
      }

      // Leaf card.
      const look = LEAF[a.tone] || LEAF.gray;
      const opacity = look.opacity;
      const keyStyle = {
        x: boxLeft, y: boxTop, width: W, height: H, radius: a.tone === 'green' ? 10 : 9,
        fill: look.fill, stroke: look.stroke, lineWidth: look.lineWidth,
        opacity, cursor,
      };
      if (look.shadowColor) {
        keyStyle.shadowColor = look.shadowColor;
        keyStyle.shadowBlur = look.shadowBlur;
        keyStyle.shadowOffsetY = look.shadowOffsetY;
      }
      upsert('key', 'rect', keyStyle);
      upsert('pill', false); upsert('delta', false); upsert('summary', false); upsert('underline', false); upsert('summary-bg', false); upsert('summary-dot', false);

      const padX = 13;
      const isRootCause = a.tone === 'green';
      const titleY = a.absTop + (isRootCause ? 18.5 : 17.5);
      const coreY = a.absTop + (isRootCause ? 38 : 34.5);
      const verdictY = a.absTop + (isRootCause ? 56 : 50);
      const pillY = titleY;
      const pillLeft = a.absLeft + W - 12 - look.pillW;
      upsert('pill-bg', 'rect', {
        x: rx(pillLeft), y: ry(pillY - 9.5), width: look.pillW, height: 19, radius: 6,
        fill: look.pillBg, opacity, cursor,
      });
      upsert('pill-text', 'text', {
        x: rx(pillLeft + look.pillW / 2), y: ry(pillY), text: look.pill, fill: look.pillText,
        fontSize: 10.5, fontWeight: look.pillWeight, fontFamily: FONT,
        textAlign: 'center', textBaseline: 'middle', opacity, cursor,
      });
      upsert('title', 'text', {
        x: rx(a.absLeft + padX), y: ry(titleY), text: a.title,
        fill: look.title, fontSize: look.titleSize, fontWeight: look.titleWeight,
        fontFamily: FONT, textAlign: 'left', textBaseline: 'middle', opacity, cursor,
      });
      if (a.core) {
        upsert('core', 'text', {
          x: rx(a.absLeft + padX), y: ry(coreY), text: a.core,
          fill: look.core, fontSize: 11.5, fontWeight: look.coreWeight,
          fontFamily: FONT, textAlign: 'left', textBaseline: 'middle', opacity, cursor,
        });
      } else {
        upsert('core', false);
      }
      if (a.verdict) {
        upsert('verdict', 'text', {
          x: rx(a.absLeft + padX), y: ry(verdictY), text: a.verdict,
          fill: look.verdict, fontSize: look.verdictSize, fontWeight: look.verdictWeight,
          fontFamily: FONT, textAlign: 'left', textBaseline: 'middle', opacity, cursor,
        });
      } else {
        upsert('verdict', false);
      }
      return this.getShape('key');
    }
  }

  G6.register(G6.ExtensionCategory.NODE, 'dr-triage-node', DrTriageNode);
}

/**
 * Mount a read-only triage tree with single-node selection into a <dr-triage> element.
 * Returns a controller useful for tests: { graph, rows, state, select(id), clearSelection(), destroy() }.
 * Selection never mutates node.status or the rendered verdict text.
 */
export function mountTriage(element, rawSpec) {
  const G6 = window.G6;
  const spec = rawSpec || {};
  const graphHost = element.querySelector('.dr-triage-canvas');
  if (!graphHost) return undefined;
  if (!G6 || !G6.Graph) {
    graphHost.innerHTML = '<div class="dr-component-error">画布运行时尚未加载（缺少 AntV G6）。请用 drender-skill 的 compose 脚本合成页面。</div>';
    return undefined;
  }
  ensureRegistered(G6);

  const root = normalizeTree(spec);
  const selectable = spec.selectable !== false && spec.interactive !== false;
  const live = element.querySelector('[data-dr-triage-live]');
  const summaryNode = element.querySelector('[data-dr-triage-summary]');
  const selectionNode = element.querySelector('[data-dr-triage-selection]');
  const inspector = element.querySelector('[data-dr-triage-inspector]');
  const idleSelectionText = selectionNode ? selectionNode.textContent : '';
  let rows = [];
  let graph;
  let destroyed = false;
  let selectedId = null;

  const field = (label, value) => `<div class="dr-insp-field"><dt>${escapeHtml(label)}</dt><dd>${escapeHtml(value || '—')}</dd></div>`;
  const writeInspector = () => {
    if (!inspector) return;
    const row = rows.find((candidate) => candidate.id === selectedId);
    const options = rows.map((candidate) => `<option value="${escapeHtml(candidate.id)}"${candidate.id === selectedId ? ' selected' : ''}>${escapeHtml(candidate.title)}</option>`).join('');
    const keyboard = selectable ? `<label class="dr-triage-kbd"><span>键盘选择节点</span><select data-dr-triage-kbd-select aria-label="选择排查树节点"><option value="">— 未选择 —</option>${options}</select></label>` : '';
    if (!row) {
      const pruned = rows.filter((candidate) => candidate.kind === 'leaf' && candidate.node.status === 'pruned').length;
      const rootCause = rows.filter((candidate) => candidate.node.status === 'root-cause').length;
      inspector.innerHTML = `<div class="dr-triage-insp-kicker">节点详情</div>
        <p class="dr-triage-insp-lead">点击左侧节点查看数据快照</p>
        <p class="dr-triage-insp-desc">选中只会高亮节点并在这里显示它的信息，不会改变任何状态或剪枝结论。</p>
        <div class="dr-triage-insp-stats">
          <div><strong>${rows.length}</strong><span>节点总数</span></div>
          <div><strong>${pruned}</strong><span>已剪枝</span></div>
          <div><strong>${rootCause}</strong><span>根因块</span></div>
        </div>${keyboard}`;
      return;
    }
    const badge = row.tone === 'green' ? 'green' : row.tone === 'gray' ? 'neutral' : 'blue';
    let fields = '';
    if (row.kind === 'root') fields = field('现象摘要', row.delta) + field('节点层级', '根节点');
    else if (row.kind === 'internal') fields = field('结论摘要', row.node.summary) + field('节点层级', '中间层级');
    else {
      const verdictLabel = row.tone === 'green' ? '剪枝状态' : row.tone === 'gray' ? '剪枝结论' : '核验状态';
      fields = field('核心数据', row.node.core) + field(verdictLabel, row.node.verdict) + field('节点层级', '叶子节点');
    }
    inspector.innerHTML = `<div class="dr-triage-insp-kicker">节点详情</div>
      <p class="dr-triage-insp-title">${escapeHtml(row.title)}</p>
      <div class="dr-triage-insp-meta"><span class="dr-badge dr-badge-${badge}"><span class="dr-badge-dot"></span>${escapeHtml(statusLabel(row))}</span></div>
      <dl class="dr-triage-insp-fields">${fields}</dl>
      <p class="dr-triage-insp-note">仅查看：选中不会修改该节点的状态、结论或布局。</p>${keyboard}`;
  };

  const writeSelectionText = () => {
    const row = rows.find((candidate) => candidate.id === selectedId);
    if (selectionNode) selectionNode.textContent = row ? `已选中：${row.title}（${statusLabel(row)}）` : idleSelectionText;
    if (summaryNode) summaryNode.textContent = `数据排查树文字版（只读，状态来自数据快照）：\n${srSummary(rows, selectedId)}`;
    writeInspector();
  };

  inspector?.addEventListener('change', async (event) => {
    const selectEl = event.target.closest?.('[data-dr-triage-kbd-select]');
    if (!selectEl) return;
    const id = selectEl.value;
    if (id) await select(id); else await clearSelection();
    inspector.querySelector('[data-dr-triage-kbd-select]')?.focus();
  });
  inspector?.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && selectedId !== null) { event.preventDefault(); clearSelection(); }
  });

  const render = async () => {
    if (destroyed) return;
    const layout = createLayout(root, selectedId);
    rows = layout.rows;
    const height = layout.height;
    graphHost.style.height = `${height}px`;
    const width = Math.max(720, graphHost.clientWidth || 824);
    const nodes = rows.map((row) => ({
      id: row.id,
      style: {
        x: row.left + row.width / 2,
        y: row.top + row.height / 2,
        boxW: row.width,
        boxH: row.height,
        absLeft: row.left,
        absTop: row.top,
        kind: row.kind,
        tone: row.tone,
        selected: row.id === selectedId,
        selectable,
        title: row.title,
        delta: row.delta,
        summary: row.summary,
        core: row.core,
        verdict: row.verdict,
        pillW: row.pillW || 48,
        deltaW: row.deltaW,
        titleW: row.titleW,
        chipW: row.chipW,
        parentSpine: row.parent ? row.parent.spineX : undefined,
        spineX: row.spineX,
        anchorY: row.anchorY,
        trunkStart: row.trunkStart,
        trunkEnd: row.trunkEnd,
        label: false, halo: false, icon: false, badge: false, port: false,
      },
    }));
    // Rebuild the small graph for selection repaint. This keeps geometry and status
    // styling deterministic and avoids stale G6 shape state.
    if (graph) {
      try { graph.destroy(); } catch { /* already destroyed */ }
      graph = undefined;
      graphHost.replaceChildren();
    }
    graph = new G6.Graph({
      container: graphHost,
      width,
      height,
      autoFit: false,
      padding: 0,
      zoom: 1,
      animation: false,
      data: { nodes },
      node: { type: 'dr-triage-node' },
      behaviors: [],
    });
    graph.on('node:click', (event) => {
      const id = event?.target?.id ?? event?.target?.getAttribute?.('id');
      if (id) select(String(id));
    });
    graph.on('canvas:click', () => { if (selectedId !== null) clearSelection(); });
    await graph.render();
    // G6 creates several stacked Canvas layers; they are painting surfaces, not
    // separate controls. Keep them out of the keyboard tab order and screen reader tree.
    // The host exposes one role="img" description plus the text summary below.
    graphHost.querySelectorAll('canvas').forEach((canvas) => {
      canvas.tabIndex = -1;
      canvas.setAttribute('aria-hidden', 'true');
    });
    writeSelectionText();
  };

  const select = async (id) => {
    if (!selectable || destroyed) return;
    const row = rows.find((candidate) => candidate.id === id);
    if (!row || selectedId === id) return;
    selectedId = id;
    if (live) live.textContent = `已选中：${row.title}（${statusLabel(row)}）`;
    await render();
    element.dispatchEvent(new CustomEvent('dr-triage-select', {
      bubbles: true,
      detail: { id: row.id, label: row.title, status: row.node.status, tone: row.tone, kind: row.kind, node: row.node },
    }));
  };

  const clearSelection = async () => {
    if (destroyed || selectedId === null) return;
    const previous = selectedId;
    selectedId = null;
    if (live) live.textContent = '已取消选择';
    await render();
    element.dispatchEvent(new CustomEvent('dr-triage-select', {
      bubbles: true,
      detail: { id: null, previousId: previous },
    }));
  };

  const onResize = () => { if (!destroyed) render().catch(() => {}); };
  let resizeTimer = 0;
  const scheduleResize = () => {
    clearTimeout(resizeTimer);
    resizeTimer = setTimeout(onResize, 120);
  };
  window.addEventListener('resize', scheduleResize, { passive: true });

  const controller = {
    get graph() { return graph; },
    get rows() { return rows; },
    get state() { return { selectedId }; },
    select,
    clearSelection,
    destroy() {
      destroyed = true;
      clearTimeout(resizeTimer);
      window.removeEventListener('resize', scheduleResize);
      try { graph?.destroy(); } catch { /* ignore */ }
    },
  };
  element.__drTriage = controller;
  render().catch((error) => {
    console.error('[drender-skill] triage render failed', error);
    graphHost.innerHTML = `<div class="dr-component-error">排查树渲染失败：${escapeHtml(error && error.message ? error.message : String(error))}</div>`;
  });
  return controller;
}
