const THRESHOLD = 64;
const pause = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

// A page gesture, not a separate SDK API or destination.
export function mountPullRefresh(page: HTMLElement, scrollRoot: HTMLElement, onRefresh: () => Promise<void>) {
  const content = page.querySelector<HTMLElement>('.main-content')!;
  const label = page.querySelector<HTMLElement>('.pull-indicator span')!;
  const controller = new AbortController();
  let startX = 0;
  let startY = 0;
  let distance = 0;
  let tracking = false;
  let axis: 'horizontal' | 'vertical' | undefined;
  let refreshing = false;
  let settleTimer: number | undefined;

  const moveTo = (next: number) => {
    distance = Math.max(0, Math.min(90, next));
    page.style.setProperty('--pull-distance', `${distance}px`);
    page.dataset.pullState = refreshing
      ? 'refreshing'
      : distance >= THRESHOLD
        ? 'ready'
        : distance
          ? 'pulling'
          : 'idle';
    if (!refreshing) label.textContent = distance >= THRESHOLD ? '松手刷新' : '继续下拉';
  };
  const settle = () => {
    content.classList.add('is-settling');
    moveTo(0);
    clearTimeout(settleTimer);
    settleTimer = setTimeout(() => content.classList.remove('is-settling'), 250);
  };
  const refresh = async () => {
    if (refreshing) return;
    refreshing = true;
    content.classList.add('is-settling');
    moveTo(THRESHOLD);
    label.textContent = '正在刷新';
    try {
      await Promise.all([onRefresh(), pause(350)]);
      if (controller.signal.aborted) return;
      label.textContent = '已刷新';
    } catch {
      if (controller.signal.aborted) return;
      label.textContent = '刷新失败';
    } finally {
      await pause(250);
      refreshing = false;
      if (!controller.signal.aborted) settle();
    }
  };
  const start = (x: number, y: number, target: EventTarget | null) => {
    if (
      refreshing ||
      scrollRoot?.scrollTop > 0 ||
      (target instanceof Element && target.closest('input, textarea, select'))
    )
      return;
    clearTimeout(settleTimer);
    content.classList.remove('is-settling');
    startX = x;
    startY = y;
    tracking = true;
    axis = undefined;
  };
  const move = (x: number, y: number) => {
    if (!tracking) return false;
    const dx = x - startX;
    const dy = y - startY;
    if (!axis && Math.max(Math.abs(dx), Math.abs(dy)) > 6)
      axis = Math.abs(dx) > Math.abs(dy) ? 'horizontal' : 'vertical';
    if (axis === 'horizontal') {
      tracking = false;
      return false;
    }
    if (axis !== 'vertical' || dy <= 0) return false;
    moveTo(dy * 0.55);
    return true;
  };
  const end = () => {
    if (!tracking) return;
    tracking = false;
    if (distance >= THRESHOLD) void refresh();
    else if (distance) settle();
  };
  const cancel = () => {
    if (tracking) {
      tracking = false;
      settle();
    }
  };

  content.addEventListener(
    'touchstart',
    (event) => {
      if (event.touches.length === 1) start(event.touches[0].clientX, event.touches[0].clientY, event.target);
    },
    { passive: true, signal: controller.signal },
  );
  content.addEventListener(
    'touchmove',
    (event) => {
      if (event.touches.length === 1 && move(event.touches[0].clientX, event.touches[0].clientY))
        event.preventDefault();
    },
    { passive: false, signal: controller.signal },
  );
  content.addEventListener('touchend', end, { signal: controller.signal });
  content.addEventListener('touchcancel', cancel, { signal: controller.signal });
  content.addEventListener(
    'pointerdown',
    (event) => {
      if (
        event.pointerType !== 'mouse' ||
        event.button !== 0 ||
        (event.target instanceof Element &&
          event.target.closest('button, a, summary, label, input, textarea, select'))
      )
        return;
      start(event.clientX, event.clientY, event.target);
      if (tracking) content.setPointerCapture(event.pointerId);
    },
    { signal: controller.signal },
  );
  content.addEventListener(
    'pointermove',
    (event) => {
      if (event.pointerType === 'mouse' && move(event.clientX, event.clientY)) event.preventDefault();
    },
    { signal: controller.signal },
  );
  content.addEventListener('pointerup', end, { signal: controller.signal });
  content.addEventListener('pointercancel', cancel, { signal: controller.signal });

  return () => {
    controller.abort();
    clearTimeout(settleTimer);
  };
}
