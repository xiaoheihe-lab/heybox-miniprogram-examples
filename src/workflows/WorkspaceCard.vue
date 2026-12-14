<script setup lang="ts">
import { onMounted, onUnmounted, ref } from 'vue';
import hbSDK from '@heybox/hb-sdk';
import Output from './Output.vue';
import { useTask } from './task';
import { pcError } from './pc-error';

const CARD_ID = 'wukong-note',
  GAME_ID = '2358720',
  NOTE_KEY = 'example_wukong_workspace_note';
const { result, show: setResult, busy } = useTask();
const note = ref(''),
  loading = ref(true),
  launch = ref('这次从小程序直接打开');
let stop = () => {};
function showLaunch(context: ReturnType<typeof hbSDK.workspaceCards.getLaunchContext>) {
  launch.value =
    context?.cardId === CARD_ID ? '这次从《黑神话：悟空》工作区卡片打开' : '这次从小程序直接打开';
}
onMounted(async () => {
  try {
    // 订阅会立即回放当前入口，无需额外读取快照。
    stop = hbSDK.workspaceCards.onLaunchContextChange(showLaunch);
  } catch {
    launch.value = '当前客户端无法读取工作区卡片入口';
  }
  try {
    const stored = await hbSDK.storage.getStorage({ key: NOTE_KEY });
    note.value = typeof stored.data === 'string' ? stored.data : '';
    setResult(
      note.value ? '已读回这台设备的备忘' : '还没有备忘',
      note.value || '写一条备忘，再放到游戏工作区。',
    );
  } catch (error) {
    setResult('备忘暂时无法读取', pcError(error), true);
  } finally {
    loading.value = false;
  }
});
onUnmounted(() => stop());
async function perform(task: 'save-note' | 'add-card' | 'check-card') {
  if (busy.value) return;
  busy.value = true;
  try {
    if (task === 'check-card') {
      const status = await hbSDK.workspaceCards.getStatus(CARD_ID);
      const labels = {
        added: '卡片已在当前工作区',
        not_added: '卡片还没有添加',
        unavailable: '当前工作区暂时无法使用这张卡片',
      };
      setResult(
        labels[status] || '状态未知',
        status === 'unavailable' ? '请检查 PC 客户端、游戏工作区和卡片权限。' : '',
      );
    }
    if (task === 'add-card') {
      const result = await hbSDK.workspaceCards.requestAdd(CARD_ID);
      const labels = { added: '卡片已添加', cancelled: '已取消添加', unavailable: '当前工作区无法添加卡片' };
      setResult(
        labels[result.status] || '添加结果未知',
        result.status === 'added' ? '回到游戏工作区可以看到这条备忘。' : '备忘内容没有改变。',
      );
    }
    if (task === 'save-note') {
      const value = note.value.trim();
      if (!value) {
        setResult('先写一条备忘', '最多 48 个字。', true);
        return;
      }
      await hbSDK.storage.setStorage({ key: NOTE_KEY, data: value });

      try {
        // 保存已经完成。刷新只返回调度数量，不代表卡片已经重绘。
        const result = await hbSDK.workspaceCards.requestRefresh({ gameAppId: GAME_ID, cardIds: [CARD_ID] });
        setResult(
          '备忘已保存',
          result.scheduled
            ? `已为 ${result.scheduled} 个活动实例调度刷新；请到工作区查看最终显示。`
            : '当前没有活动卡片实例；打开游戏工作区后可查看。',
        );
      } catch (error) {
        setResult('备忘已保存', `卡片刷新未发出：${pcError(error)}`);
      }
    }
  } catch (error) {
    setResult('暂时没能完成', pcError(error), true);
  } finally {
    busy.value = false;
  }
}
</script>
<template>
  <div class="workflow-lead">
    <h2>把一条备忘放进游戏工作区</h2>
    <p>在小程序里写一条《黑神话：悟空》备忘，保存后请求卡片更新。卡片会出现在这台电脑的游戏工作区。</p>
  </div>
  <div class="pc-note-preview">
    <span>悟空备忘 · 工作区卡片</span>
    <strong data-card-preview>{{ note.trim() || '还没有备忘' }}</strong>
    <small>这台设备上的内容</small>
  </div>
  <label class="workflow-field">
    <span>想放在卡片上的备忘</span>
    <textarea
      name="card-note"
      rows="3"
      maxlength="48"
      placeholder="例如：下一次去找隐藏的支线"
      :disabled="loading"
      v-model="note"
    ></textarea>
  </label>
  <div class="workflow-actions">
    <button
      class="workflow-button"
      data-pc-task="save-note"
      :disabled="loading || busy"
      @click="perform('save-note')"
    >
      保存并请求刷新
    </button>
    <button
      class="workflow-button is-secondary"
      data-pc-task="add-card"
      :disabled="busy"
      @click="perform('add-card')"
    >
      添加到工作区
    </button>
    <button
      class="workflow-button is-secondary"
      data-pc-task="check-card"
      :disabled="busy"
      @click="perform('check-card')"
    >
      查看卡片状态
    </button>
  </div>
  <Output data-pc-result :result="result" placeholder="正在读取这台设备的备忘" />
  <div class="workflow-origin" data-card-launch>{{ launch }}</div>
  <p class="workflow-hint">浏览器预览不会渲染 PC 工作区卡片。添加与刷新需要支持此能力的客户端和平台批准。</p>
</template>
