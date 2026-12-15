<script setup lang="ts">
import { computed, ref, shallowRef, onMounted, onUnmounted } from 'vue';
import hbSDK from '@heybox/hb-sdk';
import { failure, unsupported, warnFailure } from '../sdk-errors';

const api = hbSDK.post;
const post = shallowRef<Awaited<ReturnType<typeof api.get>>>();
const comments = shallowRef<Awaited<ReturnType<typeof api.comments.list>>>();
const busy = ref(false),
  feedback = ref('');
const state = ref<{ title: string; description: string; retry: boolean }>();
// SDK 注册自定义元素并在 Shadow DOM 内解析正文。旧环境的原始文本只用 Vue 插值。
const supportsPost = !!window.customElements?.get('hb-post');
const excerpt = computed(() => {
  const body =
    post.value?.text?.trim() ||
    post.value?.content
      .filter((block) => block.type === 'text')
      .map((block) => block.text)
      .join('\n')
      .trim() ||
    '';
  return body.length > 260 ? body.slice(0, 260) + '…' : body;
});
const image = computed(() => post.value?.content.find((block) => block.type === 'image')?.image);
function dateLabel(timestamp: number | string) {
  const value = Number(timestamp);
  const date = new Date(value < 1e12 ? value * 1000 : value);
  return Number.isNaN(date.getTime())
    ? ''
    : new Intl.DateTimeFormat('zh-CN', { month: 'short', day: 'numeric' }).format(date);
}
function showState(title: string, description: string, retry = false) {
  state.value = { title, description, retry };
}
function showError(error: unknown) {
  const { code, message } = failure(error);
  if (code === 'POST_NOT_BOUND')
    showState('这里还没有讨论帖', '小程序尚未关联作者发布的公开图文帖。关联后，这里会显示真实帖子和评论。');
  else if (code === 'UNAUTHORIZED')
    showState('登录后可以参与讨论', '先登录小黑盒账号，再回来查看帖子。', true);
  else if (unsupported(code))
    showState('当前客户端暂不支持', '请更新小黑盒客户端后再试。');
  else showState('讨论暂时无法打开', message, true);
}
let disposed = false,
  subscribed = false,
  revision = 0;
