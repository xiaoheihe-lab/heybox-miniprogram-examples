<script setup lang="ts">
import { warnFailure } from '../sdk-errors';
import { onMounted, ref } from 'vue';
import { useTask } from './task';
import { demos } from '../demos';
import Output from './Output.vue';

const { busy, result, show, run } = useTask();
const facts = ref<{ window: string; top: string; version: string; differs: boolean }>();
const platforms: Record<string, string> = {
  ios: 'iOS',
  android: 'Android',
  ohos: '鸿蒙',
  windows: 'Windows',
  macos: 'macOS',
};
const modes: Record<string, string> = { development: '开发', preview: '预览', production: '正式' };
async function refresh() {
  const info = await demos['environment.getInfo'].run();
  const cache = await demos['environment.getInfoSync'].run().catch((error) => {
    warnFailure('无法读取握手快照', error);
    return undefined;
  });
  const viewport = await demos['viewport.getWindowInfo'].run();
  const os = info.operatingSystem.name,
    mode = info.runtime.mode;
  facts.value = {
    window: (viewport.windowWidth ?? '—') + ' × ' + (viewport.windowHeight ?? '—'),
    top: (viewport.statusBarHeight ?? '—') + ' px',
    version: info.host.appVersion ?? '未提供',
    differs: !!cache && (cache.operatingSystem.name !== os || cache.runtime.mode !== mode),
  };
  show((platforms[os] || os) + ' · ' + (modes[mode] || mode) + '环境');
}
onMounted(() => run(refresh));
</script>
<template>
  <div class="workflow-lead"><h2>这台设备的运行空间</h2></div>
  <Output :result="result" placeholder="正在读取运行环境…">
    <template v-if="facts">
      <div class="workflow-facts">
        <div>
          <span>窗口</span>
          <strong>{{ facts.window }}</strong>
        </div>
        <div>
          <span>顶部安全距离</span>
          <strong>{{ facts.top }}</strong>
        </div>
        <div>
          <span>宿主版本</span>
          <strong>{{ facts.version }}</strong>
        </div>
      </div>
      <p v-if="facts.differs" class="workflow-warning">缓存与当前环境不一致，请刷新后再判断设备适配。</p>
    </template>
  </Output>
  <div class="workflow-actions">
    <button
      class="workflow-button is-secondary"
      type="button"
      data-task="environment"
      :disabled="busy"
      @click="run(refresh)"
    >
      刷新设备信息
    </button>
  </div>
</template>
