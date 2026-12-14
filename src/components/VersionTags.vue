<script setup lang="ts">
import { computed } from 'vue';
import type { Compatibility, Api } from '../catalog';
const props = defineProps<{ value: Compatibility | Api['compatibility'] }>();
const names: Record<string, string> = {
  android: 'Android',
  ios: 'iOS',
  ohos: '鸿蒙',
  windows: 'Windows',
  macos: 'macOS',
};
const clients = computed(() => {
  const byVersion = new Map<string, string[]>();
  for (const [platform, version] of Object.entries(props.value.clients)) {
    if (!version) continue;
    byVersion.set(version, [...(byVersion.get(version) ?? []), platform]);
  }
  return Array.from(byVersion, ([version, platforms]) => {
    const label =
      platforms.length === 3 && ['android', 'ios', 'ohos'].every((p) => platforms.includes(p))
        ? '移动端'
        : platforms.map((p) => names[p] || p).join('/');
    return label + ' ≥' + version;
  });
});
</script>
<template>
  <span v-if="value.sdk" class="version-tags" aria-label="版本要求">
    <span class="version-tag">SDK ≥{{ value.sdk }}</span>
    <span v-for="label in clients" :key="label" class="version-tag version-tag-client">{{ label }}</span>
  </span>
</template>
