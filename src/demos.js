import hbSDK from '@heybox/hb-sdk';

// Each example's displayed source is extracted from this same file.
export const demos = {
  // @demo environment.getInfo
  'environment.getInfo': { run: async () => hbSDK.environment.getInfo() },
  // @end
  // @demo environment.getInfoSync
  'environment.getInfoSync': { run: async () => hbSDK.environment.getInfoSync() },
  // @end
  // @demo viewport.getWindowInfo
  'viewport.getWindowInfo': { run: async () => hbSDK.viewport.getWindowInfo() },
  // @end
  // @demo viewport.setNavigationBarStyle
  'viewport.setNavigationBarStyle': {
    fields: [{ name: 'foregroundStyle', label: '前景色', options: ['dark', 'light'], value: 'dark' }],
    run: async ({ foregroundStyle }) => hbSDK.viewport.setNavigationBarStyle({ foregroundStyle }),
  },
  // @end
  // @demo ui.showToast
  'ui.showToast': {
    fields: [{ name: 'message', label: '提示内容', value: '来自小程序工坊 API 实例' }, { name: 'status', label: '状态', options: ['普通', 'success', 'error'], value: 'success' }],
    run: async ({ message, status }) => hbSDK.ui.showToast(status === '普通' ? { message } : { message, status }),
  },
  // @end
  // @demo ui.showLoading
  'ui.showLoading': {
    note: '任务超过 200 毫秒才显示，完成或失败时都关闭。',
    run: async ({ task } = {}) => {
      let opening;
      const timer = setTimeout(() => { opening = hbSDK.ui.showLoading({ dismissible: false }); }, 200);
      try { return await task?.(); }
      finally {
        clearTimeout(timer);
        if (opening) {
          await opening.catch(() => {});
          await hbSDK.ui.hideLoading().catch(() => {});
        }
      }
    },
  },
  // @end
  // @demo device.vibrate
  'device.vibrate': {
    fields: [{ name: 'intensity', label: '反馈强度', options: ['light', 'medium', 'heavy'], value: 'light' }],
    run: async ({ intensity }) => hbSDK.device.vibrate({ intensity }),
  },
  // @end
  // @demo device.setClipboard
  'device.setClipboard': {
    fields: [{ name: 'text', label: '复制内容', value: '来自小程序工坊 API 实例' }],
    run: async ({ text }) => hbSDK.device.setClipboard({ text }),
  },
  // @end
  // @demo storage.setStorage
  'storage.setStorage': {
    fields: [{ name: 'key', label: 'Key', value: 'example_theme' }, { name: 'data', label: 'JSON 数据', multiline: true, value: '{"mode":"dark"}' }],
    run: async ({ key, data }) => hbSDK.storage.setStorage({ key, data: JSON.parse(data) }),
  },
  // @end
  // @demo storage.getStorage
  'storage.getStorage': {
    fields: [{ name: 'key', label: 'Key', value: 'example_theme' }],
    run: async ({ key }) => hbSDK.storage.getStorage({ key }),
  },
  // @end
  // @demo share.getExtra
  'share.getExtra': {
    note: '仅读取本次启动链接携带的 extra；普通打开时可能没有数据。',
    run: async () => hbSDK.share.getExtra(),
  },
  // @end
  // @demo share.copyLink
  'share.copyLink': {
    note: '执行后会把小程序链接写入系统剪贴板。',
    run: async () => hbSDK.share.copyLink({ extra: { view: 'invite' } }),
  },
  // @end
  // @demo share.showShareMenu
  'share.showShareMenu': {
    fields: [{ name: 'title', label: '分享标题', value: '小程序工坊 API 实例' }, { name: 'desc', label: '分享描述', value: '亲手体验小程序能力的使用方法' }],
    run: async ({ title, desc }) => hbSDK.share.showShareMenu({ title, desc, extra: { view: 'invite' } }),
  },
  // @end
  // @demo user.getFollowStatus
  'user.getFollowStatus': { run: async () => hbSDK.user.getFollowStatus() },
  // @end
  // @demo user.requestFollowAuthor
  'user.requestFollowAuthor': { run: async () => hbSDK.user.requestFollowAuthor() },
  // @end
  // @demo user.getGameList
  'user.getGameList': {
    note: '读取前需当前用户对所选游戏平台完成授权。',
    run: async ({ offset = 0 } = {}) => hbSDK.user.getGameList({ offset }),
  },
  // @end
  // @demo cloud.storage.getKeys
  'cloud.storage.getKeys': {
    note: '需要已登录账号；返回当前用户在本小程序下的云端 Key。',
    run: async () => hbSDK.cloud.storage.getKeys(),
  },
  // @end
  // @demo cloud.storage.getStorage
  'cloud.storage.getStorage': {
    fields: [{ name: 'key', label: '云端 Key', value: 'example_note' }],
    run: async ({ key }) => hbSDK.cloud.storage.getStorage(key),
  },
  // @end
  // @demo cloud.storage.setStorage
  'cloud.storage.setStorage': {
    fields: [{ name: 'key', label: '云端 Key', value: 'example_note' }, { name: 'value', label: '文本内容', value: 'Hello, Heybox' }],
    note: '写入当前登录用户在本小程序下的云端存储。',
    run: async ({ key, value }) => hbSDK.cloud.storage.setStorage(key, value),
  },
  // @end
  // @demo getHandshakeState
  'getHandshakeState': { run: async () => hbSDK.getHandshakeState() },
  // @end
  // @demo onHandshakeStateChange
  'onHandshakeStateChange': { run: (handler) => hbSDK.onHandshakeStateChange(handler) },
  // @end
};
