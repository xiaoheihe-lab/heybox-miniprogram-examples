import hbSDK from '@heybox/hb-sdk';
import catalog from './api-catalog.json';
import referenceExamples from './reference-examples.json';
import { scenarios } from './scenarios.js';
import { highlightCode as highlight } from './code-highlight.js';
import demoSource from './demos.js?raw';
import { mountCategoryPager } from './category-pager.js';
import { workflowMarkup, mountWorkflow } from './scenario-workflows.js';
import { recipes, recipePrompt } from './recipes.js';
import { groups, demoCountFor, demoCount, summaryFor, scenarioCompatibility, versionTags, referencePrompt, categoryItems, searchCatalog } from './catalog-view.js';
import { escapeHtml } from './html.js';
import logoUrl from '../assets/icon.png';
import coverUrl from './assets/home-cover.jpg';
import './heybox-official.css';
import './heybox-icons.css';
import './app.css';

const root = document.querySelector('#app');

async function copyToClipboard(button, text) {
  const previous = button.textContent;
  try { await hbSDK.device.setClipboard({ text }); button.textContent = '已复制'; }
  catch { button.textContent = '复制失败'; }
  setTimeout(() => { if (button.isConnected) button.textContent = previous; }, 2000);
}

function sectionTitle(title) {
  return `<span data-hb-component="GroupBarTitle" class="preview-group-bar-title is-list-follow"><span class="preview-group-bar-title-text"><span class="preview-group-bar-title-main">${title}</span></span></span>`;
}

function shell(content, active, nav, currentRoute) {
  const page = document.createElement('div');
  page.className = `app-shell route-${currentRoute.slice(1)}`;
  const navTitle = currentRoute === '/home' ? 'API 实例' : currentRoute === '/category' ? '场景示例' : groups.find((group) => group.id === active)?.name || '场景示例';
  page.innerHTML = `<nav class="mini-nav" aria-label="页面导航"><span class="mini-nav-slot mini-nav-left">${currentRoute === '/home' ? '' : '<button class="mini-nav-back" type="button" data-back aria-label="返回上一页"><i class="hb-icon hb-icon-common_arrow_left_line" data-hb-icon="common_arrow_left_line" aria-hidden="true"></i></button>'}</span><strong>${currentRoute === '/home' ? `<img src="${logoUrl}" alt="" />` : ''}${navTitle}</strong><span class="mini-nav-slot mini-nav-right"></span></nav><header class="topbar"><button class="brand" type="button" data-route="/home"><span class="brand-logo"><img src="${logoUrl}" alt="" /></span><span>小程序工坊 <b>API 实例</b></span></button><span class="topbar-meta">基于 hb-sdk <i></i></span></header><div class="layout"><aside class="sidebar"><div class="sidebar-title">示例场景</div><button class="side-link ${active === 'home' ? 'active' : ''}" type="button" data-route="/home"><i class="hb-icon hb-icon-common_function_line" data-hb-icon="common_function_line" aria-hidden="true"></i><span>总览</span></button>${groups.map((group) => `<button class="side-link ${active === group.id ? 'active' : ''}" type="button" data-route="/category" data-id="${group.id}"><i class="hb-icon hb-icon-${group.icon}" data-hb-icon="${group.icon}" aria-hidden="true"></i><span>${group.name}</span><small>${demoCountFor(group)}</small></button>`).join('')}<div class="sidebar-foot">基于 @heybox/hb-sdk 0.10.1</div></aside><main class="main-content">${content}</main></div>`;
  page.addEventListener('click', (event) => {
    const trigger = event.target.closest('[data-route], [data-back]');
    if (!trigger || !page.contains(trigger)) return;
    event.preventDefault();
    if (trigger.hasAttribute('data-back')) {
      void nav.pop().catch((error) => console.error('页面返回失败', error));
      return;
    }
    const path = trigger.dataset.route;
    const id = trigger.dataset.id;
    if (currentRoute === '/category' && path === '/category') {
      page.dispatchEvent(new CustomEvent('categorychange', { detail: { id } }));
      return;
    }
    if (path === currentRoute && (path !== '/category' || id === active)) return;
    void nav.push(path, id ? { id } : undefined).catch((error) => console.error('页面打开失败', error));
  });
  page.addEventListener('click', async (event) => {
    const trigger = event.target.closest('[data-copy-reference], [data-copy-recipe]');
    if (!trigger) return;
    const recipe = recipes.find((entry) => entry.id === trigger.dataset.copyRecipe);
    const item = catalog.find((entry) => entry.id === trigger.dataset.copyReference);
    const prompt = recipe ? recipePrompt(recipe) : item ? referencePrompt(item) : '';
    if (!prompt) return;
    await copyToClipboard(trigger, prompt);
  });
  return page;
}

