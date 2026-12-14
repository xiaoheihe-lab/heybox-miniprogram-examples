<script setup lang="ts">
import { computed } from 'vue';
import type { Api } from '../catalog';
import { summaryFor, referencePrompt } from '../catalog';
import examples from '../reference-examples.json';
import { highlightCode } from '../code-highlight';
import CopyButton from './CopyButton.vue';
import VersionTags from './VersionTags.vue';
const props = defineProps<{ item: Api }>();
const code = computed(
  () =>
    (examples as Record<string, string>)[props.item.id] ||
    'hbSDK.' + props.item.id + (props.item.signature.match(/\([^)]*\)/)?.[0] || '(...)'),
);
</script>
<template>
  <div v-if="item.stability === '已弃用'" class="api-reference api-reference-legacy">
    <div class="api-row">
      <span class="api-row-copy">
        <span class="row-title">
          <strong>{{ item.title }}</strong>
          <span class="version-tags"><span class="version-tag">已停用</span></span>
        </span>
        <small>{{ item.id }}</small>
      </span>
    </div>
    <div class="reference-detail">
      <p>这是旧版接口，当前 SDK 项目请使用对应的新能力。</p>
      <a class="text-link" :href="item.docs" target="_blank" rel="noopener noreferrer">查看历史文档 ↗</a>
    </div>
  </div>
  <details v-else class="api-reference">
    <summary class="api-row">
      <span class="api-row-copy">
        <span class="row-title">
          <strong>{{ item.title }}</strong>
          <VersionTags :value="item.compatibility" />
        </span>
        <small>{{ summaryFor(item) }}</small>
      </span>
      <span class="row-end"><i class="hb-icon hb-icon-common_arrow_down_line" /></span>
    </summary>
    <div class="reference-detail">
      <p v-if="item.id === 'commerce.openCheckout'">当前 SDK 0.10.1 不包含此接口，合作权限暂不开放。</p>
      <p v-if="item.id === 'reportError'">此接口从 SDK 0.10.2 加入，当前项目需升级后接入。</p>
      <CopyButton
        class="reference-agent-button"
        :data-copy-reference="item.id"
        :text="referencePrompt(item)"
        label="复制给 Agent"
      />
      <details class="reference-code">
        <summary>查看 API 与代码</summary>
        <div class="reference-api-id">{{ item.id }}</div>
        <pre class="code-block"><code v-html="highlightCode(code)"/></pre>
      </details>
      <a class="text-link" :href="item.docs" target="_blank" rel="noopener noreferrer">阅读官方文档 ↗</a>
    </div>
  </details>
</template>
