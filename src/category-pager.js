import { mountPullRefresh } from './pull-refresh.js';

// Owns tab selection, swipe progress, per-tab scroll position and pull refresh.
export function mountCategoryPager({ page, id, groups, categoryItems, demoCountFor }) {
  let activeGroupId = id;
  const tabs = [...page.querySelectorAll('[data-category]')];
  const tabStrip = page.querySelector('.preview-segment-filter-secondary-tabs');
  const pager = page.querySelector('.category-pager');
  const pages = [...page.querySelectorAll('.category-page')];
  const indicator = document.createElement('span');
  indicator.className = 'category-tab-indicator';
  tabStrip.append(indicator);
  let scrollTimer;
  let mouseDrag;
  let pointerHeld = false;
  let touchDrag;
  let touchSettling = false;
  let touchSettleTimer;
  let suppressClick = false;
  let paintQueued = false;
  let scrollRoot;
  let pullCleanup = () => {};
  let disposed = false;
  const lifecycle = new AbortController();
  const scrollPositions = new Map([[id, 0]]);
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const renderPage = (index, query = '') => {
    pages[index].querySelector('[data-api-list]').innerHTML = categoryItems(groups[index], query);
  };
  const scrollTabIntoView = (index) => {
    const tab = tabs[index];
    tabStrip.scrollTo({ left: tab.offsetLeft - (tabStrip.clientWidth - tab.clientWidth) / 2, behavior: reducedMotion.matches ? 'instant' : 'smooth' });
  };
  const paintProgress = () => {
    const width = pager.clientWidth;
    if (!width) return;
    const position = Math.max(0, Math.min(groups.length - 1, pager.scrollLeft / width));
    const leftIndex = Math.floor(position);
    const rightIndex = Math.min(groups.length - 1, leftIndex + 1);
    const progress = position - leftIndex;
    const leftTab = tabs[leftIndex];
    const rightTab = tabs[rightIndex];
    const indicatorWidth = tabs[0].offsetWidth || 1;
    const x = leftTab.offsetLeft + (rightTab.offsetLeft - leftTab.offsetLeft) * progress;
    const targetWidth = leftTab.offsetWidth + (rightTab.offsetWidth - leftTab.offsetWidth) * progress;
    indicator.style.width = `${indicatorWidth}px`;
    indicator.style.transform = `translateX(${x}px) scaleX(${targetWidth / indicatorWidth})`;
    if (progress > 0 && progress < 1) {
      const indicatorCenter = x + targetWidth / 2;
      const safeInset = 24;
      if (indicatorCenter < tabStrip.scrollLeft + safeInset) tabStrip.scrollLeft = indicatorCenter - safeInset;
      else if (indicatorCenter > tabStrip.scrollLeft + tabStrip.clientWidth - safeInset) tabStrip.scrollLeft = indicatorCenter - tabStrip.clientWidth + safeInset;
    }
    for (const tab of tabs) tab.style.color = '';
    leftTab.style.color = `color-mix(in srgb, var(--text-1) ${(1 - progress) * 100}%, var(--text-2))`;
    if (rightTab !== leftTab) rightTab.style.color = `color-mix(in srgb, var(--text-1) ${progress * 100}%, var(--text-2))`;
    pager.style.height = `${pages[leftIndex].scrollHeight + (pages[rightIndex].scrollHeight - pages[leftIndex].scrollHeight) * progress}px`;
  };
  const queuePaint = () => {
    if (paintQueued) return;
    paintQueued = true;
    requestAnimationFrame(() => { paintQueued = false; paintProgress(); });
  };
  const commitSelection = () => {
    if (pointerHeld || touchSettling) return;
    const width = pager.clientWidth;
    if (!width) return;
    const index = Math.max(0, Math.min(groups.length - 1, Math.round(pager.scrollLeft / width)));
    const nextGroup = groups[index];
    const changed = activeGroupId !== nextGroup.id;
    if (changed) {
      activeGroupId = nextGroup.id;
      page.querySelector('.page-intro h1').textContent = nextGroup.name;
      page.querySelector('.page-intro p').textContent = demoCountFor(nextGroup) ? `${demoCountFor(nextGroup)} 个可体验场景` : '接入资料与适用条件';
      for (const tab of tabs) {
        const selected = tab.dataset.category === nextGroup.id;
        tab.classList.toggle('is-active', selected);
        tab.setAttribute('aria-selected', String(selected));
      }
      page.querySelectorAll('.side-link[data-route="/category"]').forEach((link) => link.classList.toggle('active', link.dataset.id === nextGroup.id));
      for (const item of pages) {
        item.removeAttribute('id');
        item.querySelector('[data-search]').removeAttribute('id');
      }
      pages[index].id = 'api-list';
      pages[index].querySelector('[data-search]').id = 'api-search';
      scrollTabIntoView(index);
    }
    paintProgress();
    if (changed && scrollRoot) scrollRoot.scrollTop = scrollPositions.get(nextGroup.id) ?? 0;
  };
  const selectTab = (nextId) => {
    const index = groups.findIndex((entry) => entry.id === nextId);
    if (index < 0) return;
    if (scrollRoot) scrollPositions.set(activeGroupId, scrollRoot.scrollTop);
    pager.scrollTo({ left: index * pager.clientWidth, behavior: reducedMotion.matches ? 'instant' : 'smooth' });
  };
  pager.addEventListener('input', (event) => {
    if (!event.target.matches('[data-search]')) return;
    const index = groups.findIndex((entry) => entry.id === event.target.dataset.search);
    renderPage(index, event.target.value.trim().toLowerCase());
    paintProgress();
  });
  pager.addEventListener('toggle', queuePaint, true);
  for (const tab of tabs) tab.addEventListener('click', () => selectTab(tab.dataset.category));
  tabStrip.addEventListener('keydown', (event) => {
    if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return;
    const index = groups.findIndex((entry) => entry.id === activeGroupId);
    const next = groups[index + (event.key === 'ArrowRight' ? 1 : -1)];
    if (!next) return;
    event.preventDefault();
    selectTab(next.id);
    tabs.find((tab) => tab.dataset.category === next.id).focus();
  });
  page.addEventListener('categorychange', (event) => selectTab(event.detail.id));
  pager.addEventListener('scroll', () => {
    queuePaint();
    clearTimeout(scrollTimer);
    scrollTimer = setTimeout(commitSelection, 110);
  }, { passive: true });
  pager.addEventListener('scrollend', commitSelection);
  pager.addEventListener('touchstart', (event) => {
    if (event.touches.length !== 1) return;
    if (scrollRoot) scrollPositions.set(activeGroupId, scrollRoot.scrollTop);
    clearTimeout(touchSettleTimer);
    touchSettling = false;
    pager.style.scrollSnapType = '';
    touchDrag = { x: event.touches[0].clientX, y: event.touches[0].clientY, left: pager.scrollLeft, startedAt: performance.now() };
  }, { passive: true });
  pager.addEventListener('touchend', (event) => {
    if (!touchDrag) return;
    const dx = event.changedTouches[0].clientX - touchDrag.x;
    const dy = event.changedTouches[0].clientY - touchDrag.y;
    if (Math.abs(dx) <= Math.abs(dy) * 1.2 || Math.abs(dx) < 8) { touchDrag = undefined; return; }
    const width = pager.clientWidth;
    const from = Math.round(touchDrag.left / width);
    const velocity = Math.abs(dx) / Math.max(1, performance.now() - touchDrag.startedAt);
    const advance = Math.abs(dx) >= width * 0.3 || velocity > 0.35;
    const index = Math.max(0, Math.min(groups.length - 1, from + (advance ? (dx < 0 ? 1 : -1) : 0)));
    touchDrag = undefined;
    touchSettling = true;
    pager.style.scrollSnapType = 'none';
    requestAnimationFrame(() => pager.scrollTo({ left: index * width, behavior: reducedMotion.matches ? 'instant' : 'smooth' }));
    touchSettleTimer = setTimeout(() => {
      pager.style.scrollSnapType = '';
      touchSettling = false;
      commitSelection();
    }, reducedMotion.matches ? 0 : 360);
  }, { passive: true });
  pager.addEventListener('touchcancel', () => { touchDrag = undefined; });
  pager.addEventListener('pointerdown', (event) => {
    pointerHeld = true;
    if (scrollRoot) scrollPositions.set(activeGroupId, scrollRoot.scrollTop);
    if (event.pointerType !== 'mouse' || event.button !== 0) return;
    mouseDrag = { x: event.clientX, y: event.clientY, left: pager.scrollLeft, startedAt: performance.now(), moved: false };
  });
  pager.addEventListener('pointermove', (event) => {
    if (!mouseDrag) return;
    const dx = event.clientX - mouseDrag.x;
    const dy = event.clientY - mouseDrag.y;
    if (!mouseDrag.moved && (Math.abs(dx) < 7 || Math.abs(dx) <= Math.abs(dy))) return;
    if (!mouseDrag.moved) {
      mouseDrag.moved = true;
      pager.setPointerCapture(event.pointerId);
      pager.classList.add('is-dragging');
    }
    pager.scrollLeft = mouseDrag.left - dx;
    event.preventDefault();
  });
  pager.addEventListener('pointerup', () => {
    pointerHeld = false;
    if (!mouseDrag) return;
    if (mouseDrag.moved) {
      suppressClick = true;
      const width = pager.clientWidth;
      const displacement = pager.scrollLeft - mouseDrag.left;
      const velocity = Math.abs(displacement) / Math.max(1, performance.now() - mouseDrag.startedAt);
      const from = Math.round(mouseDrag.left / width);
      const advance = Math.abs(displacement) >= width * 0.3 || velocity > 0.35;
      const index = Math.max(0, Math.min(groups.length - 1, from + (advance ? Math.sign(displacement) : 0)));
      pager.classList.remove('is-dragging');
      pager.scrollTo({ left: index * width, behavior: reducedMotion.matches ? 'instant' : 'smooth' });
      setTimeout(() => { suppressClick = false; }, 0);
    }
    mouseDrag = undefined;
  });
  pager.addEventListener('pointercancel', () => { pointerHeld = false; mouseDrag = undefined; pager.classList.remove('is-dragging'); });
  pager.addEventListener('click', (event) => {
    if (!suppressClick) return;
    event.preventDefault();
    event.stopPropagation();
  }, true);
  requestAnimationFrame(() => {
    if (disposed || !page.parentElement) return;
    scrollRoot = page.parentElement;
    scrollRoot?.addEventListener('scroll', () => {
      const width = pager.clientWidth;
      const currentIndex = groups.findIndex((entry) => entry.id === activeGroupId);
      if (!width || pointerHeld || touchSettling || Math.abs(pager.scrollLeft / width - currentIndex) > 0.02) return;
      scrollPositions.set(activeGroupId, scrollRoot.scrollTop);
    }, { passive: true, signal: lifecycle.signal });
    const initialIndex = groups.findIndex((entry) => entry.id === activeGroupId);
    pager.scrollLeft = initialIndex * pager.clientWidth;
    const initialTab = tabs[initialIndex];
    tabStrip.scrollLeft = initialTab.offsetLeft - (tabStrip.clientWidth - initialTab.clientWidth) / 2;
    paintProgress();
    pager.classList.add('is-ready');
    pullCleanup = mountPullRefresh(page, scrollRoot, () => {
      const index = groups.findIndex((entry) => entry.id === activeGroupId);
      const query = pages[index].querySelector('[data-search]').value.trim().toLowerCase();
      renderPage(index, query);
      paintProgress();
    });
  });
  return () => { disposed = true; lifecycle.abort(); pullCleanup(); clearTimeout(scrollTimer); clearTimeout(touchSettleTimer); };
}