function renderHome(nav) {
  const page = shell(`
    <section class="home-hero">
      <h1><img src="${coverUrl}" alt="小程序工坊 API 实例" width="960" height="540" /></h1>
      <div class="home-hero-copy"><strong>先体验，再交给 Agent 实现</strong><span>${scenarios.length} 个场景 · ${demoCount} 种操作</span></div>
    </section>
    <label data-hb-component="SearchBar" class="preview-searchbar search home-search"><span class="preview-searchbar-icon hb-icon hb-icon-common_search_line" data-hb-icon="common_search_line" aria-hidden="true"></span><input class="preview-searchbar-text" id="home-search" type="search" placeholder="搜索想实现的功能或 API" autocomplete="off" /></label>
    <div id="home-search-results" hidden>${sectionTitle('搜索结果')}<span id="search-count" class="search-count"></span><div class="list-card" id="search-list"></div></div>
    <div id="home-browse">
      <section class="home-featured">${sectionTitle('先试一个')}<div class="quick-grid">${['environment', 'feedback', 'local-data'].map((id, index) => { const scenario = scenarios.find((entry) => entry.id === id); return `<button class="quick-card" type="button" data-route="/scenario" data-id="${id}"><span class="quick-number">0${index + 1}</span>${index === 0 ? `<i class="quick-glyph hb-icon hb-icon-${scenario.icon}" aria-hidden="true"></i>` : ''}<span class="quick-copy"><strong>${scenario.title}</strong>${versionTags(scenarioCompatibility(scenario))}<small>${scenario.description}</small></span><i class="hb-icon hb-icon-common_arrow_right_line" data-hb-icon="common_arrow_right_line" aria-hidden="true"></i></button>`; }).join('')}</div></section>
      <section class="home-categories">${sectionTitle('按场景探索')}<div class="category-grid">${groups.map((group) => `<button class="category-card" type="button" data-route="/category" data-id="${group.id}"><span class="category-symbol"><i class="hb-icon hb-icon-${group.icon}" data-hb-icon="${group.icon}" aria-hidden="true"></i></span><span class="category-text"><strong>${group.name}</strong><small>${demoCountFor(group) ? `${demoCountFor(group)} 个可体验场景` : '接入资料与适用条件'}</small></span><i class="category-arrow hb-icon hb-icon-common_arrow_right_line" data-hb-icon="common_arrow_right_line" aria-hidden="true"></i></button>`).join('')}</div></section>
    </div>`, 'home', nav, '/home');
  const input = page.querySelector('#home-search');
  const results = page.querySelector('#home-search-results');
  const browse = page.querySelector('#home-browse');
  const list = page.querySelector('#search-list');
  input.addEventListener('input', () => {
    const query = input.value.trim().toLowerCase();
    results.hidden = !query;
    browse.hidden = Boolean(query);
    if (!query) return;
    const { count, markup } = searchCatalog(query);
    page.querySelector('#search-count').textContent = `${count} 项`;
    list.innerHTML = markup;
  });
  return page;
}

