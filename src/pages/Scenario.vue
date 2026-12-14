<script setup lang="ts">
import { ref } from 'vue';
import { type Scenario, groups, api, summaryFor, scenarioCompatibility } from '../catalog';
import { demos } from '../demos';
import { sourceFor, promptFor } from '../source';
import { highlightCode } from '../code-highlight';
import { useNavigation } from '../navigation';
import VersionTags from '../components/VersionTags.vue';
import PageShell from '../components/PageShell.vue';
import CopyButton from '../components/CopyButton.vue';
import Workflow from '../workflows/Workflow.vue';
const { scenario } = defineProps<{ scenario: Scenario }>();
const group = groups.find((g) => g.id === scenario.group)!;
const prompt = promptFor(scenario);
const abilities = scenario.apiIds.map((id) => ({ item: api(id), source: sourceFor(id) }));
const { back } = useNavigation();
const dark = ref(false);
</script>
<template>
  <PageShell page="scenario" :active="group.id" :dark="dark">
    <div class="page-nav">
      <button class="back-button" data-back aria-label="返回上一页" @click="back">‹</button>
      <span>{{ group.name }}</span>
    </div>
    <div class="detail-head scenario-head">
      <div>
        <div class="detail-overline">{{ group.name }} · 场景示例</div>
        <div class="scenario-title">
          <h1>{{ scenario.title }}</h1>
          <CopyButton
            class="scenario-share"
            data-share-scenario
            title="复制当前示例链接"
            :scenario-id="scenario.id"
            label="分享链接"
          />
        </div>
        <VersionTags :value="scenarioCompatibility(scenario)" />
        <span v-if="scenario.pcOnly" class="version-tag version-tag-client">PC 专属</span>
        <p>{{ scenario.description }}</p>
      </div>
    </div>
    <Workflow :id="scenario.id" v-model:dark="dark" />
    <section class="agent-prompt">
      <div class="agent-prompt-head">
        <strong>交给 Agent 做同款</strong>
        <CopyButton class="text-button" data-copy-prompt label="复制任务" :text="prompt" />
      </div>
      <details>
        <summary>
          查看任务内容与验收点
          <i class="hb-icon hb-icon-common_arrow_down_line" />
        </summary>
        <pre>{{ prompt }}</pre>
      </details>
    </section>
    <details class="workflow-capabilities">
      <summary>
        实现中用到的能力
        <span>{{ abilities.length }} 项</span>
        <i class="hb-icon hb-icon-common_arrow_down_line" />
      </summary>
      <div>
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
      </div>
    </details>
  </PageShell>
</template>
