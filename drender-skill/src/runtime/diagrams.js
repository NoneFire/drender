/**
 * 说明与图示组件（从旧 drender 迁移）：
 *   <dr-mermaid>     Mermaid 流程图（运行时 mermaid.min.js）
 *   <dr-infographic> AntV Infographic 信息图（运行时 infographic.min.js）
 *   <dr-t8>          AntV T8 叙述文本（运行时 t8.min.js）
 *   <dr-excalidraw>  Excalidraw 场景的轻量只读 SVG 渲染（无额外运行时）
 * 前三个引擎由 compose 仅在页面出现对应标签时内联；全部离线可用。
 */
import { escapeHtml } from './format.js';
import { resolveTokens } from './metrics.js';

let diagramUid = 0;

function readSpec(element) {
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
  return `<header class="dr-card-head"><div class="dr-card-heading">
    ${spec.kicker ? `<div class="dr-kicker">${escapeHtml(spec.kicker)}</div>` : ''}
    <h3 class="dr-card-title" id="${id}">${escapeHtml(spec.title || '图示')}</h3>
    ${spec.subtitle ? `<p class="dr-card-sub">${escapeHtml(spec.subtitle)}</p>` : ''}
  </div></header>`;
}
function stageCard(element, spec, kind, bodyClass = '') {
  const id = `${kind}-${++diagramUid}`;
  element.innerHTML = `<section class="dr-card dr-diagram-card dr-${kind}-card" aria-labelledby="${id}-title">
    ${header(spec, `${id}-title`)}
    <div class="dr-diagram-body ${bodyClass}" data-dr-diagram-stage></div>
  </section>`;
  return { id, stage: element.querySelector('[data-dr-diagram-stage]') };
}

/** <dr-mermaid> flowchart / sequence / gantt 等 Mermaid 语法。 */
class DrMermaidElement extends HTMLElement {
  async connectedCallback() {
    if (this.__drMounted) return;
    this.__drMounted = true;
    const { spec, error } = readSpec(this);
    if (error) return errorCard(this, error);
    const { id, stage } = stageCard(this, { ...spec, title: spec.title || '流程图' }, 'mermaid');
    const library = window.mermaid;
    const source = resolveTokens(spec.code || '');
    if (!library || typeof library.render !== 'function') {
      stage.innerHTML = '<div class="dr-component-error">Mermaid 运行时尚未加载。请用 compose 脚本合成页面。</div>';
      return;
    }
    try {
      if (!window.__drMermaidReady) {
        library.initialize({
          startOnLoad: false,
          securityLevel: 'strict',
          suppressErrorRendering: true,
          theme: 'base',
          fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "PingFang SC", "Microsoft YaHei", sans-serif',
          themeVariables: {
            background: '#ffffff', primaryColor: '#EFF6FF', primaryTextColor: '#1F2937', primaryBorderColor: '#93C5FD',
            lineColor: '#64748B', secondaryColor: '#F0FDF9', tertiaryColor: '#F8FAFC', fontSize: '14px',
            fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "PingFang SC", "Microsoft YaHei", sans-serif',
          },
          flowchart: { htmlLabels: false, curve: 'basis', padding: 14 },
          sequence: { useMaxWidth: true },
        });
        window.__drMermaidReady = true;
      }
      const result = await library.render(`dr-mermaid-${id}`, source);
      stage.innerHTML = result.svg;
      if (typeof result.bindFunctions === 'function') result.bindFunctions(stage);
      stage.classList.add('is-ready');
    } catch (renderError) {
      stage.innerHTML = `<div class="dr-diagram-fallback"><strong>Mermaid 图示无法渲染</strong><span>${escapeHtml(renderError && renderError.message ? renderError.message : String(renderError))}</span><pre>${escapeHtml(source)}</pre></div>`;
    }
  }
}

