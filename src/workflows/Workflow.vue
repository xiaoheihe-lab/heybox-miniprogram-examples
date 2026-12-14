<script setup lang="ts">
import type { Component } from 'vue';
import type { Scenario } from '../catalog';
import Environment from './Environment.vue';
import Feedback from './Feedback.vue';
import Author from './Author.vue';
import Games from './Games.vue';
import Discussion from './Discussion.vue';
import Sharing from './Sharing.vue';
import Saves from './Saves.vue';
import Local from './Local.vue';
import Cloud from './Cloud.vue';
import FileNote from './FileNote.vue';
import Companion from './Companion.vue';
import WorkspaceCard from './WorkspaceCard.vue';
import Connection from './Connection.vue';

defineProps<{ id: Scenario['id'] }>();
const dark = defineModel<boolean>('dark');
const workflows = {
  environment: Environment,
  author: Author,
  user: Games,
  discussion: Discussion,
  sharing: Sharing,
  'game-save': Saves,
  'local-data': Local,
  'cloud-data': Cloud,
  'file-note': FileNote,
  companion: Companion,
  'workspace-card': WorkspaceCard,
  connection: Connection,
} satisfies Record<Exclude<Scenario['id'], 'feedback'>, Component>;
</script>
<template>
  <section class="workflow">
    <div class="workflow-kicker">亲手体验</div>
    <Feedback v-if="id === 'feedback'" v-model:dark="dark" />
    <component v-else :is="workflows[id]" />
  </section>
</template>
