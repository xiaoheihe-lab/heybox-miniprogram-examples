<script setup lang="ts">
import { computed } from 'vue';
import { api, summaryFor, type Scenario } from '../catalog';
import { demos } from '../demos';
import { sourceFor } from '../source';
import { highlightCode } from '../code-highlight';
import CopyButton from './CopyButton.vue';
import VersionTags from './VersionTags.vue';

const props = defineProps<{ scenario: Scenario }>();
const abilities = computed(() => props.scenario.apiIds.map(id => ({ item: api(id), source: sourceFor(id) })));
</script>
<template>
  <details v-for="{ item, source } in abilities" :key="item.id" class="workflow-ability">
    <summary>
      <span>{{ item.title }}</span>
      <VersionTags :value="item.compatibility" />
    </summary>
    <div class="workflow-ability-inner">
      <p class="reference-api-id">{{ item.id }}</p>
      <p>{{ summaryFor(item) }}</p>
      <template v-if="source">
        <CopyButton class="text-button" :data-copy-source="item.id" :text="source" :label="item.id in demos ? '复制源码' : '复制官方示例'" />
        <pre class="code-block code-preview"><code v-html="highlightCode(source)"/></pre>
      </template>
      <a class="text-link" :href="item.docs" target="_blank" rel="noopener noreferrer">
        阅读官方文档 ↗
      </a>
    </div>
  </details>
</template>
