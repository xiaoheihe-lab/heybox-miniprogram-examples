import { warnFailure } from './sdk-errors';
import { inject, type InjectionKey } from 'vue';
export type Path = '/home' | '/category' | '/scenario';
export interface PageNavigation {
  push(path: Path, params?: { id: string }): Promise<unknown>;
  pop(): Promise<boolean>;
}

export const navigation: InjectionKey<PageNavigation> = Symbol('navigation');
export function useNavigation() {
  const nav = inject(navigation);
  if (!nav) throw new Error('页面未注册');
  return {
    open: (path: Path, id?: string) =>
      nav.push(path, id ? { id } : undefined).catch((error) => warnFailure('页面打开失败', error)),
    back: () => nav.pop().catch((error) => warnFailure('页面返回失败', error)),
  };
}
