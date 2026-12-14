import { ref, reactive } from 'vue';
export function failure(error: unknown) {
  const e = error as { code?: string; message?: string } | null;
  return { code: e?.code || '', message: e?.message || '请稍后再试。' };
}
const explanations: Record<string, string> = {
  UNAUTHORIZED: '先登录小黑盒账号，再回来试一次。',
  HEYBOX_APP_LOGIN_REQUIRED: '登录状态已变化，请重新登录后再试。',
  PERMISSION_NOT_IN_SNAPSHOT: '当前小程序还没有声明这项能力。',
  PERMISSION_DENIED: '这项能力尚未授权或未开放。',
  METHOD_FORBIDDEN: '当前客户端暂未开放这项能力。',
  METHOD_NOT_FOUND: '当前客户端版本暂不支持这项能力。',
  USER_GESTURE_REQUIRED: '请直接点击操作按钮后再试。',
};
export function useTask() {
  const busy = ref(false);
  const result = reactive({ title: '', detail: '', error: false });
  function show(title: string, detail = '', error = false) {
    Object.assign(result, { title, detail, error });
  }
  async function run(action: () => Promise<void>) {
    if (busy.value) return;
    busy.value = true;
    try {
      await action();
    } catch (error) {
      const { code, message } = failure(error);
      if (code === 'FOLLOW_CANCELLED') show('已取消关注操作', '关注状态没有改变。');
      else if (code === 'FILE_PICKER_CANCELLED') show('已取消文件选择', '笔记内容没有改变。');
      else show('暂时没能完成', explanations[code] || message, true);
    } finally {
      busy.value = false;
    }
  }
  return { busy, result, show, run };
}
