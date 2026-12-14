import catalog from './api-catalog.json';
import referenceExamples from './reference-examples.json';
import { demos } from './demos.js';
import { scenarios } from './scenarios.js';
import { highlightCode as highlight } from './code-highlight.js';
import { recipes } from './recipes.js';
import { escapeHtml } from './html.js';

export const groups = [
  { id: 'experience', name: '界面与设备', icon: 'common_screen_line', modules: ['environment', 'viewport', 'ui', 'device', 'navigation'] },
  { id: 'identity', name: '用户与授权', icon: 'common_person_line', modules: ['auth', 'user'] },
  { id: 'content', name: '分享与社区', icon: 'common_share2_line', modules: ['share', 'post'] },
  { id: 'data', name: '数据与文件', icon: 'common_save_line', modules: ['storage', 'cloud.storage', 'files', 'media', 'network', 'gameSaves'] },
  { id: 'advanced', name: 'PC 与进阶', icon: 'common_cloud_line', modules: ['cloud.leaderboard', 'cloud.rooms', 'companion', 'workspaceCards', 'commerce'] },
  { id: 'lifecycle', name: '生命周期', icon: 'common_refresh_line', modules: ['getHandshakeState', 'onHandshakeStateChange', 'on', 'off', 'reportError'] },
];

function moduleName(id) {
  if (id.startsWith('cloud.storage.')) return 'cloud.storage';
  if (id.startsWith('cloud.leaderboard.')) return 'cloud.leaderboard';
  if (id.startsWith('cloud.rooms.')) return 'cloud.rooms';
  return id.split('.')[0];
}
const groupFor = (item) => groups.find((group) => group.modules.includes(moduleName(item.id))) || groups[5];
export const demoCountFor = (group) => scenarios.filter((scenario) => scenario.group === group.id).length;
export const demoCount = catalog.filter((item) => demos[item.id]).length;
export const summaryFor = (item) => item.summary.replace(/`/g, '');
const compatibilityByApi = Object.fromEntries(catalog.map((item) => [item.id, item.compatibility]));
const versionParts = (version) => version.split('.').map(Number);
function compareVersion(left, right) {
  const a = versionParts(left);
  const b = versionParts(right);
  for (let index = 0; index < Math.max(a.length, b.length); index += 1) {
    if ((a[index] || 0) !== (b[index] || 0)) return (a[index] || 0) - (b[index] || 0);
  }
  return 0;
}
function combinedCompatibility(apiIds) {
  const result = { sdk: '', clients: {} };
  for (const id of apiIds) {
    const item = compatibilityByApi[id];
    if (!item) continue;
    if (!result.sdk || compareVersion(item.sdk, result.sdk) > 0) result.sdk = item.sdk;
    for (const [platform, version] of Object.entries(item.clients)) {
      if (!result.clients[platform] || compareVersion(version, result.clients[platform]) > 0) result.clients[platform] = version;
    }
  }
  return result;
}
export function scenarioCompatibility(scenario) {
  const result = combinedCompatibility(scenario.apiIds);
  if (scenario.sdkMin && compareVersion(scenario.sdkMin, result.sdk) > 0) result.sdk = scenario.sdkMin;
  return result;
}
export function versionTags(compatibility) {
  if (!compatibility?.sdk) return '';
  const tags = [`<span class="version-tag">SDK ≥${escapeHtml(compatibility.sdk)}</span>`];
  const byVersion = new Map();
  for (const [platform, version] of Object.entries(compatibility.clients)) {
    if (!byVersion.has(version)) byVersion.set(version, []);
    byVersion.get(version).push(platform);
  }
  const platformNames = { android: 'Android', ios: 'iOS', ohos: '鸿蒙', windows: 'Windows', macos: 'macOS' };
  for (const [version, platforms] of byVersion) {
    const label = platforms.length === 3 && ['android', 'ios', 'ohos'].every((platform) => platforms.includes(platform))
      ? '移动端' : platforms.map((platform) => platformNames[platform] || platform).join('/');
    tags.push(`<span class="version-tag version-tag-client">${escapeHtml(label)} ≥${escapeHtml(version)}</span>`);
  }
  return `<span class="version-tags" aria-label="版本要求">${tags.join('')}</span>`;
}

export function referenceRow(item) {
  if (item.stability === '已弃用') {
    return `<div class="api-reference api-reference-legacy"><div class="api-row"><span class="api-row-copy"><span class="row-title"><strong>${escapeHtml(item.title)}</strong><span class="version-tags"><span class="version-tag">已停用</span></span></span><small>${escapeHtml(item.id)}</small></span></div><div class="reference-detail"><p>这是旧版接口，当前 SDK 项目请使用对应的新能力。</p><a class="text-link" href="${item.docs}" target="_blank" rel="noopener noreferrer">查看历史文档 ↗</a></div></div>`;
  }
  const code = referenceExamples[item.id];
  const signature = item.signature.match(/\([^)]*\)/)?.[0] || '(...)';
  const projectLimit = item.id === 'commerce.openCheckout' ? '当前 SDK 0.10.1 不包含此接口，合作权限暂不开放。' : item.id === 'reportError' ? '此接口从 SDK 0.10.2 加入，当前项目需升级后接入。' : '';
  return `<details class="api-reference"><summary class="api-row"><span class="api-row-copy"><span class="row-title"><strong>${escapeHtml(item.title)}</strong>${versionTags(item.compatibility)}</span><small>${escapeHtml(summaryFor(item))}</small></span><span class="row-end"><i class="hb-icon hb-icon-common_arrow_down_line" aria-hidden="true"></i></span></summary><div class="reference-detail">${projectLimit ? `<p>${projectLimit}</p>` : ''}<button class="reference-agent-button" type="button" data-copy-reference="${escapeHtml(item.id)}">复制给 Agent</button><details class="reference-code"><summary>查看 API 与代码</summary><div class="reference-api-id">${escapeHtml(item.id)}</div><pre class="code-block"><code>${code ? highlight(code) : `hbSDK.${escapeHtml(item.id)}${escapeHtml(signature)}`}</code></pre></details><a class="text-link" href="${item.docs}" target="_blank" rel="noopener noreferrer">阅读官方文档 ↗</a></div></details>`;
}

function recipeRow(recipe) {
  return `<details class="recipe-row"><summary><span class="recipe-copy"><span class="row-title"><strong>${escapeHtml(recipe.title)}</strong>${versionTags(combinedCompatibility(recipe.apiIds))}</span><small>${escapeHtml(recipe.description)}</small></span><i class="hb-icon hb-icon-common_arrow_down_line" aria-hidden="true"></i></summary><div class="recipe-body"><p>${escapeHtml(recipe.condition)}</p><button class="reference-agent-button" type="button" data-copy-recipe="${recipe.id}">复制任务给 Agent</button><details class="recipe-apis"><summary>相关能力 · ${recipe.apiIds.length} 项</summary><div class="list-card">${recipe.apiIds.map((id) => referenceRow(catalog.find((item) => item.id === id))).join('')}</div></details></div></details>`;
}

export function referencePrompt(item) {
  return `请在当前小黑盒工坊小程序中实现「${item.title}」相关的用户功能：${summaryFor(item)}。请先阅读 https://docs.xiaoheihe.cn/hb_sdk/llms.txt 和相关文档，检查项目安装的 SDK 版本、权限声明、平台支持和必要的服务端配置；如果当前条件不具备，先列出需要补齐的条件，不要做会失败的假演示。可参考 ${item.id}。完成后用 hb-sdk dev 预览，并说明仍需在哪个真实客户端验收。`;
}

