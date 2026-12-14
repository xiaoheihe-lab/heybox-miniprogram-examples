// 只按稳定错误码分支。宿主 message 和 data 可能包含调试信息，不直接展示或记录。
export function errorCode(error: unknown): string {
  return error && typeof error === 'object' && 'code' in error && typeof error.code === 'string'
    ? error.code : '';
}

export function unsupported(code: string) {
  return ['METHOD_FORBIDDEN', 'METHOD_NOT_FOUND', 'REQUEST_UNSUPPORTED', 'CAPABILITY_UNAVAILABLE'].includes(code);
}

export function warnFailure(operation: string, error: unknown) {
  console.warn(operation, errorCode(error) || (error instanceof Error ? error.name : 'UnknownError'));
}

const explanations: Record<string, string> = {
  UNAUTHORIZED: '先登录小黑盒账号，再回来试一次。',
  HEYBOX_APP_LOGIN_REQUIRED: '登录状态已变化，请重新登录后再试。',
  PERMISSION_NOT_IN_SNAPSHOT: '当前会话没有这项权限，请重新打开小程序后再试。',
  PERMISSION_NOT_DECLARED: '当前小程序版本未声明这项权限。',
  PERMISSION_DENIED: '这项能力尚未授权或未开放。',
  USER_GESTURE_REQUIRED: '请直接点击操作按钮后再试。',
  RATE_LIMITED: '操作太频繁，请稍后再试。',
  RATE_LIMITED_BY_RUNTIME: '操作太频繁，请稍后再试。',
};

export function failure(error: unknown) {
  const code = errorCode(error);
  if (unsupported(code)) return { code, message: '当前客户端暂不支持这项操作。' };
  if (Object.hasOwn(explanations, code)) return { code, message: explanations[code] };
  if (!code && error instanceof UserNotice) return { code, message: error.message };
  warnFailure('操作未完成', error);
  return { code, message: '请稍后再试。' };
}

// 只允许业务代码主动编写的提示直接显示给用户。
export class UserNotice extends Error {}
