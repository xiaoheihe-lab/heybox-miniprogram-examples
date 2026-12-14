import { failure } from './task';
export function pcError(reason: unknown) {
  const error = failure(reason);
  const messages: Record<string, string> = {
    METHOD_FORBIDDEN: '当前客户端没有开放这项 PC 能力。',
    COMPANION_UNSUPPORTED: '请在支持辅助程序的新 PC 客户端打开。',
    COMPANION_NOT_DECLARED: '当前预览或运行版本没有提供这份辅助程序，请在支持的 PC 客户端核对。',
    COMPANION_TARGET_UNSUPPORTED: '当前电脑没有匹配的辅助程序产物。',
    COMPANION_NOT_PREPARED: '请先准备程序，再单独点击启动。',
    COMPANION_PREVIEW_UNSUPPORTED: '当前 PC 客户端暂不支持预览版辅助程序。',
    COMPANION_USER_CANCELLED: '没有更改程序状态。',
    PERMISSION_NOT_IN_SNAPSHOT: '当前运行版本未声明这项权限。',
    PERMISSION_DENIED: '这项能力还没有获得平台批准。',
    CAPABILITY_UNAVAILABLE: '当前 PC 客户端暂不支持工作区卡片。',
    USER_GESTURE_REQUIRED: '请直接点击操作按钮后再试。',
  };
  return messages[error?.code] || error?.message || '请稍后再试。';
}
