import { escapeHtml } from './html.js';
import { AuthorFollowStatus } from '@heybox/hb-sdk';


const labels = {
  appVersion: '宿主版本', code: '错误代码', data: '内容', gameList: '游戏列表',
  hasMore: '还有更多', height: '高度', id: '标识', isBound: '已绑定',
  isLogin: '已登录', key: 'Key', message: '消息', mode: '模式',
  name: '名称', nextOffset: '下一页位置', platform: '平台', rank: '排名',
  score: '分数', status: '状态', total: '总数', version: '版本', width: '宽度',
};
const platformNames = { android: 'Android', ios: 'iOS', ohos: '鸿蒙', windows: 'Windows', macos: 'macOS', unknown: '未知平台' };
const modeNames = { development: '开发模式', preview: '预览模式', production: '正式环境', unknown: '未知模式' };
const statusNames = { connecting: '连接中', ready: '已连接', failed: '连接失败' };

function text(value) {
  if (value === undefined || value === null) return '未提供';
  if (value === '') return '空字符串';
  if (typeof value === 'boolean') return value ? '是' : '否';
  return String(value);
}

function row(label, value) {
  return `<div class="result-row"><span>${escapeHtml(label)}</span><strong>${escapeHtml(text(value))}</strong></div>`;
}

function rows(entries) {
  return `<div class="result-list">${entries.map(([label, value]) => row(label, value)).join('')}</div>`;
}

function renderStructured(value, depth = 0) {
  if (value === null) return '<p class="result-text">空值（null）</p>';
  if (value === undefined || typeof value !== 'object') {
    return `<p class="result-text">${escapeHtml(text(value))}</p>`;
  }
  if (depth >= 3) return '<p class="result-text">更多嵌套内容请查看实现代码</p>';
  if (Array.isArray(value)) {
    if (!value.length) return '<p class="result-text">暂无数据</p>';
    const visible = value.slice(0, 8);
    return `<div class="result-items">${visible.map((item, index) => `<div class="result-item"><span>${String(index + 1).padStart(2, '0')}</span>${typeof item === 'object' && item !== null ? renderStructured(item, depth + 1) : `<strong>${escapeHtml(text(item))}</strong>`}</div>`).join('')}</div>${value.length > visible.length ? `<p class="result-footnote">还有 ${value.length - visible.length} 项未展示</p>` : ''}`;
  }
  const entries = Object.entries(value).slice(0, 12);
  if (!entries.length) return '<p class="result-text">暂无内容</p>';
  return `<div class="result-list">${entries.map(([key, item]) => item && typeof item === 'object' ? `<div class="result-group"><span>${escapeHtml(labels[key] || key)}</span>${renderStructured(item, depth + 1)}</div>` : row(labels[key] || key, item)).join('')}</div>${Object.keys(value).length > entries.length ? `<p class="result-footnote">还有 ${Object.keys(value).length - entries.length} 个字段未展示</p>` : ''}`;
}

const done = (summary, html = '', status = '完成') => ({ summary, html, status });

