import hbSDK, { type MiniProgramPageFactory, type MiniProgramPageNavigator } from '@heybox/hb-sdk';
import { createApp, type Component } from 'vue';
import Home from './pages/Home.vue';
import Category from './pages/Category.vue';
import Scenario from './pages/Scenario.vue';
import { groups } from './catalog';
import { scenarios } from './scenarios';
import { navigation } from './navigation';
import './heybox-official.css';
import './heybox-icons.css';
import './app.css';

const root = document.querySelector<HTMLElement>('#app')!;
let homeNavigator: MiniProgramPageNavigator;
function page(
  name: string,
  component: Component,
  nav: MiniProgramPageNavigator,
  props: Record<string, unknown> = {},
) {
  const element = document.createElement('div');
  element.className = 'app-shell route-' + name;
  const app = createApp(component, props);
  app.provide(navigation, nav);
  app.mount(element);
  return { element, dispose: () => app.unmount() };
}

function getId(params: unknown) {
  return params && typeof params === 'object' && 'id' in params ? params.id : undefined;
}

async function registerApplicationRoutes() {
  let platform = 'unknown';
  try {
    platform = (await hbSDK.environment.getInfo()).operatingSystem.name;
  } catch {
    /* The router will report an unsupported Host if handshake failed. */
  }
  const isDesktop = ['windows', 'macos'].includes(platform);
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const transition: 'none' | 'slide' = isDesktop || reduceMotion ? 'none' : 'slide';
  const route = (createPage: MiniProgramPageFactory) => ({ createPage, transition });
  return hbSDK.navigation.registerPages(
    {
      initialRoute: '/home',
      routes: {
        '/home': route((_params, nav) => {
          homeNavigator = nav;
          return page('home', Home, nav);
        }),
        '/category': route((params, nav) => {
          const group = groups.find((g) => g.id === getId(params)) ?? groups[0];
          return page('category', Category, nav, { group });
        }),
        '/scenario': route((params, nav) => {
          const scenario = scenarios.find((s) => s.id === getId(params));
          return scenario ? page('scenario', Scenario, nav, { scenario }) : page('home', Home, nav);
        }),
      },
    },
    { outlet: root },
  );
}
registerApplicationRoutes()
  .then(() => {
    const extra = hbSDK.share.getExtra();
    if (extra && typeof extra === 'object' && 'view' in extra) {
      const sharedId =
        extra?.view === 'invite'
          ? 'sharing'
          : extra.view === 'scenario' && 'id' in extra
            ? extra.id
            : undefined;
      if (scenarios.some(({ id }) => id === sharedId)) {
        void homeNavigator
          .push('/scenario', { id: sharedId })
          .catch((error) => console.warn('打开分享示例失败', error));
      }
    }
    try {
      let lastCardLaunchId: string | undefined;
      hbSDK.workspaceCards.onLaunchContextChange((context) => {
        if (context?.cardId !== 'wukong-note' || context.launchId === lastCardLaunchId) return;
        lastCardLaunchId = context.launchId;
        void homeNavigator?.push('/scenario', { id: 'workspace-card' });
      });
    } catch {
      /* Other platforms have no card launch context. */
    }
  })
  .catch((error) => {
    console.error('页面路由初始化失败', error);
    const message = document.createElement('main');
    message.className = 'navigation-error';
    message.textContent = '页面无法打开，请更新小黑盒客户端后重试。';
    root.replaceChildren(message);
  });

const scheme = window.matchMedia('(prefers-color-scheme: dark)');
async function syncHostTopHeight() {
  try {
    const info = await hbSDK.viewport.getWindowInfo();
    const height = Number(info.statusBarHeight);
    if (Number.isFinite(height) && height >= 44) {
      document.documentElement.style.setProperty('--host-top-height', `${Math.min(height, 120)}px`);
    }
  } catch (error) {
    console.warn('读取宿主导航高度失败，使用默认高度', error);
  }
}
function syncNavigationBar() {
  hbSDK.viewport
    .setNavigationBarStyle({ foregroundStyle: scheme.matches ? 'light' : 'dark' })
    .catch(() => {});
}
scheme.addEventListener?.('change', syncNavigationBar);
window.addEventListener('resize', syncHostTopHeight);
syncHostTopHeight();
syncNavigationBar();
