<script setup lang="ts">
import { shallowRef } from 'vue';
import { useTask } from './task';
import hbSDK from '@heybox/hb-sdk';
import Output from './Output.vue';

const { busy, result, show, run } = useTask();
const list = () => hbSDK.user.games.get('black_myth_wukong').saves.list();
const saves = shallowRef<Awaited<ReturnType<typeof list>>>();
const date = new Intl.DateTimeFormat('zh-CN', {
  year: 'numeric',
  month: 'short',
  day: 'numeric',
  hour: '2-digit',
  minute: '2-digit',
});
function format(value: number | string) {
  const d = new Date(value);
  return Number.isNaN(d.getTime()) ? '时间未知' : date.format(d);
}
async function read(resolve = false) {
  // blocked 表示条件未满足，只有用户点击返回的操作按钮才调用 resolve。
  // empty 才是没有存档，读取列表本身不会触发同步或解析。
  const current = saves.value;
  const next =
    resolve && current?.status === 'blocked' && current.action
      ? await current.action.resolve()
      : await list();
  saves.value = next ?? undefined;
  if (!next) return show('已取消操作', '存档没有被读取。');
  if (next.status === 'blocked') return show('还不能查看存档', next.message || '当前账号还不具备读取条件。');
  if (next.status === 'empty' || !next.data.length)
    return show('还没有可查看的云存档', '当前 Steam 账号没有这款游戏的存档文件。');
  show('找到 ' + next.data.length + ' 份云存档', next.data.length > 5 ? '仅显示最近的 5 份存档。' : '');
}
</script>
<template>
  <div class="workflow-lead">
    <h2>《黑神话：悟空》的云存档</h2>
    <p>看看当前 Steam 账号已有的存档和文件。读取不会触发同步。</p>
  </div>
  <div class="workflow-actions">
    <button
      class="workflow-button"
      type="button"
      data-task="game-save-read"
      :disabled="busy"
      @click="run(read)"
    >
      查看我的存档
    </button>
  </div>
  <Output :result="result" placeholder="点击后读取当前账号的真实存档">
    <button
      v-if="saves?.status === 'blocked' && saves.action"
      class="workflow-button"
      data-task="game-save-action"
      :disabled="busy"
      @click="run(() => read(true))"
    >
      {{ saves.action.label || '继续' }}
    </button>
    <div v-else-if="saves && 'data' in saves && saves.data" class="workflow-save-list">
      <div v-for="(save, i) in saves.data.slice(0, 5)" :key="i" class="workflow-save-item">
        <strong>{{ format(save.createdAt) }}</strong>
        <small>{{ save.files.length }} 个文件</small>
        <ul>
          <li v-for="file in save.files.slice(0, 3)" :key="file.name">
            <span>{{ file.name }}</span>
            <small>{{ (file.sizeBytes / 1048576).toFixed(1) }} MB</small>
          </li>
          <li v-if="save.files.length > 3">另有 {{ save.files.length - 3 }} 个文件</li>
        </ul>
      </div>
    </div>
  </Output>
</template>
