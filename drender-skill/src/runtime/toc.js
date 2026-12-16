/**
 * <dr-toc> 单页应用的粘性顶部导航。
 * 渲染为一条横向标签栏：左侧品牌与可选小徽标，右侧是可直接点击的章节标签；
 * 随滚动吸顶，并根据当前所在章节自动高亮当前标签（scroll-spy），不是文档目录弹层。
 * 自动收集 `.dr-page .dr-section[id]`（优先读 data-nav 短标签）与带 id 的 h2/h3；
 * 也支持元素内 JSON items 覆盖：{ "items": [{ "id": "summary", "label": "概览" }] }。
 */
import { escapeHtml } from './format.js';

class DrTocElement extends HTMLElement {
  connectedCallback() {
    if (this.__drMounted) return;
    this.__drMounted = true;
    const title = this.getAttribute('data-title') || '页面导航';
    const badge = this.getAttribute('data-badge') || '';
    let items = [];
    const script = this.querySelector('script[type="application/json"]');
    if (script) {
      try {
        const spec = JSON.parse(script.textContent || '{}');
        if (Array.isArray(spec.items)) {
          items = spec.items
            .filter((item) => item && item.id && item.label)
            .map((item) => ({ id: String(item.id), label: String(item.label) }));
        }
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
        items.push({ id, label: heading.getAttribute('data-nav') || section.getAttribute('data-nav') || heading.textContent.trim() });
      }
      for (const heading of document.querySelectorAll('.dr-page h2[id], .dr-page h3[id]')) {
        if (heading.closest('dr-sql,dr-chart,dr-table,dr-findings,dr-provenance,dr-quality,dr-kpi,dr-triage,dr-code,section.dr-card')) continue;
        const id = heading.id;
        if (!id || seen.has(id) || heading.closest('.dr-section-head')) continue;
        seen.add(id);
        items.push({ id, label: heading.getAttribute('data-nav') || heading.textContent.trim() });
      }
    }
    if (!items.length) { this.hidden = true; return; }
    this.innerHTML = `<nav class="dr-toc" aria-label="${escapeHtml(title)} 页面导航">
      <div class="dr-toc-brand">
        <span class="dr-toc-logo" aria-hidden="true"></span>
        <span class="dr-toc-brand-title">${escapeHtml(title)}</span>
        ${badge ? `<span class="dr-toc-badge">${escapeHtml(badge)}</span>` : ''}
      </div>
      <div class="dr-toc-links">${items.map((item, index) => `<a class="dr-toc-link" href="#${escapeHtml(item.id)}" data-dr-toc-link="${escapeHtml(item.id)}"><span class="dr-toc-num" aria-hidden="true">${String(index + 1).padStart(2, '0')}</span><span class="dr-toc-label">${escapeHtml(item.label)}</span></a>`).join('')}</div>
    </nav>`;
    const nav = this.querySelector('.dr-toc');
    const linksHost = this.querySelector('.dr-toc-links');
    const links = Array.from(this.querySelectorAll('.dr-toc-link'));
    const targets = items.map((item) => ({ id: item.id, link: links.find((link) => link.dataset.drTocLink === item.id), element: document.getElementById(item.id) })).filter((entry) => entry.link && entry.element);
    if (!targets.length) { this.hidden = true; return; }
    let activeId = '';
    let ticking = false;
    const setActive = (id, scrollLink = false) => {
      if (!id || id === activeId) return;
      activeId = id;
      for (const target of targets) {
        const active = target.id === id;
        target.link.classList.toggle('is-active', active);
        if (active) target.link.setAttribute('aria-current', 'location');
        else target.link.removeAttribute('aria-current');
      }
      if (scrollLink) {
        const current = targets.find((target) => target.id === id)?.link;
        if (current && linksHost && linksHost.scrollWidth > linksHost.clientWidth + 2) {
          const left = current.offsetLeft - (linksHost.clientWidth - current.offsetWidth) / 2;
          linksHost.scrollTo({ left: Math.max(0, left), behavior: 'smooth' });
        }
      }
    };
    const update = () => {
      ticking = false;
      const threshold = nav.getBoundingClientRect().bottom + 56;
      let current = targets[0].id;
      if (window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 2) {
        // The last section can be shorter than the remaining viewport; at page bottom it is the active one.
        current = targets[targets.length - 1].id;
      } else {
        for (const target of targets) {
          if (target.element.getBoundingClientRect().top <= threshold) current = target.id;
          else break;
        }
      }
      setActive(current, true);
    };
    const onScroll = () => {
      if (ticking) return;
      ticking = true;
      requestAnimationFrame(update);
    };
    const onResize = () => { activeId = ''; onScroll(); };
    for (const target of targets) target.link.addEventListener('click', () => setActive(target.id));
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onResize, { passive: true });
    this.__cleanup = () => {
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onResize);
    };
    setActive(targets[0].id);
    requestAnimationFrame(update);
  }

  disconnectedCallback() {
    this.__cleanup?.();
    this.__cleanup = null;
    this.__drMounted = false;
  }
}

export { DrTocElement };
