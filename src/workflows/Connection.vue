<script setup lang="ts">
import { onUnmounted } from 'vue';
import { useTask } from './task';
import { demos } from '../demos';
import Output from './Output.vue';

const { result, show } = useTask();
function update(state: Awaited<ReturnType<typeof demos.getHandshakeState.run>>) {
  if (state.status === 'failed') show('连接失败', state.error.code + ' · ' + state.error.message, true);
  else show(state.status === 'ready' ? '已连接' : '连接中');
}
const stop = demos.onHandshakeStateChange.run(update);
onUnmounted(stop);
</script>
<template>
  <div class="workflow-lead"><h2>小程序连接状态</h2></div>
  <Output :result="result" placeholder="正在检查连接…"></Output>
</template>