/** <dr-infographic> AntV Infographic 语法。 */
class DrInfographicElement extends HTMLElement {
  async connectedCallback() {
    if (this.__drMounted) return;
    this.__drMounted = true;
    const { spec, error } = readSpec(this);
    if (error) return errorCard(this, error);
    const { stage } = stageCard(this, { ...spec, title: spec.title || '信息图' }, 'infographic');
    const library = window.AntVInfographic;
    const source = resolveTokens(spec.code || '');
    if (!library || typeof library.Infographic !== 'function') {
      stage.innerHTML = '<div class="dr-component-error">AntV Infographic 运行时尚未加载。请用 compose 脚本合成页面。</div>';
      return;
    }
    try {
      library.setDefaultFont?.('Arial');
      // Infographic templates sometimes append hosted font <link> tags. The report is offline:
      // block those external stylesheet links before rendering.
      const head = document.head;
      if (head && !head.dataset.drOfflineGuard) {
        head.dataset.drOfflineGuard = '1';
        const appendChild = head.appendChild.bind(head);
        head.appendChild = (node) => (node && node.tagName === 'LINK' && node.rel === 'stylesheet' && /^(?:https?:)?\/\//i.test(node.href || '') ? node : appendChild(node));
      }
      const infographic = new library.Infographic({ container: stage, width: '100%', height: '100%', editable: false });
      await Promise.resolve(infographic.render(source));
      await new Promise((resolve) => setTimeout(resolve, 60));
      const svg = stage.querySelector('svg');
      const viewBox = svg?.viewBox?.baseVal;
      if (svg && viewBox && viewBox.width > 0 && viewBox.height > 0) {
        svg.setAttribute('width', String(viewBox.width));
        svg.setAttribute('height', String(viewBox.height));
      }
      stage.classList.add('is-ready');
    } catch (renderError) {
      stage.innerHTML = `<div class="dr-diagram-fallback"><strong>信息图无法渲染</strong><span>${escapeHtml(renderError && renderError.message ? renderError.message : String(renderError))}</span><pre>${escapeHtml(source)}</pre></div>`;
    }
  }
}

/** <dr-t8> AntV T8 叙述文本；支持 {{metric_id}} token。 */
class DrT8Element extends HTMLElement {
  connectedCallback() {
    if (this.__drMounted) return;
    this.__drMounted = true;
    const { spec, error } = readSpec(this);
    if (error) return errorCard(this, error);
    const { stage } = stageCard(this, { ...spec, title: spec.title || '叙述' }, 't8');
    stage.classList.add('dr-t8-host');
    const library = window.T8;
    const source = resolveTokens(spec.text ?? spec.code ?? '');
    if (!library || typeof library.Text !== 'function') {
      stage.innerHTML = '<div class="dr-component-error">AntV T8 运行时尚未加载。请用 compose 脚本合成页面。</div>';
      return;
    }
    try {
      new library.Text(stage).theme('light').render(source);
    } catch (renderError) {
      stage.innerHTML = `<div class="dr-diagram-fallback"><strong>T8 内容无法解析</strong><span>${escapeHtml(renderError && renderError.message ? renderError.message : String(renderError))}</span><pre class="dr-t8-fallback">${escapeHtml(source)}</pre></div>`;
    }
  }
}

/* ---------- Excalidraw scene → lightweight static SVG ------------------- */
const n = (value, fallback = 0) => (Number.isFinite(Number(value)) ? Number(value) : fallback);
const colorOr = (value, fallback) => (typeof value === 'string' && value.trim() ? value : fallback);
const fillOf = (el) => {
  const bg = colorOr(el.backgroundColor, 'transparent');
  return bg === 'transparent' || bg === 'none' ? 'none' : bg;
};
function dashOf(el) {
  const sw = Math.max(0.5, n(el.strokeWidth, 1));
  return el.strokeStyle === 'dashed' ? ` stroke-dasharray="${sw * 4} ${sw * 3}"` : el.strokeStyle === 'dotted' ? ` stroke-dasharray="${sw} ${sw * 2.4}" stroke-linecap="round"` : '';
}
function drawExElement(el, index) {
  if (!el || el.isDeleted === true) return '';
  const x = n(el.x), y = n(el.y), w = n(el.width), h = n(el.height), angle = n(el.angle, 0);
  const stroke = colorOr(el.strokeColor, '#1e1e1e');
  const sw = Math.max(0, n(el.strokeWidth, 1));
  const opacity = n(el.opacity, 100) / 100 * n(el.strokeOpacity, 100) / 100;
  const fill = fillOf(el), bgOpacity = n(el.backgroundColor === 'transparent' ? 100 : el.fillStyle === 'solid' ? 100 : 55, 100) / 100;
  const common = `stroke="${escapeHtml(stroke)}" stroke-width="${sw}" fill="${escapeHtml(fill)}" fill-opacity="${fill === 'none' ? 0 : bgOpacity}" opacity="${opacity.toFixed(3)}"${dashOf(el)} stroke-linejoin="round"`;
  let transform = '';
  if (angle) transform = ` transform="rotate(${(angle * 180 / Math.PI).toFixed(2)} ${x + w / 2} ${y + h / 2})"`;
  let body = '';
  if (el.type === 'rectangle' || el.type === 'frame') {
    const radius = el.roundness ? Math.min(14, Math.min(Math.abs(w), Math.abs(h)) * 0.22) : 0;
    body = `<rect x="${x}" y="${y}" width="${Math.abs(w)}" height="${Math.abs(h)}" rx="${radius.toFixed(1)}" ${common}/>`;
  } else if (el.type === 'ellipse') {
    body = `<ellipse cx="${x + w / 2}" cy="${y + h / 2}" rx="${Math.abs(w / 2)}" ry="${Math.abs(h / 2)}" ${common}/>`;
  } else if (el.type === 'diamond') {
    const pts = [[x + w / 2, y], [x + w, y + h / 2], [x + w / 2, y + h], [x, y + h / 2]].map((p) => p.join(',')).join(' ');
    body = `<polygon points="${pts}" ${common}/>`;
  } else if (el.type === 'line' || el.type === 'arrow' || el.type === 'freedraw') {
    const points = Array.isArray(el.points) && el.points.length ? el.points : [[0, 0], [w, h]];
    const pts = points.map(([dx, dy]) => `${x + n(dx)},${y + n(dy)}`).join(' ');
    const marker = el.type === 'arrow' ? ` marker-end="url(#dr-ex-arrow-${index})"` : '';
    if (el.type === 'freedraw') body = `<polyline points="${pts}" fill="none" stroke="${escapeHtml(stroke)}" stroke-width="${sw}" opacity="${opacity}" stroke-linecap="round" stroke-linejoin="round"/>`;
    else body = `<polyline points="${pts}" fill="none" stroke="${escapeHtml(stroke)}" stroke-width="${sw}" opacity="${opacity}" stroke-linecap="round" stroke-linejoin="round"${dashOf(el)}${marker}/>`;
  } else if (el.type === 'text') {
    const fontSize = n(el.fontSize, 18);
    const text = String(el.text ?? el.originalText ?? '');
    const width = w || fontSize * Math.max(...text.split('\n').map((line) => line.length), 1);
    const height = h || fontSize * 1.25 * text.split('\n').length;
    const anchor = el.textAlign === 'center' ? 'middle' : el.textAlign === 'right' ? 'end' : 'start';
    const tx = anchor === 'middle' ? x + width / 2 : anchor === 'end' ? x + width : x;
    const ty = y + height / 2;
    const lines = text.split('\n');
    const tspans = lines.map((line, i) => `<tspan x="${tx}" dy="${i === 0 ? 0 : fontSize * 1.25}">${escapeHtml(line)}</tspan>`).join('');
    body = `<text x="${tx}" y="${ty}" text-anchor="${anchor}" dominant-baseline="central" font-family="-apple-system, BlinkMacSystemFont, 'Segoe UI', 'PingFang SC', 'Microsoft YaHei', sans-serif" font-size="${fontSize}" fill="${escapeHtml(stroke)}" opacity="${opacity}"${transform}>${tspans}</text>`;
    return body;
  } else if (el.type === 'image') {
    body = `<rect x="${x}" y="${y}" width="${Math.abs(w)}" height="${Math.abs(h)}" rx="8" fill="#F3F4F6" stroke="#D1D5DB" stroke-dasharray="4 4"/><text x="${x + w / 2}" y="${y + h / 2}" text-anchor="middle" dominant-baseline="central" font-size="12" fill="#9CA3AF">图片元素</text>`;
    return body;
  } else {
    return '';
  }
  return transform ? `<g${transform}>${body.replace(transform, '')}</g>` : body;
}
function renderExcalidrawScene(scene, label) {
  const elements = (Array.isArray(scene.elements) ? scene.elements : []).filter((el) => el && el.isDeleted !== true);
  if (!elements.length) return '';
  let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
  const include = (px, py, pad = 0) => { minX = Math.min(minX, px - pad); minY = Math.min(minY, py - pad); maxX = Math.max(maxX, px + pad); maxY = Math.max(maxY, py + pad); };
  for (const el of elements) {
    const x = n(el.x), y = n(el.y), w = n(el.width), h = n(el.height);
    if (el.type === 'line' || el.type === 'arrow' || el.type === 'freedraw') {
      const pts = Array.isArray(el.points) && el.points.length ? el.points : [[0, 0], [w, h]];
      for (const [dx, dy] of pts) include(x + n(dx), y + n(dy), 6);
    } else if (el.type === 'text') {
      const fs = n(el.fontSize, 18), lines = String(el.text ?? '').split('\n');
      const tw = w || fs * Math.max(...lines.map((line) => line.length), 1), th = h || fs * 1.25 * lines.length;
      include(x, y); include(x + tw, y + th);
    } else { include(x, y); include(x + w, y + h); }
  }
  if (!Number.isFinite(minX)) return '';
  const pad = 22; minX -= pad; minY -= pad; maxX += pad; maxY += pad;
  const width = Math.max(1, maxX - minX), height = Math.max(1, maxY - minY);
  const background = colorOr(scene.appState?.viewBackgroundColor, '#FFFFFF');
  const markers = elements.map((el, index) => el && el.type === 'arrow' && el.isDeleted !== true ? `<marker id="dr-ex-arrow-${index}" viewBox="0 0 10 10" refX="8.5" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M0 0 L10 5 L0 10 z" fill="${escapeHtml(colorOr(el.strokeColor, '#1e1e1e'))}"/></marker>` : '').join('');
  const body = elements.map(drawExElement).join('');
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${minX.toFixed(1)} ${minY.toFixed(1)} ${width.toFixed(1)} ${height.toFixed(1)}" role="img" aria-label="${escapeHtml(label)}" class="dr-excalidraw-svg"><defs>${markers}</defs><rect x="${minX.toFixed(1)}" y="${minY.toFixed(1)}" width="${width.toFixed(1)}" height="${height.toFixed(1)}" fill="${escapeHtml(background)}"/>${body}</svg>`;
}

/** <dr-excalidraw> 接受官方 scene 的 elements 子集，渲染为静态 SVG；不加载编辑器运行时。 */
class DrExcalidrawElement extends HTMLElement {
  connectedCallback() {
    if (this.__drMounted) return;
    this.__drMounted = true;
    const { spec, error } = readSpec(this);
    if (error) return errorCard(this, error);
    const scene = spec.scene && typeof spec.scene === 'object' ? spec.scene : spec;
    const title = String(spec.title || 'Excalidraw 示意图');
    const { stage } = stageCard(this, { ...spec, title }, 'excalidraw');
    if (typeof spec.svg === 'string' && spec.svg.trim().startsWith('<svg')) {
      // Authored/pre-exported SVG is allowed as a trusted static asset; scenes are rendered component-wise instead.
      stage.innerHTML = spec.svg;
      return;
    }
    const svg = renderExcalidrawScene(scene, title);
    if (!svg) {
      stage.innerHTML = '<div class="dr-view-empty">场景中没有可渲染的 elements。支持 rectangle / ellipse / diamond / line / arrow / text / freedraw。</div>';
      return;
    }
    stage.innerHTML = svg;
    if (Array.isArray(scene.elements)) stage.querySelector('svg')?.setAttribute('data-elements', String(scene.elements.filter((el) => el && !el.isDeleted).length));
  }
}

export { DrMermaidElement, DrInfographicElement, DrT8Element, DrExcalidrawElement };