function renderCategory(id, nav) {
  const group = groups.find((entry) => entry.id === id);
  if (!group) return renderHome(nav);
  const page = shell(`
    <div class="pull-indicator" role="status"><i class="hb-icon hb-icon-common_refresh_line" aria-hidden="true"></i><span>继续下拉</span></div>
    <div class="pull-surface">
    <div class="page-nav"><button class="back-button" type="button" data-back aria-label="返回总览">‹</button><span>场景示例</span></div>
    <div class="page-intro"><div><h1>${group.name}</h1><p>${demoCountFor(group) ? `${demoCountFor(group)} 个可体验场景` : '接入资料与适用条件'}</p></div></div>
    <nav class="category-switcher preview-segment-filter-secondary" data-hb-component="SegmentFilter-Secondary" aria-label="切换 API 分类"><span class="preview-segment-filter-secondary-tabs" role="tablist">${groups.map((entry) => `<button class="preview-segment-filter-secondary-tab ${entry.id === id ? 'is-active' : ''}" type="button" role="tab" data-category="${entry.id}" aria-selected="${entry.id === id}" aria-controls="api-list">${entry.name}</button>`).join('')}</span></nav>
    <div class="category-pager"><div class="category-pages">${groups.map((entry) => `<div class="category-page" data-page="${entry.id}" role="tabpanel" ${entry.id === id ? 'id="api-list"' : ''}><label data-hb-component="SearchBar" class="preview-searchbar search"><span class="preview-searchbar-icon hb-icon hb-icon-common_search_line" data-hb-icon="common_search_line" aria-hidden="true"></span><input class="preview-searchbar-text" data-search="${entry.id}" ${entry.id === id ? 'id="api-search"' : ''} type="search" placeholder="在${entry.name}中搜索" /></label><div data-api-list>${categoryItems(entry)}</div></div>`).join('')}</div></div>
    </div>`, id, nav, '/category');
  return { element: page, dispose: mountCategoryPager({ page, id, groups, categoryItems, demoCountFor }) };
}

function sourceFor(id) {
  const start = demoSource.indexOf(`// @demo ${id}\n`);
  if (start < 0) return referenceExamples[id] || '';
  const end = demoSource.indexOf('// @end', start);
  const block = demoSource.slice(start, end).split('\n').slice(1).join('\n').trim();
  const statement = block.replace(/^'[^']+':\s*\{/, 'const example = {').replace(/},?\s*$/, '};');
  return `import hbSDK from '@heybox/hb-sdk';\n\n${statement}`;
}

function previewSourceFor(source) {
  const runLine = source.split('\n').find((line) => line.includes('run: async') && line.includes('hbSDK.'));
  if (!runLine) return source;
  const expression = runLine.trim()
    .replace(/^const example = \{\s*/, '')
    .replace(/^run:/, 'const run =')
    .replace(/,\s*$/, ';')
    .replace(/\s*};$/, ';');
  return `import hbSDK from '@heybox/hb-sdk';\n\n${expression}`;
}

function promptFor(scenario) {
  return `请在当前小黑盒工坊小程序项目中实现「${scenario.title}」。\n目标：${scenario.agentTask}\n可以参考 @heybox/hb-sdk 的 ${scenario.apiIds.join('、')}。请先阅读 https://docs.xiaoheihe.cn/hb_sdk/llms.txt 和相关文档，核对项目安装的 SDK 版本、权限与平台支持，再选择调用方式。\n请启动本地预览并验证：${scenario.agentCheck}。完成后告诉我改动文件、预览入口和仍需在目标客户端验收的步骤。`;
}

async function copyScenarioLink(button, id) {
  const label = button.querySelector('span');
  button.disabled = true;
  try {
    await hbSDK.share.copyLink({ extra: { view: 'scenario', id } });
    label.textContent = '链接已复制';
  } catch (error) {
    console.warn('复制示例链接失败', error);
    label.textContent = '复制失败';
  }
  setTimeout(() => {
    label.textContent = '分享链接';
    button.disabled = false;
  }, 2000);
}