let stop = () => {};
async function refresh() {
  const request = ++revision;
  // 手动刷新和社区通知会重叠。只有最新请求能提交数据或错误。
  const data = await Promise.all([api.get(), api.comments.list({ limit: 10 })]).catch((error) => {
    if (!disposed && request === revision) showError(error);
  });
  if (!data || disposed || request !== revision) return;
  const [next, page] = data;
  post.value = next;
  comments.value = page;
  state.value = undefined;
  if (subscribed) return;
  subscribed = true;
  // 订阅建立时页面可能已退出，这时立即释放新返回的监听器。
  void api
    .onChange(({ changed }) => {
      if (disposed) return;
      if (changed.includes('binding')) {
        revision++;
        showState('关联帖已变化', '请重新打开小程序查看新的讨论帖。');
      } else if (changed.some((scope) => ['content', 'stats', 'comments'].includes(scope)))
        void refresh();
    })
    .then((unsubscribe) => {
      if (disposed) unsubscribe();
      else stop = unsubscribe;
    })
    .catch((error) => {
      subscribed = false;
      warnFailure('订阅讨论更新失败', error);
      if (!disposed) feedback.value = '无法自动更新，请手动刷新评论。';
    });
}
async function perform(
  task: 'refresh' | 'more' | 'like' | 'favorite' | 'open' | 'comment' | 'reply',
  commentId?: string,
) {
  if (busy.value) return;
  busy.value = true;
  feedback.value = '';
  try {
    const item = post.value,
      current = comments.value;
    if (task === 'refresh') return await refresh();
    if (!item || !current) return;
    if (task === 'more') {
      const page = await api.comments.list({ limit: 10, cursor: current.cursor });
      if (current === comments.value) comments.value = { ...page, items: [...current.items, ...page.items] };
    } else if (task === 'like' || task === 'favorite') {
      if (task === 'like') await api.setLiked(!item.viewer.liked);
      else await api.setFavorited(!item.viewer.favorited);
      await refresh();
    } else if (task === 'open')
      await hbSDK.navigation.openAppPage({ target: 'post_detail', linkId: item.id });
    else {
      await api.comments.openEditor(commentId ? { replyToCommentId: commentId } : undefined);
      // Promise 完成只表示已投递，发布结果由 onChange 驱动刷新。
      feedback.value = subscribed
        ? '已请求打开评论编辑器。'
        : '已请求打开评论编辑器，发表后请手动刷新。';
    }
  } catch (error) {
    if (task === 'refresh') showError(error);
    else feedback.value = failure(error).message;
  } finally {
    busy.value = false;
  }
}
onMounted(() => perform('refresh'));
onUnmounted(() => {
  disposed = true;
  stop();
});
</script>
<template>
  <div class="workflow-lead">
    <h2>作品讨论区</h2>
    <p>查看真实的关联帖和评论，互动会同步到小黑盒社区。</p>
  </div>
  <div data-discussion aria-live="polite">
    <div v-if="state" class="discussion-state">
      <strong>{{ state.title }}</strong>
      <p>{{ state.description }}</p>
      <button
        v-if="state.retry"
        :disabled="busy"
        class="workflow-button is-secondary"
        data-discussion-task="refresh"
        @click="perform('refresh')"
      >
        重新加载
      </button>
    </div>
    <template v-else-if="post && comments">
      <article class="discussion-post">
        <div class="discussion-author">
          <img v-if="post.author.avatar" :src="post.author.avatar" alt="" />
          <span>
            <strong>{{ post.author.name }}</strong>
            <small>{{ dateLabel(post.createdAt) }}</small>
          </span>
        </div>
        <h2>{{ post.title || '关联帖子' }}</h2>
        <hb-post v-if="supportsPost && post.html" class="discussion-body">{{ post.html }}</hb-post>
        <template v-else>
          <p v-if="excerpt" class="discussion-excerpt">{{ excerpt }}</p>
          <img v-if="image" class="discussion-image" :src="image.url" alt="帖子配图" />
        </template>
        <button class="discussion-open" data-discussion-task="open" @click="perform('open')">
          在社区查看全文 ↗
        </button>
        <div class="discussion-actions">
          <button
            :disabled="busy"
            data-discussion-task="like"
            :aria-pressed="post.viewer.liked"
            @click="perform('like')"
          >
            {{ post.viewer.liked ? '已点赞' : '点赞' }} · {{ post.stats.likes }}
          </button>
          <button
            :disabled="busy"
            data-discussion-task="favorite"
            :aria-pressed="post.viewer.favorited"
            @click="perform('favorite')"
          >
            {{ post.viewer.favorited ? '已收藏' : '收藏' }} · {{ post.stats.favorites }}
          </button>
        </div>
      </article>
      <section class="discussion-comments">
        <div class="discussion-comments-head">
          <strong>评论 · {{ post.stats.comments }}</strong>
          <button data-discussion-task="refresh" @click="perform('refresh')">刷新</button>
        </div>
        <article v-for="comment in comments.items" :key="comment.id" class="discussion-comment">
          <div>
            <strong>{{ comment.author.name }}</strong>
            <small>{{ dateLabel(comment.createdAt) }}</small>
          </div>
          <hb-post v-if="supportsPost && comment.html" class="discussion-body">{{ comment.html }}</hb-post>
          <p v-else-if="comment.text">{{ comment.text }}</p>
          <span v-if="comment.hasImages" class="discussion-image-note">含图片</span>
          <button
            data-discussion-task="reply"
            :data-comment-id="comment.id"
            @click="perform('reply', comment.id)"
          >
            回复
          </button>
        </article>
        <p v-if="!comments.items.length" class="discussion-no-comments">还没有评论，来留下第一条吧。</p>
        <button
          v-if="comments.hasMore"
          class="discussion-more"
          data-discussion-task="more"
          @click="perform('more')"
        >
          查看更多评论
        </button>
        <button
          v-if="post.canComment"
          class="workflow-button discussion-compose"
          data-discussion-task="comment"
          @click="perform('comment')"
        >
          写评论
        </button>
      </section>
      <p class="discussion-feedback" role="status">{{ feedback }}</p>
    </template>
    <p v-else class="workflow-placeholder">正在打开讨论…</p>
  </div>
</template>