export function scenarioRow(scenario) {
  return `<button class="example-row" type="button" data-route="/scenario" data-id="${scenario.id}"><span class="example-row-copy"><span class="row-title"><strong>${escapeHtml(scenario.title)}</strong>${versionTags(scenarioCompatibility(scenario))}${scenario.pcOnly ? '<span class="version-tag version-tag-client">PC 专属</span>' : ''}</span><small>${escapeHtml(scenario.description)}</small></span><i class="hb-icon hb-icon-common_arrow_right_line" aria-hidden="true"></i></button>`;
}

export const matchesApi = (item, query) => `${item.title} ${item.id} ${item.summary}`.toLowerCase().includes(query);
export const matchesScenario = (scenario, query) => `${scenario.title} ${scenario.description}`.toLowerCase().includes(query) || scenario.apiIds.some((id) => matchesApi(catalog.find((item) => item.id === id), query));

function referenceSection(title, items) {
  if (!items.length) return '';
  return `<details class="reference-list"><summary>${title} <span>${items.length} 项</span></summary><div class="list-card">${items.map(referenceRow).join('')}</div></details>`;
}

function searchMarkup(examples, references) {
  if (!examples.length && !references.length) return '<div class="empty">没有找到匹配的示例或 API</div>';
  const current = references.filter((item) => item.stability !== '已弃用');
  const legacy = references.filter((item) => item.stability === '已弃用');
  const exampleRows = examples.length ? `<div class="example-section-label">可体验场景 <span>${examples.length} 个</span></div>${examples.map(scenarioRow).join('')}` : '';
  return exampleRows + referenceSection('相关 API 参考', current) + referenceSection('历史接口（已停用）', legacy);
}

export function searchCatalog(query) {
  const examples = scenarios.filter((scenario) => matchesScenario(scenario, query));
  const references = catalog.filter((item) => !demos[item.id] && matchesApi(item, query));
  return { count: examples.length + references.length, markup: searchMarkup(examples, references) };
}

export function categoryItems(group, query = '') {
  const examples = scenarios.filter((scenario) => scenario.group === group.id && (!query || matchesScenario(scenario, query)));
  const references = catalog.filter((item) => groupFor(item).id === group.id && !demos[item.id] && (!query || matchesApi(item, query)));
  const current = references.filter((item) => item.stability !== '已弃用');
  const legacy = references.filter((item) => item.stability === '已弃用');
  if (!examples.length && !references.length) return '<div class="empty">没有找到匹配的示例或 API</div>';
  if (query) return searchMarkup(examples, references);
  const groupRecipes = recipes.filter((recipe) => recipe.group === group.id);
  const assigned = new Set(groupRecipes.flatMap((recipe) => recipe.apiIds));
  const unassigned = current.filter((item) => !assigned.has(item.id));
  return `${examples.length ? `<div class="example-section-label">亲手体验 <span>${examples.length} 个</span></div>${examples.map(scenarioRow).join('')}` : '<div class="example-pending">这一类能力目前还需要接入条件，暂无可直接体验的场景。</div>'}${groupRecipes.length ? `<details class="reference-list"><summary>开发参考 <span>${groupRecipes.length} 组接入方案</span></summary><div class="list-card">${groupRecipes.map(recipeRow).join('')}</div></details>` : ''}${unassigned.length ? `<details class="reference-list"><summary>API 索引 <span>${unassigned.length} 项</span></summary><div class="list-card">${unassigned.map(referenceRow).join('')}</div></details>` : ''}${legacy.length ? `<details class="reference-list"><summary>历史接口（已停用） <span>${legacy.length} 项</span></summary><div class="list-card">${legacy.map(referenceRow).join('')}</div></details>` : ''}`;
}
