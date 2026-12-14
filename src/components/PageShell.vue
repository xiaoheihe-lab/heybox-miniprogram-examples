<script setup lang="ts">
import { computed } from 'vue';
import { groups, demoCountFor } from '../catalog';
import { useNavigation } from '../navigation';
import logoUrl from '../../assets/icon.png';
const props = defineProps<{ page: 'home' | 'category' | 'scenario'; active?: string; dark?: boolean }>();
const emit = defineEmits<{ select: [id: string] }>();
const { open, back } = useNavigation();
const title = computed(() =>
  props.page === 'home'
    ? 'API 实例'
    : props.page === 'category'
      ? '场景示例'
      : groups.find((g) => g.id === props.active)?.name,
);
function choose(id: string) {
  if (props.page === 'category') emit('select', id);
  else void open('/category', id);
}
</script>
<template>
  <nav class="mini-nav" :class="{ 'is-dark': dark }" aria-label="页面导航">
    <span class="mini-nav-slot mini-nav-left">
      <button
        v-if="page !== 'home'"
        class="mini-nav-back"
        type="button"
        data-back
        aria-label="返回上一页"
        @click="back"
      >
        <i class="hb-icon hb-icon-common_arrow_left_line" aria-hidden="true" />
      </button>
    </span>
    <strong>
      <img v-if="page === 'home'" :src="logoUrl" alt="" />
      {{ title }}
    </strong>
    <span class="mini-nav-slot mini-nav-right" />
  </nav>
  <header class="topbar">
    <button class="brand" type="button" data-route="/home" @click="page !== 'home' && open('/home')">
      <span class="brand-logo"><img :src="logoUrl" alt="" /></span>
      <span>
        小程序工坊
        <b>API 实例</b>
      </span>
    </button>
    <span class="topbar-meta">基于 hb-sdk</span>
  </header>
  <div class="layout">
    <aside class="sidebar">
      <div class="sidebar-title">示例场景</div>
      <button
        class="side-link"
        :class="{ active: page === 'home' }"
        data-route="/home"
        @click="page !== 'home' && open('/home')"
      >
        <i class="hb-icon hb-icon-common_function_line" />
        <span>总览</span>
      </button>
      <button
        v-for="g in groups"
        :key="g.id"
        class="side-link"
        :class="{ active: g.id === active }"
        data-route="/category"
        :data-id="g.id"
        @click="choose(g.id)"
      >
        <i class="hb-icon" :class="'hb-icon-' + g.icon" />
        <span>{{ g.name }}</span>
        <small>{{ demoCountFor(g) }}</small>
      </button>
      <div class="sidebar-foot">基于 @heybox/hb-sdk 0.10.1</div>
    </aside>
    <main class="main-content"><slot /></main>
  </div>
</template>
