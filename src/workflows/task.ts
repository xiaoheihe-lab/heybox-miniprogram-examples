import { ref, reactive } from 'vue';
import { errorCode, failure } from '../sdk-errors';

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
      const code = errorCode(error);
      if (code === 'FOLLOW_CANCELLED') show('已取消关注操作', '关注状态没有改变。');
      else if (code === 'FILE_PICKER_CANCELLED') show('已取消文件选择', '笔记内容没有改变。');
      else if (code === 'AUTHORIZATION_CANCELLED') show('已取消授权');
      else show('暂时没能完成', failure(error).message, true);
    } finally {
      busy.value = false;
    }
  }
  return { busy, result, show, run };
}
