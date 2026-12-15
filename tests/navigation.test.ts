// @vitest-environment jsdom
import { afterEach, beforeEach, expect, test, vi } from 'vitest';

const sdk = vi.hoisted(() => ({
  environment: { getInfo: async () => ({ operatingSystem: { name: 'ios' } }) },
  navigation: { registerPages: vi.fn() },
  viewport: {
    getWindowInfo: async () => ({ statusBarHeight: 88 }),
    setNavigationBarStyle: async () => {},
  },
  workspaceCards: { onLaunchContextChange: vi.fn() },
  share: { getExtra: vi.fn() },
}));
vi.mock('@heybox/hb-sdk', () => ({ default: sdk }));

beforeEach(() => {
  vi.resetModules();
  vi.resetAllMocks();
  vi.stubGlobal('matchMedia', () => ({ matches: false }));
  vi.spyOn(console, 'warn').mockImplementation(() => {});
  document.body.innerHTML = '<div id="app"></div>';
});
afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

test.each(['REQUEST_UNSUPPORTED', 'METHOD_FORBIDDEN', 'METHOD_NOT_FOUND', 'CAPABILITY_UNAVAILABLE'])(
  '宿主返回 %s 时分享直达并通过页内返回回到首页', async (code) => {
    sdk.navigation.registerPages.mockRejectedValue({ code });
    sdk.share.getExtra.mockReturnValue({ view: 'scenario', id: 'feedback' });
    await import('../src/main');
    await vi.waitFor(() => expect(document.querySelector('.route-scenario')).toBeTruthy());
    document.querySelector<HTMLButtonElement>('.route-scenario [data-back]')!.click();
    expect(document.querySelector('.route-scenario')).toBeNull();
    expect(document.querySelector('.local-viewport:not([hidden]) .home-hero')).toBeTruthy();
  },
);
test.each([{ code: 'INVALID_PARAMS' }, new Error('挂载失败')])('注册异常 %s 不应静默降级', async (error) => {
  sdk.navigation.registerPages.mockRejectedValue(error);
  await import('../src/main');
  await vi.waitFor(() => expect(document.querySelector('.navigation-error')).toBeTruthy());
  expect(document.querySelector('.local-viewport')).toBeNull();
});
test('原生导航保留旧分享链接并按卡片启动 ID 去重', async () => {
  const push = vi.fn().mockResolvedValue(undefined);
  sdk.navigation.registerPages.mockImplementation(async ({ routes }) => {
    routes['/home'].createPage({}, { push });
  });
  sdk.share.getExtra.mockReturnValue({ view: 'invite' });
  await import('../src/main');
  await vi.waitFor(() => expect(push).toHaveBeenCalledWith('/scenario', { id: 'sharing' }));
  const launch = sdk.workspaceCards.onLaunchContextChange.mock.calls[0][0];
  for (const launchId of ['a', 'a', 'b']) launch({ launchId, cardId: 'wukong-note' });
  expect(push).toHaveBeenCalledTimes(3);
  expect(push).toHaveBeenLastCalledWith('/scenario', { id: 'workspace-card' });
  expect(document.querySelector('.local-viewport')).toBeNull();
});

test('桌面分类页缩窄后按原分类定位，不用旧滚动距离切换分类', async () => {
  const { mountCategoryPager } = await import('../src/category-pager');
  const { groups } = await import('../src/catalog');
  let resize!: () => void;
  vi.stubGlobal('ResizeObserver', class {
    constructor(callback: () => void) { resize = callback; }
    observe() {}
    disconnect() {}
  });
  const page = document.querySelector<HTMLElement>('#app')!;
  page.innerHTML = `
    <main class="main-content">
      <div class="preview-segment-filter-secondary-tabs">
        ${groups.map(g => `<button data-category="${g.id}"></button>`).join('')}
        <span class="category-tab-indicator"></span>
      </div>
      <div class="category-pager">${groups.map(() => '<div class="category-page"></div>').join('')}</div>
    </main>`;
  const pager = page.querySelector<HTMLElement>('.category-pager')!;
  let width = 720;
  Object.defineProperty(pager, 'clientWidth', { get: () => width });
  const select = vi.fn();
  const controller = mountCategoryPager(page, 'advanced', select, async () => {});
  try {
    resize();
    width = 360;
    pager.dispatchEvent(new Event('scrollend'));
    resize();
    expect(pager.scrollLeft).toBe(width * groups.findIndex(g => g.id === 'advanced'));
    expect(select).not.toHaveBeenCalled();
  } finally {
    controller.dispose();
  }
});

test('桌面端直接切换示例，切换开发面板保留邀请卡草稿', async () => {
  const { createApp, nextTick } = await import('vue');
  const { default: Desktop } = await import('../src/pages/Desktop.vue');
  const { navigation } = await import('../src/navigation');
  const { scenarios } = await import('../src/scenarios');
  const nav = { push: vi.fn().mockResolvedValue(undefined), pop: vi.fn() };
  const app = createApp(Desktop);
  const root = document.querySelector<HTMLElement>('#app')!;
  app.provide(navigation, nav);
  app.mount(root);
  try {
    expect(root.querySelectorAll('.desk-item[data-id]')).toHaveLength(scenarios.length);
    const input = root.querySelector<HTMLInputElement>('[name="title"]')!;
    input.value = '未保存的邀请';
    input.dispatchEvent(new Event('input'));
    root.querySelectorAll<HTMLButtonElement>('.desk-tabs button')[1].click();
    await nextTick();
    expect(root.querySelector('.workflow-ability')).toBeTruthy();
    expect(root.querySelector('[data-preview-title]')?.textContent).toBe(input.value);
    root.querySelector<HTMLButtonElement>('.desk-item[data-id="feedback"]')!.click();
    await nextTick();
    expect(root.querySelector('.desk-toolbar h1')?.textContent).toBe('保存一张卡片');
    expect(nav.push).not.toHaveBeenCalled();
    root.querySelector<HTMLButtonElement>('.desk-group')!.click();
    expect(nav.push).toHaveBeenCalledWith('/category', { id: 'experience' });
  } finally {
    app.unmount();
  }
});
