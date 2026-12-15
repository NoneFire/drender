/**
 * <dr-toc> 左上角悬浮目录（从旧 drender 的 rail TOC 迁移）。
 * 默认收成三条短横线，悬停/聚焦展开为浮层，点击固定；Esc 或点击外部收起。
 * 自动收集 `.dr-section[ id ]` 与带 id 的 h2/h3；也支持 JSON items 覆盖。
 */
import { escapeHtml } from './format.js';

let tocUid = 0;

class DrTocElement extends HTMLElement {
  connectedCallback() {
    if (this.__drMounted) return;
    this.__drMounted = true;
    const title = this.getAttribute('data-title') || '目录';
    let items = [];
    const script = this.querySelector('script[type="application/json"]');
    if (script) {
      try {
        const spec = JSON.parse(script.textContent || '{}');
        if (Array.isArray(spec.items)) items = spec.items.filter((item) => item && item.id && item.label).map((item) => ({ id: String(item.id), label: String(item.label), level: Number(item.level) || 2 }));
      } catch (error) { console.warn('[drender-skill] dr-toc JSON ignored:', error); }
    }
    if (!items.length) {
      const seen = new Set();
      for (const section of document.querySelectorAll('.dr-page .dr-section[id]')) {
        const heading = section.querySelector('.dr-section-title');
        if (!heading) continue;
        const id = section.id;
        if (seen.has(id)) continue;
        seen.add(id);
        items.push({ id, label: heading.textContent.trim(), level: 2 });
      }
      for (const heading of document.querySelectorAll('.dr-page h2[id], .dr-page h3[id]')) {
        if (heading.closest('dr-sql,dr-chart,dr-table,dr-findings,dr-provenance,dr-quality,dr-kpi,dr-triage,dr-code,section.dr-card')) continue;
        const id = heading.id;
        if (!id || seen.has(id) || heading.closest('.dr-section-head')) continue;
        seen.add(id);
        items.push({ id, label: heading.textContent.trim(), level: heading.tagName === 'H3' ? 3 : 2 });
      }
    }
    if (!items.length) { this.hidden = true; return; }
    const panelId = `dr-toc-panel-${++tocUid}`;
    this.innerHTML = `<nav class="dr-toc" aria-label="${escapeHtml(title)}">
      <button type="button" class="dr-toc-grip" aria-expanded="false" aria-controls="${panelId}" aria-label="展开${escapeHtml(title)}"><span></span><span></span><span></span></button>
      <div class="dr-toc-panel" id="${panelId}" hidden>
        <div class="dr-toc-title">${escapeHtml(title)}</div>
        <ol class="dr-toc-list">${items.map((item) => `<li class="dr-toc-item dr-toc-level-${item.level}"><a href="#${escapeHtml(item.id)}">${escapeHtml(item.label)}</a></li>`).join('')}</ol>
      </div>
    </nav>`;
    const nav = this.querySelector('.dr-toc');
    const grip = this.querySelector('.dr-toc-grip');
    const panel = this.querySelector('.dr-toc-panel');
    let pinned = false;
    let hovering = false;
    const focused = () => nav.contains(document.activeElement);
    const sync = () => {
      const open = pinned || hovering || focused();
      panel.hidden = !open;
      nav.classList.toggle('is-open', open);
      grip.setAttribute('aria-expanded', open ? 'true' : 'false');
    };
    nav.addEventListener('pointerenter', () => { hovering = true; sync(); });
    nav.addEventListener('pointerleave', () => { hovering = false; sync(); });
    nav.addEventListener('focusin', sync);
    nav.addEventListener('focusout', () => setTimeout(sync, 0));
    grip.addEventListener('click', (event) => { event.preventDefault(); pinned = !pinned; sync(); });
    this.querySelectorAll('.dr-toc-list a').forEach((link) => link.addEventListener('click', () => { pinned = false; hovering = false; setTimeout(sync, 0); }));
    const onDocClick = (event) => { if (pinned && !nav.contains(event.target)) { pinned = false; sync(); } };
    const onKey = (event) => { if (event.key === 'Escape' && !panel.hidden) { pinned = false; hovering = false; if (document.activeElement && typeof document.activeElement.blur === 'function') document.activeElement.blur(); sync(); } };
    document.addEventListener('click', onDocClick);
    document.addEventListener('keydown', onKey);
    this.__cleanup = () => { document.removeEventListener('click', onDocClick); document.removeEventListener('keydown', onKey); };
    sync();
  }

  disconnectedCallback() { this.__cleanup?.(); }
}

export { DrTocElement };
