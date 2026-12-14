<script setup lang="ts">
import { onUnmounted, ref } from 'vue';
import { useTask } from './task';
import { demos } from '../demos';
import hbSDK from '@heybox/hb-sdk';
import Output from './Output.vue';

const { busy, result, show, run } = useTask();
const message = ref('我的第一张小黑盒卡片');
const dark = defineModel<boolean>('dark');
async function save(copy = false) {
  const text = message.value.trim();
  if (!text) throw new Error('先填写卡片内容');
  if (copy) {
    await demos['device.setClipboard'].run({ text });
    return show('卡片文字已复制', '现在可以粘贴到聊天或笔记中。');
  }
  await demos['ui.showLoading'].run({
    task: () =>
      demos['storage.setStorage'].run({
        key: 'example_feedback_card',
        data: JSON.stringify({ message: text }),
      }),
  });
  show('卡片已保存', text);
  await demos['ui.showToast'].run({ message: '卡片已保存', status: 'success' }).catch(() => {});
  await demos['device.vibrate'].run({ intensity: 'light' }).catch(() => {});
}
async function toggle() {
  await demos['viewport.setNavigationBarStyle'].run({ foregroundStyle: dark.value ? 'dark' : 'light' });
  dark.value = !dark.value;
}
onUnmounted(() => {
  void hbSDK.viewport
    .setNavigationBarStyle({
      foregroundStyle: matchMedia('(prefers-color-scheme: dark)').matches ? 'light' : 'dark',
    })
    .catch(() => {});
});
</script>
<template>
  <div class="workflow-lead"><h2>写一张卡片</h2></div>
  <label class="workflow-field">
    <span>内容</span>
    <input name="message" v-model="message" />
  </label>
  <div class="workflow-actions">
    <button class="workflow-button" type="button" data-task="feedback" :disabled="busy" @click="run(save)">
      保存这张卡片
    </button>
    <button
      class="workflow-button is-secondary"
      type="button"
      data-task="copy"
      :disabled="busy"
      @click="run(() => save(true))"
    >
      复制卡片文字
    </button>
  </div>
  <Output :result="result" placeholder="卡片尚未保存"></Output>
  <div class="workflow-divider"></div>
  <div class="workflow-row">
    <div>
      <strong>导航栏外观</strong>
      <small>切换明暗，观察顶部按钮与状态栏</small>
    </div>
    <button
      class="workflow-toggle"
      type="button"
      data-task="navigation-style"
      :disabled="busy"
      @click="run(toggle)"
    >
      {{ dark ? '切换浅色导航栏' : '切换深色导航栏' }}
    </button>
  </div>
</template>
