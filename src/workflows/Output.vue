<script setup lang="ts">
defineProps<{ result: { title: string; detail: string; error: boolean }; placeholder?: string }>();
</script>
<template>
  <div class="workflow-display" data-output aria-live="polite" :class="{ 'is-error': result.error }">
    <template v-if="result.title">
      <strong class="workflow-result-heading">{{ result.title }}</strong>
      <p v-if="result.detail">{{ result.detail }}</p>
      <slot v-if="!result.error" />
    </template>
    <p v-else class="workflow-placeholder">{{ placeholder }}</p>
  </div>
</template>
