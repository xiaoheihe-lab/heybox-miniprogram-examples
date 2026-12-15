import { mountPullRefresh } from './pull-refresh';
import { groups, type Group } from './catalog';

// Owns tab selection, swipe progress, per-tab scroll position and pull refresh.
export function mountCategoryPager(
  page: HTMLElement,
  id: string,
  onSelect: (group: Group) => void,
  onRefresh: (id: string) => Promise<void>,
) {
  let activeGroupId = id;
  let panelWidth = 0;
  let stripWidth = 0;
  const tabs = [...page.querySelectorAll<HTMLElement>('[data-category]')];
  const tabStrip = page.querySelector<HTMLElement>('.preview-segment-filter-secondary-tabs')!;
  const pager = page.querySelector<HTMLElement>('.category-pager')!;
  const pages = [...page.querySelectorAll<HTMLElement>('.category-page')];
  const indicator = tabStrip.querySelector<HTMLElement>('.category-tab-indicator')!;
  type Drag = { x: number; y: number; left: number; startedAt: number };
  let scrollTimer: number | undefined;
  let mouseDrag: (Drag & { moved: boolean }) | undefined;
  let pointerHeld = false;
  let touchDrag: Drag | undefined;
  let touchSettling = false;
  let touchSettleTimer: number | undefined;
  let suppressClick = false;
  let paintQueued = false;
  let scrollRoot: HTMLElement | undefined;
  let pullCleanup = () => {};
  let disposed = false;
  const lifecycle = new AbortController();
  const scrollPositions = new Map([[id, 0]]);
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const scrollTabIntoView = (index: number) => {
    const tab = tabs[index];
    tabStrip.scrollTo({
      left: tab.offsetLeft - (tabStrip.clientWidth - tab.clientWidth) / 2,
      behavior: reducedMotion.matches ? 'instant' : 'smooth',
    });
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
      if (indicatorCenter < tabStrip.scrollLeft + safeInset)
        tabStrip.scrollLeft = indicatorCenter - safeInset;
      else if (indicatorCenter > tabStrip.scrollLeft + tabStrip.clientWidth - safeInset)
        tabStrip.scrollLeft = indicatorCenter - tabStrip.clientWidth + safeInset;
    }
    for (const tab of tabs) tab.style.color = '';
    leftTab.style.color = `color-mix(in srgb, var(--text-1) ${(1 - progress) * 100}%, var(--text-2))`;
    if (rightTab !== leftTab)
      rightTab.style.color = `color-mix(in srgb, var(--text-1) ${progress * 100}%, var(--text-2))`;
    pager.style.height = `${pages[leftIndex].scrollHeight + (pages[rightIndex].scrollHeight - pages[leftIndex].scrollHeight) * progress}px`;
  };
  const queuePaint = () => {
    if (paintQueued) return;
    paintQueued = true;
    requestAnimationFrame(() => {
      paintQueued = false;
      if (!disposed) paintProgress();
    });
  };
  const commitSelection = () => {
    if (pointerHeld || touchSettling || pager.clientWidth !== panelWidth) return;
    const width = pager.clientWidth;
    if (!width) return;
    const index = Math.max(0, Math.min(groups.length - 1, Math.round(pager.scrollLeft / width)));
    const nextGroup = groups[index];
    const changed = activeGroupId !== nextGroup.id;
    if (changed) {
      activeGroupId = nextGroup.id;
      onSelect(nextGroup);
      scrollTabIntoView(index);
    }
    paintProgress();
    if (changed && scrollRoot) scrollRoot.scrollTop = scrollPositions.get(nextGroup.id) ?? 0;
  };
  const selectTab = (nextId: string) => {
    const index = groups.findIndex((entry) => entry.id === nextId);
    if (index < 0) return;
    if (scrollRoot) scrollPositions.set(activeGroupId, scrollRoot.scrollTop);
    pager.scrollTo({
      left: index * pager.clientWidth,
      behavior: !tabStrip.clientWidth || reducedMotion.matches ? 'instant' : 'smooth',
    });
  };
  // 窗口缩放会改变每页宽度。按当前分类重定位，不能把旧滚动距离当作一次切换。
  const alignSelection = () => {
    panelWidth = pager.clientWidth;
    stripWidth = tabStrip.clientWidth;
    const index = groups.findIndex((entry) => entry.id === activeGroupId);
    pager.scrollLeft = index * panelWidth;
    const tab = tabs[index];
    tabStrip.scrollLeft = tab.offsetLeft - (tabStrip.clientWidth - tab.clientWidth) / 2;
  };
  const observer = new ResizeObserver(() => {
    if (pager.clientWidth && (pager.clientWidth !== panelWidth || tabStrip.clientWidth !== stripWidth)) {
      alignSelection();
    }
    queuePaint();
  });
  pages.forEach((panel) => observer.observe(panel));
  observer.observe(tabStrip);
  tabStrip.addEventListener('keydown', (event) => {
    if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return;
    const index = groups.findIndex((entry) => entry.id === activeGroupId);
    const next = groups[index + (event.key === 'ArrowRight' ? 1 : -1)];
    if (!next) return;
    event.preventDefault();
    selectTab(next.id);
    tabs.find((tab) => tab.dataset.category === next.id)?.focus();
  });
  pager.addEventListener(
    'scroll',
    () => {
      queuePaint();
      clearTimeout(scrollTimer);
      scrollTimer = setTimeout(commitSelection, 110);
    },
    { passive: true },
  );
  pager.addEventListener('scrollend', commitSelection);
  pager.addEventListener(
    'touchstart',
    (event) => {
      if (event.touches.length !== 1) return;
      if (scrollRoot) scrollPositions.set(activeGroupId, scrollRoot.scrollTop);
      clearTimeout(touchSettleTimer);
      touchSettling = false;
      pager.style.scrollSnapType = '';
      touchDrag = {
        x: event.touches[0].clientX,
        y: event.touches[0].clientY,
        left: pager.scrollLeft,
        startedAt: performance.now(),
      };
    },
    { passive: true },
  );
  pager.addEventListener(
    'touchend',
    (event) => {
      if (!touchDrag) return;
      const dx = event.changedTouches[0].clientX - touchDrag.x;
      const dy = event.changedTouches[0].clientY - touchDrag.y;
      if (Math.abs(dx) <= Math.abs(dy) * 1.2 || Math.abs(dx) < 8) {
        touchDrag = undefined;
        return;
      }
      const width = pager.clientWidth;
      const from = Math.round(touchDrag.left / width);
      const velocity = Math.abs(dx) / Math.max(1, performance.now() - touchDrag.startedAt);
      const advance = Math.abs(dx) >= width * 0.3 || velocity > 0.35;
      const index = Math.max(0, Math.min(groups.length - 1, from + (advance ? (dx < 0 ? 1 : -1) : 0)));
      touchDrag = undefined;
      touchSettling = true;
      pager.style.scrollSnapType = 'none';
      requestAnimationFrame(() =>
        pager.scrollTo({ left: index * width, behavior: reducedMotion.matches ? 'instant' : 'smooth' }),
      );
      touchSettleTimer = setTimeout(
        () => {
          pager.style.scrollSnapType = '';
          touchSettling = false;
          commitSelection();
        },
        reducedMotion.matches ? 0 : 360,
      );
    },
    { passive: true },
  );
  pager.addEventListener('touchcancel', () => {
    touchDrag = undefined;
  });
  pager.addEventListener('pointerdown', (event) => {
    pointerHeld = true;
    if (scrollRoot) scrollPositions.set(activeGroupId, scrollRoot.scrollTop);
    if (event.pointerType !== 'mouse' || event.button !== 0) return;
    mouseDrag = {
      x: event.clientX,
      y: event.clientY,
      left: pager.scrollLeft,
      startedAt: performance.now(),
      moved: false,
    };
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
      setTimeout(() => {
        suppressClick = false;
      }, 0);
    }
    mouseDrag = undefined;
  });
  pager.addEventListener('pointercancel', () => {
    pointerHeld = false;
    mouseDrag = undefined;
    pager.classList.remove('is-dragging');
  });
  pager.addEventListener(
    'click',
    (event) => {
      if (!suppressClick) return;
      event.preventDefault();
      event.stopPropagation();
    },
    true,
  );
  requestAnimationFrame(() => {
    if (disposed || !page.parentElement) return;
    scrollRoot = page.parentElement;
    scrollRoot?.addEventListener(
      'scroll',
      () => {
        const width = pager.clientWidth;
        const currentIndex = groups.findIndex((entry) => entry.id === activeGroupId);
        if (
          !width ||
          pointerHeld ||
          touchSettling ||
          Math.abs(pager.scrollLeft / width - currentIndex) > 0.02
        )
          return;
        scrollPositions.set(activeGroupId, scrollRoot!.scrollTop);
      },
      { passive: true, signal: lifecycle.signal },
    );
    alignSelection();
    paintProgress();
    pager.classList.add('is-ready');
    pullCleanup = mountPullRefresh(page, scrollRoot, async () => {
      await onRefresh(activeGroupId);
      queuePaint();
    });
  });
  return {
    selectTab,
    dispose() {
      disposed = true;
      observer.disconnect();
      lifecycle.abort();
      pullCleanup();
      clearTimeout(scrollTimer);
      clearTimeout(touchSettleTimer);
    },
  };
}
