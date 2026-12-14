<script setup lang="ts">
import hbSDK from '@heybox/hb-sdk';
import { ref, onUnmounted } from 'vue';
const props = defineProps<{ text?: string; scenarioId?: string; label: string }>();
const status = ref('');
let timer: number;
onUnmounted(() => clearTimeout(timer));
async function copy() {
  if (status.value) return;
  status.value = '复制中';
  try {
    if (props.scenarioId) await hbSDK.share.copyLink({ extra: { view: 'scenario', id: props.scenarioId } });
    else await hbSDK.device.setClipboard({ text: props.text ?? '' });
    status.value = props.scenarioId ? '链接已复制' : '已复制';
  } catch {
    status.value = '复制失败';
  }
  timer = window.setTimeout(() => (status.value = ''), 2000);
}
</script>
<template>
  <button type="button" :disabled="!!status" @click="copy">
    <i v-if="scenarioId" class="hb-icon hb-icon-common_share2_line" aria-hidden="true" />
    <span aria-live="polite">{{ status || label }}</span>
  </button>
</template>
