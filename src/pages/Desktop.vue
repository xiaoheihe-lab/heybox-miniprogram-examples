<script setup lang="ts">
import { computed, nextTick, onMounted, onUnmounted, ref, shallowRef } from 'vue';
import { filterCatalog, groups, scenarioCompatibility, type Scenario } from '../catalog';
import { scenarios } from '../scenarios';
import { promptFor } from '../source';
import { useNavigation } from '../navigation';
import Workflow from '../workflows/Workflow.vue';
import AbilityList from '../components/AbilityList.vue';
import CopyButton from '../components/CopyButton.vue';
import VersionTags from '../components/VersionTags.vue';
import ReferenceRow from '../components/ReferenceRow.vue';

const props = defineProps<{ initial?: Scenario }>();
const { open, back } = useNavigation();
// 桌面列表选择只切换当前面板。分享、卡片和分类入口仍通过 SDK 入栈。
const current = shallowRef<Scenario>(props.initial ?? scenarios.find(s => s.id === 'sharing')!);
const query = ref('');
const root = ref<HTMLElement>();
const shortcut = navigator.platform.includes('Mac') ? '⌘ K' : 'Ctrl K';
const search = ref<HTMLInputElement>();
const menu = ref<HTMLButtonElement>();
const browsing = ref(false);
const panel = ref<'agent' | 'api' | 'references'>('agent');
const compact = window.matchMedia('(max-width: 700px), (max-height: 640px)');
const collapsed = ref(compact.matches);
function updateLayout() {
  browsing.value = false;
  collapsed.value = compact.matches;
}
const results = computed(() => filterCatalog(query.value));
const sections = computed(() => groups.map(group => ({
  ...group,
  items: results.value.examples.filter(s => s.group === group.id),
})).filter(group => group.items.length));
const prompt = computed(() => promptFor(current.value));
const hasReferences = computed(() => !!query.value.trim() && results.value.references.length > 0);
const references = computed(() => hasReferences.value && panel.value === 'references');

async function focusSearch() {
  browsing.value = window.matchMedia('(max-width: 700px)').matches;
  await nextTick();
  search.value?.focus();
  search.value?.select();
}
function closeMenu() {
  if (!browsing.value) return;
  browsing.value = false;
  nextTick(() => menu.value?.focus());
}
function select(item: Scenario) {
  current.value = item;
  panel.value = 'agent';
  closeMenu();
}
function showPanel(name: typeof panel.value) {
  panel.value = name;
  collapsed.value = false;
  closeMenu();
}
function submitSearch(event: KeyboardEvent) {
  if (event.isComposing) return;
  const first = results.value.examples[0];
  if (first) select(first);
  else if (hasReferences.value) showPanel('references');
}
function onKey(event: KeyboardEvent) {
  // SDK 会保留被覆盖的页面，只有当前窗口最上层的目录接收快捷键。
  if (!root.value?.contains(document.elementFromPoint?.(10, 10) ?? null)) return;
  if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k') {
    event.preventDefault();
    focusSearch();
  } else if (event.key === 'Escape' && browsing.value) closeMenu();
}
onMounted(() => {
  document.addEventListener('keydown', onKey);
  compact.addEventListener?.('change', updateLayout);
  root.value?.querySelector('[aria-current]')?.scrollIntoView?.({ block: 'nearest' });
});
onUnmounted(() => {
  document.removeEventListener('keydown', onKey);
  compact.removeEventListener?.('change', updateLayout);
});
</script>
<template>
  <div ref="root" class="desk" :class="{ 'is-browsing': browsing }">
    <nav class="desk-nav" aria-label="示例目录">
      <div class="desk-search">
        <label>
          <i class="hb-icon hb-icon-common_search_line" aria-hidden="true" />
          <input ref="search" type="search" v-model="query" aria-label="搜索示例或 API"
            placeholder="搜索示例或 API" @keydown.enter="submitSearch" />
          <kbd v-if="!query">{{ shortcut }}</kbd>
        </label>
        <button class="desk-menu" @click="closeMenu">取消</button>
      </div>
      <div class="desk-tree">
        <button v-if="hasReferences" class="desk-item" @click="showPanel('references')">
          <i class="hb-icon hb-icon-common_list2_line" />匹配的 API · {{ results.references.length }}
        </button>
        <p v-if="!results.count" class="desk-empty">没有匹配的示例或 API</p>
        <section v-for="group in sections" :key="group.id">
          <button class="desk-group" :title="'浏览' + group.name + '的全部 API'" @click="open('/category', group.id)">
            {{ group.name }} <i class="hb-icon hb-icon-common_arrow_right_line" />
          </button>
          <button v-for="item in group.items" :key="item.id" class="desk-item" :data-id="item.id"
            :aria-current="item.id === current.id ? 'true' : undefined" @click="select(item)">
            <i class="hb-icon" :class="'hb-icon-' + item.icon" aria-hidden="true" />
            {{ item.title }}
          </button>
        </section>
      </div>
      <div class="desk-foot"><span>hb-sdk 0.10.2</span><span>{{ scenarios.length }} 个示例</span></div>
    </nav>
    <main class="desk-main">
      <header class="desk-toolbar">
        <button ref="menu" class="desk-menu" aria-label="选择示例" @click="focusSearch">
          <i class="hb-icon hb-icon-common_menu_line" />
        </button>
        <button v-if="initial" class="back-button" data-back aria-label="返回上一页" @click="back">
          <i class="hb-icon hb-icon-common_arrow_left_line" />
        </button>
        <h1>{{ current.title }}</h1>
        <div class="desk-versions">
          <VersionTags :value="scenarioCompatibility(current)" />
          <span v-if="current.pcOnly" class="version-tag">PC 专属</span>
        </div>
        <CopyButton :key="current.id" class="scenario-share" data-share-scenario
          title="复制当前示例链接" :scenario-id="current.id" label="分享链接" />
      </header>
      <div class="desk-stage" :key="current.id">
        <p class="desk-description">{{ current.description }}</p>
        <Workflow :id="current.id" />
      </div>
      <section class="desk-tools" :class="{ 'is-collapsed': collapsed }" aria-label="开发工具">
        <div class="desk-tabs">
          <button :aria-pressed="!references && panel !== 'api'" @click="showPanel('agent')">Agent 任务</button>
          <button :aria-pressed="panel === 'api'" @click="showPanel('api')">API 与代码 <small>{{ current.apiIds.length }}</small></button>
          <button v-if="hasReferences" :aria-pressed="references" @click="showPanel('references')">搜索结果</button>
          <CopyButton v-if="!references" :key="current.id" class="desk-copy" data-copy-prompt label="复制任务" :text="prompt" />
          <button class="desk-fold" :aria-label="collapsed ? '展开面板' : '收起面板'" :aria-expanded="!collapsed" @click="collapsed = !collapsed">
            <i class="hb-icon" :class="collapsed ? 'hb-icon-common_arrow_up_line' : 'hb-icon-common_arrow_down_line'" />
          </button>
        </div>
        <div v-show="!collapsed" :key="current.id + panel" class="desk-output">
          <template v-if="references">
            <ReferenceRow v-for="item in results.references" :key="item.id" :item="item" />
          </template>
          <AbilityList v-else-if="panel === 'api'" :scenario="current" />
          <template v-else>
            <p>{{ current.agentTask }}</p>
            <details>
              <summary>查看完整提示词与验收点</summary>
              <pre>{{ prompt }}</pre>
            </details>
          </template>
        </div>
      </section>
    </main>
  </div>
</template>
