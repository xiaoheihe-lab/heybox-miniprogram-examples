<script setup lang="ts">
import { ref } from 'vue';
import { useTask } from './task';
import { demos } from '../demos';
import Output from './Output.vue';
import type { SteamGameListItem } from '@heybox/hb-sdk';

const { busy, result, show, run } = useTask();
const games = ref<SteamGameListItem[]>([]);
const more = ref(false);
let offset = 0;
async function load(append = false) {
  // 默认查询 Steam。首次读取可能请求许可，必须从用户点击直接发起。
  const response = await demos['user.getGameList'].run({ offset: append ? offset : 0 });
  if (!response.isLogin || !response.isBound) {
    games.value = [];
    more.value = false;
    return response.isLogin
      ? show('尚未绑定游戏平台', '绑定后可在这里查看游戏列表。')
      : show('当前账号未登录', '登录后才能查看已授权的游戏列表。');
  }
  const data = response.data;
  games.value = append ? [...games.value, ...data.gameList] : data.gameList;
  // 使用本次响应的分页位置，重新查询时从 0 开始。
  offset = data.nextOffset;
  more.value = data.hasMore;
  if (games.value.length) show('已找到 ' + games.value.length + ' 个游戏');
  else show('游戏库暂时是空的', '绑定并授权的平台游戏会出现在这里。');
}
</script>
<template>
  <div class="workflow-lead">
    <h2>我的游戏库</h2>
    <p>看看当前账号已授权的游戏；登录、绑定或许可缺失时会说明原因。</p>
  </div>
  <div class="workflow-actions">
    <button class="workflow-button" type="button" data-task="games" :disabled="busy" @click="run(load)">
      查看我的游戏
    </button>
    <button
      class="workflow-button is-secondary"
      type="button"
      v-if="more"
      data-task="more-games"
      :disabled="busy"
      @click="run(() => load(true))"
    >
      加载更多
    </button>
  </div>
  <Output :result="result" placeholder="游戏库尚未读取">
    <div v-if="games.length" class="workflow-game-list">
      <div v-for="(game, i) in games" :key="i">
        <img v-if="game.portraitImage || game.image" :src="game.portraitImage || game.image" alt="" />
        <strong>{{ game.name || '未命名游戏' }}</strong>
      </div>
    </div>
  </Output>
</template>
