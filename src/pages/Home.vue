<script setup lang="ts">
import { ref, computed } from 'vue';
import { scenarios } from '../scenarios';
import { groups, groupDescription, scenarioCompatibility, filterCatalog, demoCount } from '../catalog';
import { useNavigation } from '../navigation';
import PageShell from '../components/PageShell.vue';
import SearchBar from '../components/SearchBar.vue';
import SectionTitle from '../components/SectionTitle.vue';
import VersionTags from '../components/VersionTags.vue';
import CatalogList from '../components/CatalogList.vue';
const { open } = useNavigation();
const query = ref('');
const results = computed(() => filterCatalog(query.value));
const featured = scenarios.filter((s) => ['environment', 'feedback', 'local-data'].includes(s.id));
</script>
<template>
  <PageShell page="home">
    <section class="home-hero">
      <h1><img src="../assets/home-cover.jpg" alt="小程序工坊 API 实例" width="960" height="540" /></h1>
      <div class="home-hero-copy">
        <strong>先体验，再交给 Agent 实现</strong>
        <span>{{ scenarios.length }} 个场景 · {{ demoCount }} 种操作</span>
      </div>
    </section>
    <SearchBar id="home-search" v-model="query" class="home-search" placeholder="搜索想实现的功能或 API" />
    <div v-if="query.trim()" id="home-search-results">
      <SectionTitle>搜索结果</SectionTitle>
      <span id="search-count" class="search-count">{{ results.count }} 项</span>
      <div id="search-list" class="list-card"><CatalogList :results="results" /></div>
    </div>
    <div v-else id="home-browse">
      <section class="home-featured">
        <SectionTitle>先试一个</SectionTitle>
        <div class="quick-grid">
          <button
            v-for="(s, i) in featured"
            :key="s.id"
            class="quick-card"
            data-route="/scenario"
            :data-id="s.id"
            @click="open('/scenario', s.id)"
          >
            <span class="quick-number">0{{ i + 1 }}</span>
            <i v-if="!i" class="quick-glyph hb-icon" :class="'hb-icon-' + s.icon" />
            <span class="quick-copy">
              <strong>{{ s.title }}</strong>
              <VersionTags :value="scenarioCompatibility(s)" />
              <small>{{ s.description }}</small>
            </span>
            <i class="hb-icon hb-icon-common_arrow_right_line" />
          </button>
        </div>
      </section>
      <section class="home-categories">
        <SectionTitle>按场景探索</SectionTitle>
        <div class="category-grid">
          <button
            v-for="g in groups"
            :key="g.id"
            class="category-card"
            data-route="/category"
            :data-id="g.id"
            @click="open('/category', g.id)"
          >
            <span class="category-symbol"><i class="hb-icon" :class="'hb-icon-' + g.icon" /></span>
            <span class="category-text">
              <strong>{{ g.name }}</strong>
              <small>{{ groupDescription(g) }}</small>
            </span>
            <i class="category-arrow hb-icon hb-icon-common_arrow_right_line" />
          </button>
        </div>
      </section>
    </div>
  </PageShell>
</template>