export function presentResult(apiId, result, input = {}) {
  if (apiId === 'environment.getInfo' || apiId === 'environment.getInfoSync') {
    const platform = platformNames[result?.operatingSystem?.name] || text(result?.operatingSystem?.name);
    const mode = modeNames[result?.runtime?.mode] || text(result?.runtime?.mode);
    return done(`${platform} · ${mode}`, rows([
      ['运行平台', platform], ['运行模式', mode],
      ['宿主版本', result?.host?.appVersion], ['小程序版本', result?.miniProgram?.version],
      ['SDK 版本', result?.sdk?.version],
    ]) + (result?.miniProgram?.id ? `<details class="result-more"><summary>查看小程序标识<i class="hb-icon hb-icon-common_arrow_down_line" aria-hidden="true"></i></summary>${row('小程序 ID', result.miniProgram.id)}</details>` : ''), '已读取');
  }
  if (apiId === 'viewport.getWindowInfo') {
    const width = result?.windowWidth;
    const height = result?.windowHeight;
    return done(width != null && height != null ? `可用窗口 ${width} × ${height}` : '已获取窗口信息', rows([
      ['窗口尺寸', width != null && height != null ? `${width} × ${height} 逻辑像素` : undefined],
      ['屏幕尺寸', result?.screenWidth != null && result?.screenHeight != null ? `${result.screenWidth} × ${result.screenHeight} 逻辑像素` : undefined],
      ['像素比', result?.pixelRatio], ['顶部占用', result?.statusBarHeight != null ? `${result.statusBarHeight} 逻辑像素` : undefined],
      ['安全区域', result?.safeArea?.width != null && result?.safeArea?.height != null ? `${result.safeArea.width} × ${result.safeArea.height} 逻辑像素` : undefined],
    ]), '已读取');
  }
  if (apiId === 'storage.setStorage') return done('已保存到本地', rows([['Key', input.key]]));
  if (apiId === 'storage.getStorage') {
    const data = result?.data;
    return data === undefined ? done('没有找到这条本地数据', rows([['Key', input.key]]), '暂无数据') : done('已读回本地数据', rows([['Key', input.key]]) + `<div class="result-section-label">保存内容</div>${renderStructured(data)}`, '已读取');
  }
  if (apiId === 'cloud.storage.setStorage') return done('已保存到云端', rows([['Key', input.key]]));
  if (apiId === 'cloud.storage.getStorage') return result === undefined ? done('云端没有这个 Key', rows([['Key', input.key]]), '暂无数据') : done('已从云端读回', rows([['Key', input.key], ['内容', result]]), '已读取');
  if (apiId === 'cloud.storage.getKeys') return done(result?.length ? `找到 ${result.length} 个云端 Key` : '云端暂时没有数据', renderStructured(result), '已读取');
  if (apiId === 'share.getExtra') return result === undefined ? done('本次启动没有分享参数', '', '暂无数据') : done('已读取分享参数', renderStructured(result), '已读取');
  if (apiId === 'share.copyLink') return done('分享链接已复制', `<details class="result-more"><summary>查看链接<i class="hb-icon hb-icon-common_arrow_down_line" aria-hidden="true"></i></summary><p class="result-text">${escapeHtml(text(result))}</p></details>`);
  if (apiId === 'user.getFollowStatus') {
    const followLabel = result === AuthorFollowStatus.Self ? '当前账号是作者' : result === AuthorFollowStatus.Following ? '已关注作者' : result === AuthorFollowStatus.NotFollowing ? '未关注作者' : `关注状态：${text(result)}`;
    return done(followLabel, '', '已读取');
  }
  if (apiId === 'user.getGameList') {
    if (result?.isLogin === false) return done('当前账号未登录', '<p class="result-text">登录后才能查看已授权的游戏列表。</p>', '未登录');
    if (result?.isBound === false) return done('尚未绑定游戏平台', '<p class="result-text">绑定后可在这里查看游戏列表。</p>', '未绑定');
    const games = result?.data?.gameList;
    return done(Array.isArray(games) ? `当前页 ${games.length} 个游戏` : '已获取游戏列表', Array.isArray(games) ? renderStructured(games) : renderStructured(result), '已读取');
  }
  if (apiId === 'getHandshakeState') return done(statusNames[result?.status] || `连接状态：${text(result?.status)}`, result?.error ? rows([['错误代码', result.error.code], ['原因', result.error.message]]) : '', '已读取');
  const completed = {
    'viewport.setNavigationBarStyle': '导航栏样式已更新',
    'ui.showToast': '提示已显示', 'ui.showLoading': '加载提示已结束',
    'device.vibrate': '已请求设备震动', 'device.setClipboard': '文本已复制到剪贴板',
    'share.showShareMenu': '分享面板已打开',
  };
  if (completed[apiId]) return done(completed[apiId]);
  if (result === undefined) return done('操作已完成');
  if (Array.isArray(result)) return done(`返回 ${result.length} 项`, renderStructured(result));
  if (result && typeof result === 'object') return done('已获取结果', renderStructured(result));
  return done('已获取结果', renderStructured(result));
}

export function presentError(error) {
  return done('操作未完成', rows([
    ['原因', error?.message || String(error)],
    ...(error?.code ? [['错误代码', error.code]] : []),
  ]), '失败');
}
