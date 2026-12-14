<script setup lang="ts">
import { UserNotice } from '../sdk-errors';
import { ref } from 'vue';
import { useTask } from './task';
import { demos } from '../demos';
import hbSDK from '@heybox/hb-sdk';
import Output from './Output.vue';

const { busy, result, show, run } = useTask();
const note = ref('下次打开小程序时继续看这里'),
  confirming = ref(false),
  keysResult = ref('');
const key = 'example_note';
async function read(save = false) {
  if (save) {
    const value = note.value.trim();
    if (!value) throw new UserNotice('先写一句便签内容');
    await demos['cloud.storage.setStorage'].run({ key, value });
  }
  const value = await demos['cloud.storage.getStorage'].run({ key });
  if (value == null) return show('云端还没有便签', '写一句话并保存后，就能从这里读回。');
  if (!save) note.value = value;
  show(save ? '已保存并读回云端便签' : '已读回云端便签', value);
}
async function remove() {
  await hbSDK.cloud.storage.removeItem(key);
  if ((await hbSDK.cloud.storage.getStorage(key)) != null) throw new UserNotice('删除后仍读到了便签，请稍后再试');
  confirming.value = false;
  note.value = '';
  keysResult.value = '';
  show('云端便签已删除', '账号里已没有这条示例便签。');
}
async function keys() {
  const list = await demos['cloud.storage.getKeys'].run();
  keysResult.value = list.length
    ? '账号里有 ' + list.length + ' 条记录' + (list.includes(key) ? '，包含当前便签。' : '')
    : '还没有云端记录';
}
</script>
<template>
  <div class="workflow-lead">
    <h2>一条随账号保存的便签</h2>
    <p>换设备登录同一账号，也能读回这条便签。</p>
  </div>
  <label class="workflow-field">
    <span>便签内容</span>
    <textarea rows="3" name="note" v-model="note" />
  </label>
  <div class="workflow-actions">
    <button
      class="workflow-button"
      type="button"
      data-task="cloud-save"
      :disabled="busy"
      @click="run(() => read(true))"
    >
      保存便签
    </button>
    <button
      class="workflow-button is-secondary"
      type="button"
      data-task="cloud-read"
      :disabled="busy"
      @click="run(read)"
    >
      读回便签
    </button>
    <button
      class="workflow-button is-secondary"
      type="button"
      data-task="cloud-delete-ask"
      :disabled="busy"
      @click="confirming = true"
    >
      删除便签
    </button>
  </div>
  <div class="workflow-delete-confirm" data-delete-confirm v-if="confirming">
    <p>确定删除账号里的这条便签吗？</p>
    <div class="workflow-actions">
      <button
        class="workflow-button"
        type="button"
        data-task="cloud-delete"
        :disabled="busy"
        @click="run(remove)"
      >
        确认删除
      </button>
      <button
        class="workflow-button is-secondary"
        type="button"
        data-task="cloud-delete-cancel"
        :disabled="busy"
        @click="confirming = false"
      >
        保留便签
      </button>
    </div>
  </div>
  <Output :result="result" placeholder="云端便签尚未读取"></Output>
  <details class="workflow-extra">
    <summary>查看账号里的其他云端记录</summary>
    <div class="workflow-actions">
      <button
        class="workflow-button"
        type="button"
        data-task="cloud-keys"
        :disabled="busy"
        @click="run(keys)"
      >
        查看记录
      </button>
    </div>
    <div data-keys-output>{{ keysResult }}</div>
  </details>
</template>
