<script setup lang="ts">
import { computed, reactive, ref, onMounted, onBeforeUnmount, nextTick } from 'vue';
import PageShell from '../components/PageShell.vue';
import SearchBar from '../components/SearchBar.vue';
import CatalogList from '../components/CatalogList.vue';
import { groups, groupDescription, filterCatalog, type Group } from '../catalog';
import { mountCategoryPager } from '../category-pager';
import { useNavigation } from '../navigation';
const { back } = useNavigation();
const props = defineProps<{ group: Group }>();
const active = ref(props.group);
const queries = reactive(Object.fromEntries(groups.map((g) => [g.id, ''])));
const results = Object.fromEntries(
  groups.map((group) => [group.id, computed(() => filterCatalog(queries[group.id], group))]),
);
const revisions = reactive(Object.fromEntries(groups.map((g) => [g.id, 0])));
const surface = ref<HTMLElement>();
let pager: ReturnType<typeof mountCategoryPager> | undefined;
onMounted(() => {
  const page = surface.value!.closest<HTMLElement>('.app-shell')!;
  pager = mountCategoryPager(
    page,
    props.group.id,
    (g) => (active.value = g),
    async (id) => {
      revisions[id]++;
      await nextTick();
    },
  );
});
onBeforeUnmount(() => pager?.dispose());
</script>
<template>
  <PageShell page="category" :active="active.id" @select="pager?.selectTab($event)">
    <div class="pull-indicator" role="status">
      <i class="hb-icon hb-icon-common_refresh_line" />
      <span>继续下拉</span>
    </div>
    <div ref="surface" class="pull-surface">
      <div class="page-intro">
        <button type="button" class="back-button" data-back aria-label="返回上一页" @click="back">
          <i class="hb-icon hb-icon-common_arrow_left_line" aria-hidden="true" />
        </button>
        <div>
          <h1>{{ active.name }}</h1>
          <p>{{ groupDescription(active) }}</p>
        </div>
      </div>
      <nav
        class="category-switcher preview-segment-filter-secondary"
        data-hb-component="SegmentFilter-Secondary"
        aria-label="切换 API 分类"
      >
        <button type="button" class="back-button" data-back aria-label="返回上一页" @click="back">
          <i class="hb-icon hb-icon-common_arrow_left_line" aria-hidden="true" />
        </button>
        <span class="preview-segment-filter-secondary-tabs" role="tablist">
          <button
            v-for="g in groups"
            :key="g.id"
            class="preview-segment-filter-secondary-tab"
            :class="{ 'is-active': g.id === active.id }"
            role="tab"
            :data-category="g.id"
            :aria-selected="g.id === active.id"
            :aria-controls="'panel-' + g.id"
            @click="pager?.selectTab(g.id)"
          >
            {{ g.name }}
          </button>
          <span class="category-tab-indicator" />
        </span>
      </nav>
      <div class="category-pager">
        <div class="category-pages">
          <div
            v-for="g in groups"
            :id="'panel-' + g.id"
            :key="g.id"
            class="category-page"
            :data-page="g.id"
            role="tabpanel"
            :inert="active.id !== g.id"
          >
            <SearchBar
              :id="active.id === g.id ? 'api-search' : undefined"
              v-model="queries[g.id]"
              :group="g.id"
              :placeholder="'在' + g.name + '中搜索'"
            />
            <div data-api-list :id="active.id === g.id ? 'api-list' : undefined">
              <CatalogList
                :key="revisions[g.id]"
                :results="results[g.id].value"
                :group="queries[g.id].trim() ? undefined : g.id"
              />
            </div>
          </div>
        </div>
      </div>
    </div>
  </PageShell>
</template>
