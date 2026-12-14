<script setup lang="ts">
import { UserNotice } from '../sdk-errors';
import { ref } from 'vue';
import { useTask } from './task';
import hbSDK from '@heybox/hb-sdk';
import Output from './Output.vue';

const { busy, result, show, run } = useTask();
const filenote = ref('今天记下一个想法。');
async function save() {
  const value = filenote.value.trim();
  if (!value) throw new UserNotice('先写一点笔记内容');
  const file = hbSDK.files.sandbox.file('example-note.txt');
  await file.writeText(value);
  const saved = await file.readText();
  show(
    '已保存到小程序',
    file.name + ' · ' + (await file.stat()).size + ' 字节。已读回 ' + saved.length + ' 个字符。',
  );
}
async function pick() {
  const [file] = await hbSDK.files.pickFiles({ mode: 'read', accept: ['.txt'] });
  if (!file) return show('已取消文件选择', '笔记内容没有改变。');
  filenote.value = await file.readText();
  show('已从设备导入', file.name + ' · ' + filenote.value.length + ' 个字符。可继续编辑后保存。');
}
async function download() {
  const file = await hbSDK.files.saveFile({ suggestedName: '小黑盒笔记.txt' });
  await file.writeText(filenote.value.trim());
  show('笔记已保存到设备', file.name);
}
</script>
<template>
  <div class="workflow-lead">
    <h2>一份可以带走的笔记</h2>
    <p>先写在小程序里，也可以从设备导入或导出文本文件。文件操作需在支持的手机或 PC 客户端体验。</p>
  </div>
  <label class="workflow-field">
    <span>笔记内容</span>
    <textarea rows="3" name="file-note" v-model="filenote" />
  </label>
  <div class="workflow-actions">
    <button class="workflow-button" type="button" data-task="file-save" :disabled="busy" @click="run(save)">
      保存到小程序
    </button>
    <button
      class="workflow-button is-secondary"
      type="button"
      data-task="file-import"
      :disabled="busy"
      @click="run(pick)"
    >
      从设备导入
    </button>
    <button
      class="workflow-button is-secondary"
      type="button"
      data-task="file-export"
      :disabled="busy"
      @click="run(download)"
    >
      保存到设备
    </button>
  </div>
  <Output :result="result" placeholder="笔记还没有保存"></Output>
</template>
