import catalog from './api-catalog.json';
import { demos } from './demos';
import { scenarios } from './scenarios';

export const groups = [
  {
    id: 'experience',
    name: '界面与设备',
    icon: 'common_screen_line',
    modules: ['environment', 'viewport', 'ui', 'device', 'navigation'],
  },
  { id: 'identity', name: '用户与授权', icon: 'common_person_line', modules: ['auth', 'user'] },
  { id: 'content', name: '分享与社区', icon: 'common_share2_line', modules: ['share', 'post'] },
  {
    id: 'data',
    name: '数据与文件',
    icon: 'common_save_line',
    modules: ['storage', 'cloud.storage', 'files', 'media', 'network', 'gameSaves'],
  },
  {
    id: 'advanced',
    name: 'PC 与进阶',
    icon: 'common_cloud_line',
    modules: ['cloud.leaderboard', 'cloud.rooms', 'companion', 'workspaceCards', 'commerce'],
  },
  {
    id: 'lifecycle',
    name: '生命周期',
    icon: 'common_refresh_line',
    modules: ['getHandshakeState', 'onHandshakeStateChange', 'on', 'off', 'reportError'],
  },
];

export type Api = (typeof catalog)[number];
export type Group = (typeof groups)[number];
export type Scenario = (typeof scenarios)[number] & { sdkMin?: string; pcOnly?: boolean };
export type Compatibility = { sdk: string; clients: Record<string, string> };
const byId = new Map(catalog.map((item) => [item.id, item]));
export function api(id: string) {
  const item = byId.get(id);
  if (!item) throw new Error('API 目录缺少 ' + id);
  return item;
}
function moduleName(id: string) {
  if (id.startsWith('cloud.storage.')) return 'cloud.storage';
  if (id.startsWith('cloud.leaderboard.')) return 'cloud.leaderboard';
  if (id.startsWith('cloud.rooms.')) return 'cloud.rooms';
  return id.split('.')[0];
}
const groupFor = (item: Api) =>
  groups.find((group) => group.modules.includes(moduleName(item.id))) || groups[5];
export const demoCountFor = (group: Group) =>
  scenarios.filter((scenario) => scenario.group === group.id).length;
export const demoCount = catalog.filter((item) => item.id in demos).length;
export const summaryFor = (item: Api) => item.summary.replace(/`/g, '');
const versionParts = (version: string) => version.split('.').map(Number);
function compareVersion(left: string, right: string) {
  const a = versionParts(left);
  const b = versionParts(right);
  for (let index = 0; index < Math.max(a.length, b.length); index += 1) {
    if ((a[index] || 0) !== (b[index] || 0)) return (a[index] || 0) - (b[index] || 0);
  }
  return 0;
}
export function combinedCompatibility(apiIds: readonly string[]) {
  const result: Compatibility = { sdk: '', clients: {} };
  for (const id of apiIds) {
    const item = byId.get(id)?.compatibility;
    if (!item) continue;
    if (!result.sdk || compareVersion(item.sdk, result.sdk) > 0) result.sdk = item.sdk;
    for (const [platform, version] of Object.entries(item.clients)) {
      if (!result.clients[platform] || compareVersion(version, result.clients[platform]) > 0)
        result.clients[platform] = version;
    }
  }
  return result;
}
export function scenarioCompatibility(scenario: Scenario) {
  const result = combinedCompatibility(scenario.apiIds);
  if (scenario.sdkMin && compareVersion(scenario.sdkMin, result.sdk) > 0) result.sdk = scenario.sdkMin;
  return result;
}
export function referencePrompt(item: Api) {
  return `请在当前小黑盒工坊小程序中实现「${item.title}」相关的用户功能：${summaryFor(item)}。请先阅读 https://docs.xiaoheihe.cn/hb_sdk/llms.txt 和相关文档，检查项目安装的 SDK 版本、权限声明、平台支持和必要的服务端配置；如果当前条件不具备，先列出需要补齐的条件，不要做会失败的假演示。可参考 ${item.id}。完成后用 hb-sdk dev 预览，并说明仍需在哪个真实客户端验收。`;
}

export function groupDescription(group: Group) {
  const count = demoCountFor(group);
  return count ? count + ' 个可体验场景' : '接入资料与适用条件';
}
export function filterCatalog(query: string, group?: Group) {
  const q = query.trim().toLowerCase();
  const match = (item: Api) => [item.title, item.id, item.summary].join(' ').toLowerCase().includes(q);
  const examples: Scenario[] = scenarios.filter(
    (s) =>
      (!group || s.group === group.id) &&
      (!q ||
        [s.title, s.description].join(' ').toLowerCase().includes(q) ||
        s.apiIds.some((id) => match(api(id)))),
  );
  const references = catalog.filter(
    (item) => (!group || groupFor(item).id === group.id) && !(item.id in demos) && (!q || match(item)),
  );
  return { examples, references, count: examples.length + references.length };
}
