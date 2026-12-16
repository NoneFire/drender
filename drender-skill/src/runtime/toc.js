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
    let pinnedId = '';
    let pinTimer = 0;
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
        // 页面底部可能同时露出最后几节；选当前视口中可见面积最大的一节。
        const navBottom = nav.getBoundingClientRect().bottom;
        let bestVisible = -1;
        for (const target of targets) {
          const rect = target.element.getBoundingClientRect();
          const visible = Math.max(0, Math.min(rect.bottom, window.innerHeight) - Math.max(rect.top, navBottom));
          if (visible > bestVisible) { bestVisible = visible; current = target.id; }
        }
      } else {
        for (const target of targets) {
          if (target.element.getBoundingClientRect().top <= threshold) current = target.id;
          else break;
        }
      }
      setActive(current, true);
    };
    const armPinRelease = (delay = 200) => {
      clearTimeout(pinTimer);
      pinTimer = setTimeout(() => { pinnedId = ''; pinTimer = 0; }, delay);
    };
    const onScroll = () => {
      if (ticking) return;
      ticking = true;
      requestAnimationFrame(() => {
        ticking = false;
        if (pinnedId) { armPinRelease(); return; }
        update();
      });
    };
    const onResize = () => { activeId = ''; pinnedId = ''; clearTimeout(pinTimer); onScroll(); };
    const scrollTopFor = (element) => {
      const maxScroll = Math.max(0, document.documentElement.scrollHeight - window.innerHeight);
      const docTop = element.getBoundingClientRect().top + window.scrollY;
      const height = element.getBoundingClientRect().height;
      const margin = parseFloat(getComputedStyle(element).scrollMarginTop) || 56;
      const wanted = docTop - margin;
      if (wanted <= maxScroll) return Math.max(0, wanted);
      // 末尾几节较短时，区块顶部无法滚到导航下方。若页面底部已经能完整看到它，就停在底部；
      // 否则把它贴到视口下沿，避免点击后被推出屏幕。
      const topAtBottom = docTop - maxScroll;
      const bottomAtBottom = topAtBottom + height;
      const safeTop = nav.getBoundingClientRect().bottom + 6;
      if (topAtBottom >= safeTop && bottomAtBottom <= window.innerHeight + 1) return maxScroll;
      return Math.max(0, Math.min(maxScroll, docTop + height - window.innerHeight + 14));
    };
    for (const target of targets) target.link.addEventListener('click', (event) => {
      event.preventDefault();
      pinnedId = target.id;
      clearTimeout(pinTimer);
      pinTimer = setTimeout(() => { pinnedId = ''; pinTimer = 0; }, 700);
      setActive(target.id, true);
      try { history.pushState(null, '', `#${target.id}`); } catch { window.location.hash = target.id; }
      const reduceMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      window.scrollTo({ top: scrollTopFor(target.element), behavior: reduceMotion ? 'auto' : 'smooth' });
    });
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onResize, { passive: true });
    this.__cleanup = () => {
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onResize);
      clearTimeout(pinTimer);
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
