<script setup lang="ts">
import { ref } from 'vue';
import { useTask } from './task';
import { demos } from '../demos';
import hbSDK from '@heybox/hb-sdk';
import Output from './Output.vue';
import icon from '../../assets/icon.png';

const desktop = document.documentElement.hasAttribute('data-desktop');

const { busy, result, show, run } = useTask();
const title = ref('一起看看这个小程序'),
  desc = ref('我发现了一个有趣的小程序，分享给你');
const preview = ref<HTMLElement>();
const origin = demos['share.getExtra'].run();
const source = ref('正在查看本次打开方式…');
origin
  .then((extra) => (source.value = extra == null ? '本次从小程序直接打开' : '本次从分享链接打开'))
  .catch(() => (source.value = '暂时无法读取打开方式'));
async function share() {
  await demos['share.showShareMenu'].run({ title: title.value.trim(), desc: desc.value.trim() });
  show('已请求打开分享面板', '是否完成分享由你在客户端确认。');
}
async function screenshot() {
  // 截图元素内的 .share-watermark-space 为宿主品牌水印预留 58px（至少 57px）。
  await hbSDK.share.screenshotElement({ element: preview.value!, delay: 100, watermarkTheme: 'light' });
  show('已请求打开图片分享', '是否完成分享由你在客户端确认。');
}
async function copy() {
  await demos['share.copyLink'].run();
  show('邀请链接已复制', '现在可以发送给朋友。');
}
</script>
<template>
  <div class="workflow-lead">
    <h2>做一张邀请卡</h2>
    <p>改好文字后，卡片会立即更新。</p>
  </div>
  <div class="invite-editor">
    <div class="invite-card">
      <span>编辑卡片</span>
      <label class="workflow-field">
        <span>标题</span>
        <input name="title" v-model="title" />
      </label>
      <label class="workflow-field">
        <span>介绍</span>
        <textarea v-if="desktop" name="desc" rows="3" v-model="desc" />
        <input v-else name="desc" v-model="desc" />
      </label>
    </div>
    <div class="share-preview-card" ref="preview" data-share-preview>
      <span><img v-if="desktop" :src="icon" alt="" width="20" height="20" />小黑盒小程序</span>
      <strong data-preview-title>{{ title.trim() || '一起看看这个小程序' }}</strong>
      <p data-preview-desc>{{ desc.trim() || '分享一张来自小黑盒的邀请卡' }}</p>
      <div class="share-watermark-space" aria-hidden="true"></div>
    </div>
  </div>
  <div class="workflow-actions">
    <button
      class="workflow-button"
      type="button"
      data-task="screenshot"
      :disabled="busy"
      @click="run(screenshot)"
    >
      分享卡片图片
    </button>
    <button
      class="workflow-button is-secondary"
      type="button"
      data-task="share"
      :disabled="busy"
      @click="run(share)"
    >
      分享小程序
    </button>
    <button
      class="workflow-button is-secondary"
      type="button"
      data-task="link"
      :disabled="busy"
      @click="run(copy)"
    >
      复制邀请链接
    </button>
  </div>
  <Output :result="result" placeholder="卡片准备好了，可以选择分享方式"></Output>
  <div class="workflow-origin" data-origin>{{ source }}</div>
</template>
