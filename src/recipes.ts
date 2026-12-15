// Integration recipes group related APIs around a user task. They are not fake runnable demos.
export const recipes = [
  {
    id: 'navigation',
    group: 'experience',
    title: '把页面接进宿主导航',
    description: '打开相关小黑盒页面，并处理返回、重新加载与关闭。',
    condition: '离开小程序前先保存用户操作；只使用明确的目标页。',
    apiIds: [
      'navigation.registerPages',
      'navigation.openAppPage',
      'navigation.reload',
      'navigation.close',
      'device.executeProtocol',
    ],
  },
  {
    id: 'login',
    group: 'identity',
    title: '接入自己的账号会话',
    description: '识别账号变化，用一次性授权码建立开发者服务端会话。',
    condition: '需要服务端和相应权限；不要把授权码留在前端。',
    apiIds: ['auth.getAccountState', 'auth.login', 'user.getInfo', 'user.revokeAuthorization'],
  },
  {
    id: 'game-profile',
    group: 'identity',
    title: '展示玩家的游戏资料',
    description: '让玩家逐项许可后查看指定游戏的概览与已开放资料。',
    condition: '需声明具体资源，逐项由用户许可，并在真实客户端验收。',
    apiIds: [
      'user.dataPermission.get',
      'user.dataPermission.openSettings',
      'user.dataPermission.request',
      'user.dataPermission.revokeSession',
      'user.games.get',
      'user.games.getOverview',
      'user.games.getBySteamAppId',
      'user.getPcHardwareInfo',
    ],
  },
  {
    id: 'author',
    group: 'identity',
    title: '让用户赞赏作者',
    description: '在作者卡片中加入由宿主提供的赞赏入口。',
    condition: '需配置赞赏码并在支持的移动端验证。',
    apiIds: ['user.showAppreciation'],
  },
  {
    id: 'network-file',
    group: 'data',
    title: '从自己的服务获取内容',
    description: '获取列表、下载报告或上传附件，展示真实的完成状态。',
    condition: '需要可用的开发者服务地址和网络权限。',
    apiIds: ['network.request', 'network.download', 'network.upload'],
  },
  {
    id: 'leaderboard',
    group: 'advanced',
    title: '做一个每周挑战榜',
    description: '展示榜单与我的成绩，在挑战结束后提交并更新名次。',
    condition: '需要创建榜单、配置权限与真实成绩规则。',
    apiIds: [
      'cloud.leaderboard.getInfo',
      'cloud.leaderboard.getList',
      'cloud.leaderboard.getCurrentUserEntry',
      'cloud.leaderboard.submit',
      'cloud.leaderboard.deleteCurrentUserEntry',
    ],
  },
  {
    id: 'room',
    group: 'advanced',
    title: '和朋友开一间协作房',
    description: '创建房间、找公开房间，并通过房间码加入。',
    condition: '实验能力；真实联机需在已提审版本的审核预览或正式入口验证。',
    apiIds: ['cloud.rooms.create', 'cloud.rooms.list', 'cloud.rooms.join'],
  },
  {
    id: 'checkout',
    group: 'advanced',
    title: '接入商家支付',
    description: '先整理商品、订单和结果回调，再接入收银台。',
    condition: '仅限获批的合作小程序，需声明 external_checkout 并获批支付域名。',
    apiIds: ['commerce.openCheckout'],
  },
];

export function recipePrompt(recipe: (typeof recipes)[number]) {
  return `请在当前小黑盒工坊小程序中实现「${recipe.title}」：${recipe.description}。先阅读 https://docs.xiaoheihe.cn/hb_sdk/llms.txt，核对项目安装的 SDK 版本、权限、配置和目标客户端。${recipe.condition} 可参考 ${recipe.apiIds.join('、')}，由你选择合适的调用顺序。请用 hb-sdk dev 预览，并列出真实客户端验收步骤。`;
}
