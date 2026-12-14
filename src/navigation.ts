import type { MiniProgramPageNavigator } from '@heybox/hb-sdk';
import { inject, type InjectionKey } from 'vue';
export const navigation: InjectionKey<MiniProgramPageNavigator> = Symbol('navigation');
export function useNavigation() {
  const nav = inject(navigation);
  if (!nav) throw new Error('页面未注册');
  return {
    open: (path: '/category' | '/scenario' | '/home', id?: string) =>
      nav.push(path, id ? { id } : undefined).catch((error) => console.error('页面打开失败', error)),
    back: () => nav.pop().catch((error) => console.error('页面返回失败', error)),
  };
}
