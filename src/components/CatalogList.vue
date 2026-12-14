<script setup lang="ts">
import { computed } from 'vue';
import { api, scenarioCompatibility, combinedCompatibility, type filterCatalog } from '../catalog';
import { recipes, recipePrompt } from '../recipes';
import { useNavigation } from '../navigation';
import ReferenceRow from './ReferenceRow.vue';
import CopyButton from './CopyButton.vue';
import VersionTags from './VersionTags.vue';
const { open } = useNavigation();
const props = defineProps<{ results: ReturnType<typeof filterCatalog>; group?: string }>();
const plans = computed(() => recipes.filter((r) => r.group === props.group));
const sections = computed(() => {
  const assigned = new Set(plans.value.flatMap((r) => r.apiIds));
  return [
    {
      title: props.group ? 'API 索引' : '相关 API 参考',
      items: props.results.references.filter((item) => item.stability !== '已弃用' && !assigned.has(item.id)),
    },
    {
      title: '历史接口（已停用）',
      items: props.results.references.filter((item) => item.stability === '已弃用'),
    },
  ].filter((section) => section.items.length);
});
</script>
<template>
  <div v-if="!results.count" class="empty">没有找到匹配的示例或 API</div>
  <template v-else>
    <div v-if="results.examples.length" class="example-section-label">
      {{ group ? '亲手体验' : '可体验场景' }}
      <span>{{ results.examples.length }} 个</span>
    </div>
    <div v-else-if="group" class="example-pending">这一类能力目前还需要接入条件，暂无可直接体验的场景。</div>
    <button
      v-for="s in results.examples"
      :key="s.id"
      class="example-row"
      data-route="/scenario"
      :data-id="s.id"
      @click="open('/scenario', s.id)"
    >
      <span class="example-row-copy">
        <span class="row-title">
          <strong>{{ s.title }}</strong>
          <VersionTags :value="scenarioCompatibility(s)" />
          <span v-if="s.pcOnly" class="version-tag version-tag-client">PC 专属</span>
        </span>
        <small>{{ s.description }}</small>
      </span>
      <i class="hb-icon hb-icon-common_arrow_right_line" />
    </button>
    <details v-if="plans.length" class="reference-list">
      <summary>
        开发参考
        <span>{{ plans.length }} 组接入方案</span>
      </summary>
      <div class="list-card">
        <details v-for="r in plans" :key="r.id" class="recipe-row">
          <summary>
            <span class="recipe-copy">
              <span class="row-title">
                <strong>{{ r.title }}</strong>
                <VersionTags :value="combinedCompatibility(r.apiIds)" />
              </span>
              <small>{{ r.description }}</small>
            </span>
            <i class="hb-icon hb-icon-common_arrow_down_line" />
          </summary>
          <div class="recipe-body">
            <p>{{ r.condition }}</p>
            <CopyButton
              class="reference-agent-button"
              :data-copy-recipe="r.id"
              :text="recipePrompt(r)"
              label="复制任务给 Agent"
            />
            <details class="recipe-apis">
              <summary>相关能力 · {{ r.apiIds.length }} 项</summary>
              <div class="list-card"><ReferenceRow v-for="id in r.apiIds" :key="id" :item="api(id)" /></div>
            </details>
          </div>
        </details>
      </div>
    </details>
    <details v-for="section in sections" :key="section.title" class="reference-list">
      <summary>
        {{ section.title }}
        <span>{{ section.items.length }} 项</span>
      </summary>
      <div class="list-card"><ReferenceRow v-for="item in section.items" :key="item.id" :item="item" /></div>
    </details>
  </template>
</template>
