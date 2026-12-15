/**
 * <dr-toc> 页内嵌目录。
 * 收起时是页首右侧一枚紧凑的「目录」按钮；点击后在同一文档流里展开多列章节导航，
 * 不固定在视口角落、不覆盖正文。Esc / 点击外部 / 键盘移出会收起。
 * 自动收集 `.dr-page .dr-section[id]` 与带 id 的 h2/h3；也支持 JSON items 覆盖。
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
    const rows = items.map((item, index) => `<li class="dr-toc-item dr-toc-level-${item.level}"><a href="#${escapeHtml(item.id)}"><span class="dr-toc-num" aria-hidden="true">${String(index + 1).padStart(2, '0')}</span><span class="dr-toc-text">${escapeHtml(item.label)}</span></a></li>`).join('');
    this.innerHTML = `<nav class="dr-toc" aria-label="${escapeHtml(title)}">
      <button type="button" class="dr-toc-grip dr-toc-toggle" aria-expanded="false" aria-controls="${panelId}">
        <span class="dr-toc-bars" aria-hidden="true"><span></span><span></span><span></span></span>
        <span class="dr-toc-toggle-label">${escapeHtml(title)}</span>
        <span class="dr-toc-count">${items.length} 节</span>
        <svg class="dr-toc-chevron" viewBox="0 0 12 12" width="12" height="12" fill="none" aria-hidden="true"><path d="m2.5 4.5 3.5 3.5 3.5-3.5" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/></svg>
      </button>
      <div class="dr-toc-panel" id="${panelId}" hidden>
        <div class="dr-toc-head">
          <span class="dr-toc-title">${escapeHtml(title)}</span>
          <span class="dr-toc-meta">${items.length} 个章节 · 点击跳转</span>
        </div>
        <ol class="dr-toc-list">${rows}</ol>
      </div>
    </nav>`;
    const nav = this.querySelector('.dr-toc');
    const toggle = this.querySelector('.dr-toc-toggle');
    const panel = this.querySelector('.dr-toc-panel');
    let open = false;
    const sync = () => {
      panel.hidden = !open;
      nav.classList.toggle('is-open', open);
      toggle.setAttribute('aria-expanded', open ? 'true' : 'false');
    };
    const close = (restoreFocus = false) => {
      if (!open) return;
      open = false;
      sync();
      if (restoreFocus) toggle.focus();
    };
    toggle.addEventListener('click', () => { open = !open; sync(); });
    this.querySelectorAll('.dr-toc-list a').forEach((link) => link.addEventListener('click', () => { open = false; sync(); }));
    nav.addEventListener('focusout', () => setTimeout(() => { if (open && !nav.contains(document.activeElement)) close(); }, 0));
    const onDocClick = (event) => { if (open && !nav.contains(event.target)) close(); };
    const onKey = (event) => { if (event.key === 'Escape' && open) close(nav.contains(document.activeElement)); };
    document.addEventListener('click', onDocClick);
    document.addEventListener('keydown', onKey);
    this.__cleanup = () => { document.removeEventListener('click', onDocClick); document.removeEventListener('keydown', onKey); };
    sync();
  }

  disconnectedCallback() { this.__cleanup?.(); }
}

export { DrTocElement };
