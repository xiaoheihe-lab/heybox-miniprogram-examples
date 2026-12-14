import hbSDK from '@heybox/hb-sdk';

// 标记之间的 run 会原样展示给开发者，保持函数可独立复制。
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
    run: async ({ foregroundStyle }: { foregroundStyle: 'dark' | 'light' }) =>
      hbSDK.viewport.setNavigationBarStyle({ foregroundStyle }),
  },
  // @end
  // @demo ui.showToast
  'ui.showToast': {
    run: async ({ message, status }: { message: string; status: '普通' | 'success' | 'error' }) =>
      hbSDK.ui.showToast(status === '普通' ? { message } : { message, status }),
  },
  // @end
  // @demo ui.showLoading
  'ui.showLoading': {
    run: async ({ task }: { task?: () => Promise<unknown> } = {}) => {
      let opening: Promise<boolean> | undefined;
      const timer = setTimeout(() => {
        // 宿主可能立即拒绝，不能等保存完成后才处理异常。
        opening = hbSDK.ui.showLoading({ dismissible: false }).then(
          () => true,
          (error) => {
            console.warn('无法显示加载提示', error?.code);
            return false;
          },
        );
      }, 200);
      try {
        return await task?.();
      } finally {
        clearTimeout(timer);
        // Loading 全局共享，只清理本次成功展示的提示，保留原任务结果。
        if (await opening) {
          await hbSDK.ui.hideLoading().catch((error) => console.warn('无法关闭加载提示', error?.code));
        }
      }
    },
  },
  // @end
  // @demo device.vibrate
  'device.vibrate': {
    run: async ({ intensity }: { intensity: 'light' | 'medium' | 'heavy' }) =>
      hbSDK.device.vibrate({ intensity }),
  },
  // @end
  // @demo device.setClipboard
  'device.setClipboard': {
    run: async ({ text }: { text: string }) => hbSDK.device.setClipboard({ text }),
  },
  // @end
  // @demo storage.setStorage
  'storage.setStorage': {
    run: async ({ key, data }: { key: string; data: string }) =>
      hbSDK.storage.setStorage({ key, data: JSON.parse(data) }),
  },
  // @end
  // @demo storage.getStorage
  'storage.getStorage': {
    run: async ({ key }: { key: string }) => hbSDK.storage.getStorage({ key }),
  },
  // @end
  // @demo share.getExtra
  'share.getExtra': {
    run: async () => hbSDK.share.getExtra(),
  },
  // @end
  // @demo share.copyLink
  'share.copyLink': {
    run: async () => hbSDK.share.copyLink({ extra: { view: 'invite' } }),
  },
  // @end
  // @demo share.showShareMenu
  'share.showShareMenu': {
    run: async ({ title, desc }: { title: string; desc: string }) =>
      hbSDK.share.showShareMenu({ title, desc, extra: { view: 'invite' } }),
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
    run: async ({ offset = 0 } = {}) => hbSDK.user.getGameList({ offset }),
  },
  // @end
  // @demo cloud.storage.getKeys
  'cloud.storage.getKeys': {
    run: async () => hbSDK.cloud.storage.getKeys(),
  },
  // @end
  // @demo cloud.storage.getStorage
  'cloud.storage.getStorage': {
    run: async ({ key }: { key: string }) => hbSDK.cloud.storage.getStorage(key),
  },
  // @end
  // @demo cloud.storage.setStorage
  'cloud.storage.setStorage': {
    run: async ({ key, value }: { key: string; value: string }) => hbSDK.cloud.storage.setStorage(key, value),
  },
  // @end
  // @demo getHandshakeState
  getHandshakeState: { run: async () => hbSDK.getHandshakeState() },
  // @end
  // @demo onHandshakeStateChange
  onHandshakeStateChange: {
    run: (handler: Parameters<typeof hbSDK.onHandshakeStateChange>[0]) =>
      hbSDK.onHandshakeStateChange(handler),
  },
  // @end
};
