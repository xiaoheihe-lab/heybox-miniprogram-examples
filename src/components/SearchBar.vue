<script setup lang="ts">
defineProps<{ id?: string; group?: string; placeholder: string }>();
const query = defineModel<string>({ required: true });
</script>
<template>
  <label data-hb-component="SearchBar" class="preview-searchbar search">
    <span class="preview-searchbar-icon hb-icon hb-icon-common_search_line" aria-hidden="true" />
    <input
      :id="id"
      v-model="query"
      class="preview-searchbar-text"
      :data-search="group"
      type="search"
      :placeholder="placeholder"
      autocomplete="off"
    />
  </label>
</template>
