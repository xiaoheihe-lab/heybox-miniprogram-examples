<script setup lang="ts">
import { onMounted, ref } from 'vue';
import { useTask } from './task';
import { demos } from '../demos';
import Output from './Output.vue';

const { busy, result, show, run } = useTask();
const mode = ref('深色');
async function read(save = false) {
  const key = 'example_reading_mode';
  if (save) await demos['storage.setStorage'].run({ key, data: JSON.stringify({ mode: mode.value }) });
  const { data } = await demos['storage.getStorage'].run({ key });
  if (
    data &&
    typeof data === 'object' &&
    'mode' in data &&
    typeof data.mode === 'string' &&
    ['深色', '浅色', '跟随系统'].includes(data.mode)
  ) {
    mode.value = data.mode;
    show(save ? '已保存并读回偏好' : '已读回本机偏好', '当前阅读模式：' + mode.value);
  } else show('还没有保存偏好', '先选择阅读模式并保存。');
}
onMounted(() => run(read));
</script>
<template>
  <div class="workflow-lead">
    <h2>记住我的阅读偏好</h2>
    <p>只保存在这台设备上。</p>
  </div>
  <label class="workflow-field">
    <span>阅读模式</span>
    <select v-model="mode" name="mode">
      <option value="深色">深色</option>
      <option value="浅色">浅色</option>
      <option value="跟随系统">跟随系统</option>
    </select>
  </label>
  <div class="workflow-actions">
    <button
      class="workflow-button"
      type="button"
      data-task="local-save"
      :disabled="busy"
      @click="run(() => read(true))"
    >
      保存偏好
    </button>
    <button
      class="workflow-button is-secondary"
      type="button"
      data-task="local-read"
      :disabled="busy"
      @click="run(read)"
    >
      读取已存偏好
    </button>
  </div>
  <Output :result="result" placeholder="尚未读取本机偏好"></Output>
</template>
