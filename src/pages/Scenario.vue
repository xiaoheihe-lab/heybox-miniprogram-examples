<script setup lang="ts">
import { ref } from 'vue';
import { type Scenario, groups, scenarioCompatibility } from '../catalog';
import AbilityList from '../components/AbilityList.vue';
import { promptFor } from '../source';
import { useNavigation } from '../navigation';
import VersionTags from '../components/VersionTags.vue';
import PageShell from '../components/PageShell.vue';
import CopyButton from '../components/CopyButton.vue';
import Workflow from '../workflows/Workflow.vue';
const { scenario } = defineProps<{ scenario: Scenario }>();
const group = groups.find((g) => g.id === scenario.group)!;
const prompt = promptFor(scenario);
const { back } = useNavigation();
const dark = ref(false);
</script>
<template>
  <PageShell page="scenario" :active="group.id" :dark="dark">
    <div class="detail-head scenario-head">
      <div>
        <div class="scenario-title">
          <button type="button" class="back-button" data-back aria-label="返回上一页" @click="back">
            <i class="hb-icon hb-icon-common_arrow_left_line" aria-hidden="true" />
          </button>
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
        <span>{{ scenario.apiIds.length }} 项</span>
        <i class="hb-icon hb-icon-common_arrow_down_line" />
      </summary>
      <div>
        <AbilityList :scenario="scenario" />
      </div>
    </details>
  </PageShell>
</template>
