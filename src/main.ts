import hbSDK, { type MiniProgramPageFactory } from '@heybox/hb-sdk';
import { createApp } from 'vue';
import Home from './pages/Home.vue';
import Category from './pages/Category.vue';
import Scenario from './pages/Scenario.vue';
import { groups } from './catalog';
import { scenarios } from './scenarios';
import { navigation, type PageNavigation, type Path } from './navigation';
import './heybox-official.css';
import './heybox-icons.css';
import './app.css';

const root = document.querySelector<HTMLElement>('#app')!;
function page(path: Path, params: unknown, nav: PageNavigation) {
  const id = getId(params);
  const scenario = path === '/scenario' && scenarios.find((entry) => entry.id === id);
  const group = path === '/category' && (groups.find((entry) => entry.id === id) ?? groups[0]);
  const element = document.createElement('div');
  element.className = 'app-shell route-' + (scenario ? 'scenario' : group ? 'category' : 'home');
  const app = scenario
    ? createApp(Scenario, { scenario })
    : group
      ? createApp(Category, { group })
      : createApp(Home);
  app.provide(navigation, nav);
  app.mount(element);
  return { element, dispose: () => app.unmount() };
}

// A host without page-stack support cannot take over the system back button.
// Keep each view in its own scroll container and use the existing in-page controls.
function mountLocalPages(): PageNavigation {
  const stack: { viewport: HTMLElement; dispose: () => void }[] = [];
  function mount(path: Path, params?: { id: string }) {
    const view = page(path, params, nav);
    const viewport = document.createElement('div');
    viewport.className = 'local-viewport';
    viewport.append(view.element);
    const previous = stack.at(-1);
    if (previous) previous.viewport.hidden = true;
    root.append(viewport);
    stack.push({ viewport, dispose: view.dispose });
  }
  const nav: PageNavigation = {
    async push(path, params) {
      if (path === '/home') {
        while (stack.length > 1) await nav.pop();
      } else {
        mount(path, params);
      }
    },
    async pop() {
      if (stack.length <= 1) return false;
      const current = stack.pop()!;
      current.dispose();
      current.viewport.remove();
      stack.at(-1)!.viewport.hidden = false;
      return true;
    },
  };
  root.replaceChildren();
  mount('/home');
  return nav;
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
  let homeNavigator: PageNavigation | undefined;
  const route = (path: Path) => {
    const createPage: MiniProgramPageFactory = (params, nav) => {
      if (path === '/home') homeNavigator = nav;
      return page(path, params, nav);
    };
    return { createPage, transition };
  };
  try {
    await hbSDK.navigation.registerPages(
      {
        initialRoute: '/home',
        routes: {
          '/home': route('/home'),
          '/category': route('/category'),
          '/scenario': route('/scenario'),
        },
      },
      { outlet: root },
    );
  } catch (error) {
    console.warn('宿主页面栈注册失败，使用页内导航', { platform, error });
    return mountLocalPages();
  }
  if (!homeNavigator) throw new Error('宿主未挂载首页');
  return homeNavigator;
}

function handleLaunch(homeNavigator: PageNavigation) {
  try {
    const extra = hbSDK.share.getExtra();
    if (extra && typeof extra === 'object' && 'view' in extra) {
      const sharedId =
        extra?.view === 'invite'
          ? 'sharing'
          : extra.view === 'scenario' && 'id' in extra
            ? extra.id
            : undefined;
      if (typeof sharedId === 'string' && scenarios.some(({ id }) => id === sharedId)) {
        void homeNavigator
          .push('/scenario', { id: sharedId })
          .catch((error) => console.warn('打开分享示例失败', error));
      }
    }
  } catch (error) {
    console.warn('读取分享入口失败', error);
  }
  try {
    let lastCardLaunchId: string | undefined;
    hbSDK.workspaceCards.onLaunchContextChange((context) => {
      if (context?.cardId !== 'wukong-note' || context.launchId === lastCardLaunchId) return;
      lastCardLaunchId = context.launchId;
      void homeNavigator
        .push('/scenario', { id: 'workspace-card' })
        .catch((error) => console.warn('打开工作区卡片失败', error));
    });
  } catch {
    /* Other platforms have no card launch context. */
  }
}
registerApplicationRoutes()
  .then(handleLaunch)
  .catch((error) => {
    console.error('页面路由初始化失败', error);
    const message = document.createElement('main');
    message.className = 'navigation-error';
    message.textContent = '页面加载失败，请重新打开小程序。';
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