function renderScenario(id, nav) {
  const scenario = scenarios.find((entry) => entry.id === id);
  if (!scenario) return renderHome(nav);
  const group = groups.find((entry) => entry.id === scenario.group);
  const prompt = promptFor(scenario);
  const abilities = scenario.apiIds.map((apiId) => {
    const item = catalog.find((entry) => entry.id === apiId);
    const source = sourceFor(apiId);
    return `<details class="workflow-ability"><summary><span>${escapeHtml(item.title)}</span>${versionTags(item.compatibility)}</summary><div class="workflow-ability-inner"><p class="reference-api-id">${escapeHtml(apiId)}</p><p>${escapeHtml(summaryFor(item))}</p>${source ? `<button class="text-button" type="button" data-copy-source="${apiId}">复制源码</button><pre class="code-block code-preview"><code>${highlight(previewSourceFor(source))}</code></pre>` : ''}<a class="text-link" href="${item.docs}" target="_blank" rel="noopener noreferrer">阅读官方文档 ↗</a></div></details>`;
  }).join('');
  const page = shell(`<div class="page-nav"><button class="back-button" type="button" data-back aria-label="返回上一页">‹</button><span>${group.name}</span></div><div class="detail-head scenario-head"><div><div class="detail-overline">${group.name} · 场景示例</div><div class="scenario-title">
    <h1>${escapeHtml(scenario.title)}</h1>
    <button type="button" class="scenario-share" data-share-scenario title="复制当前示例链接">
      <i class="hb-icon hb-icon-common_share2_line" aria-hidden="true"></i><span aria-live="polite">分享链接</span>
    </button>
  </div>${versionTags(scenarioCompatibility(scenario))}${scenario.pcOnly ? '<span class="version-tag version-tag-client">PC 专属</span>' : ''}<p>${escapeHtml(scenario.description)}</p></div></div><section class="agent-prompt"><div class="agent-prompt-head"><strong>交给 Agent 做同款</strong><button class="text-button" type="button" data-copy-prompt>复制任务</button></div><details><summary>查看任务内容与验收点 <i class="hb-icon hb-icon-common_arrow_down_line" aria-hidden="true"></i></summary><pre>${escapeHtml(prompt)}</pre></details></section>${workflowMarkup(id)}<details class="workflow-capabilities"><summary>实现中用到的能力 <span>${scenario.apiIds.length} 项</span><i class="hb-icon hb-icon-common_arrow_down_line" aria-hidden="true"></i></summary><div>${abilities}</div></details>`, group.id, nav, '/scenario');
  page.querySelector('.agent-prompt').before(page.querySelector('.workflow'));
  const disposeWorkflow = mountWorkflow(page, id);
  const shareButton = page.querySelector('[data-share-scenario]');
  shareButton.addEventListener('click', () => copyScenarioLink(shareButton, id));
  page.querySelector('[data-copy-prompt]').addEventListener('click', async (event) => {
    await copyToClipboard(event.currentTarget, prompt);
  });
  page.addEventListener('click', async (event) => {
    const button = event.target.closest('[data-copy-source]');
    if (!button) return;
    await copyToClipboard(button, sourceFor(button.dataset.copySource));
  });
  return { element: page, dispose: disposeWorkflow };
}

let homeNavigator;
async function registerApplicationRoutes() {
  let platform = 'unknown';
  try { platform = (await hbSDK.environment.getInfo()).operatingSystem.name; }
  catch { /* The router will report an unsupported Host if handshake failed. */ }
  const isDesktop = ['windows', 'macos'].includes(platform);
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const transition = isDesktop || reduceMotion ? 'none' : 'slide';
  const route = (createPage) => ({ createPage, transition });
  return hbSDK.navigation.registerPages({
    initialRoute: '/home',
    routes: {
      '/home': route((_params, nav) => { homeNavigator = nav; return renderHome(nav); }),
      '/category': route((params, nav) => renderCategory(params?.id, nav)),
      '/scenario': route((params, nav) => renderScenario(params?.id, nav)),
    },
  }, { outlet: root });
}
registerApplicationRoutes().then(() => {
  const extra = hbSDK.share.getExtra();
  const sharedId = extra?.view === 'invite' ? 'sharing' : extra?.view === 'scenario' ? extra.id : undefined;
  if (scenarios.some(({ id }) => id === sharedId)) {
    void homeNavigator.push('/scenario', { id: sharedId }).catch((error) => console.warn('打开分享示例失败', error));
  }
  try {
    let lastCardLaunchId;
    hbSDK.workspaceCards.onLaunchContextChange((context) => {
      if (context?.cardId !== 'wukong-note' || context.launchId === lastCardLaunchId) return;
      lastCardLaunchId = context.launchId;
      void homeNavigator?.push('/scenario', { id: 'workspace-card' });
    });
  } catch { /* Other platforms have no card launch context. */ }
}).catch((error) => {
  console.error('页面路由初始化失败', error);
  root.innerHTML = '<main class="navigation-error">页面无法打开，请更新小黑盒客户端后重试。</main>';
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
  hbSDK.viewport.setNavigationBarStyle({ foregroundStyle: scheme.matches ? 'light' : 'dark' }).catch(() => {});
}
scheme.addEventListener?.('change', syncNavigationBar);
window.addEventListener('resize', syncHostTopHeight);
syncHostTopHeight();
syncNavigationBar();
