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
