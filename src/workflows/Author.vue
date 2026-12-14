<script setup lang="ts">
import { onMounted, ref } from 'vue';
import { useTask } from './task';
import { demos } from '../demos';
import Output from './Output.vue';
import { AuthorFollowStatus as Status } from '@heybox/hb-sdk';

const { busy, result, show, run } = useTask();
const canFollow = ref(false);
async function check(follow = false) {
  const state = follow
    ? await demos['user.requestFollowAuthor'].run()
    : await demos['user.getFollowStatus'].run();
  canFollow.value = state === Status.NotFollowing;
  show(state === Status.Self ? '当前账号是作者' : state === Status.Following ? '已关注作者' : '未关注作者');
}
onMounted(() => run(check));
</script>
<template>
  <div class="workflow-lead"><h2>我与作者的关系</h2></div>
  <Output :result="result" placeholder="正在读取关注状态…"></Output>
  <div class="workflow-actions">
    <button
      class="workflow-button"
      type="button"
      v-if="canFollow"
      data-task="follow-author"
      :disabled="busy"
      @click="run(() => check(true))"
    >
      关注作者
    </button>
    <button
      class="workflow-button is-secondary"
      type="button"
      data-task="follow"
      :disabled="busy"
      @click="run(check)"
    >
      刷新关注状态
    </button>
  </div>
</template>
