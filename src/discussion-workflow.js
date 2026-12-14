import { escapeHtml } from './html.js';
import hbSDK from '@heybox/hb-sdk';


const dateLabel = (timestamp) => {
  const value = Number(timestamp);
  const date = new Date(value < 1e12 ? value * 1000 : value);
  return Number.isNaN(date.getTime()) ? '' : new Intl.DateTimeFormat('zh-CN', { month: 'short', day: 'numeric' }).format(date);
};

export function mountDiscussion(workflow) {
  const output = workflow.querySelector('[data-discussion]');
  let post;
  let comments = [];
  let cursor = '';
  let hasMore = false;
  let busy = false;
  let disposed = false;
  let stopChange = () => {};
  let subscribed = false;

  const showState = (title, description, retry = false) => {
    output.innerHTML = `<div class="discussion-state"><strong>${escapeHtml(title)}</strong><p>${escapeHtml(description)}</p>${retry ? '<button class="workflow-button is-secondary" type="button" data-discussion-task="refresh">重新加载</button>' : ''}</div>`;
  };
  const showError = (error) => {
    if (error?.code === 'POST_NOT_BOUND') {
      showState('这里还没有讨论帖', '小程序尚未关联作者发布的公开图文帖。关联后，这里会显示真实帖子和评论。');
    } else if (error?.code === 'UNAUTHORIZED') {
      showState('登录后可以参与讨论', '先登录小黑盒账号，再回来查看帖子。', true);
    } else if (error?.code === 'METHOD_FORBIDDEN' || error?.code === 'REQUEST_UNSUPPORTED') {
      showState('当前客户端暂不支持', '请更新小黑盒客户端后再试。');
    } else {
      showState('讨论暂时无法打开', error?.message || '请稍后再试。', true);
    }
  };

  const render = () => {
    if (!post || disposed) return;
    const body = post.text?.trim() || post.content?.filter((block) => block.type === 'text').map((block) => block.text).join('\n').trim() || '';
    const preview = body.length > 260 ? `${body.slice(0, 260)}…` : body;
    const image = post.content?.find((block) => block.type === 'image')?.image;
    output.innerHTML = `<article class="discussion-post"><div class="discussion-author">${post.author.avatar ? `<img src="${escapeHtml(post.author.avatar)}" alt="" />` : ''}<span><strong>${escapeHtml(post.author.name)}</strong><small>${escapeHtml(dateLabel(post.createdAt))}</small></span></div><h2>${escapeHtml(post.title || '关联帖子')}</h2>${preview ? `<p class="discussion-excerpt">${escapeHtml(preview)}</p>` : ''}${image ? `<img class="discussion-image" src="${escapeHtml(image.url)}" alt="帖子配图" />` : ''}<button class="discussion-open" type="button" data-discussion-task="open">在社区查看全文 ↗</button><div class="discussion-actions"><button type="button" data-discussion-task="like" aria-pressed="${post.viewer.liked}">${post.viewer.liked ? '已点赞' : '点赞'} · ${escapeHtml(post.stats.likes)}</button><button type="button" data-discussion-task="favorite" aria-pressed="${post.viewer.favorited}">${post.viewer.favorited ? '已收藏' : '收藏'} · ${escapeHtml(post.stats.favorites)}</button></div></article><section class="discussion-comments"><div class="discussion-comments-head"><strong>评论 · ${escapeHtml(post.stats.comments)}</strong><button type="button" data-discussion-task="refresh">刷新</button></div>${comments.length ? comments.map((comment) => `<article class="discussion-comment"><div><strong>${escapeHtml(comment.author.name)}</strong><small>${escapeHtml(dateLabel(comment.createdAt))}</small></div><p>${escapeHtml(comment.text)}${comment.hasImages ? '<span class="discussion-image-note"> · 含图片</span>' : ''}</p><button type="button" data-discussion-task="reply" data-comment-id="${escapeHtml(comment.id)}">回复</button></article>`).join('') : '<p class="discussion-no-comments">还没有评论，来留下第一条吧。</p>'}${hasMore ? '<button class="discussion-more" type="button" data-discussion-task="more">查看更多评论</button>' : ''}${post.canComment ? '<button class="workflow-button discussion-compose" type="button" data-discussion-task="comment">写评论</button>' : ''}</section><p class="discussion-feedback" role="status" aria-live="polite"></p>`;
  };

  const refresh = async () => {
    const [nextPost, page] = await Promise.all([hbSDK.post.get(), hbSDK.post.comments.list({ limit: 10 })]);
    if (disposed) return;
    post = nextPost;
    comments = page.items;
    cursor = page.cursor;
    hasMore = page.hasMore;
    render();
    if (!subscribed) {
      subscribed = true;
      void hbSDK.post.onChange(({ changed }) => {
        if (changed.includes('binding')) showState('关联帖已变化', '请重新打开小程序查看新的讨论帖。');
        else if (changed.some((scope) => ['content', 'stats', 'comments'].includes(scope))) void refresh().catch(showError);
      }).then((unsubscribe) => { if (disposed) unsubscribe(); else stopChange = unsubscribe; }).catch(() => { subscribed = false; });
    }
  };

  workflow.addEventListener('click', async (event) => {
    const trigger = event.target.closest('[data-discussion-task]');
    if (!trigger || busy) return;
    const task = trigger.dataset.discussionTask;
    busy = true;
    trigger.disabled = true;
    try {
      if (task === 'refresh') await refresh();
      else if (task === 'more') {
        const page = await hbSDK.post.comments.list({ limit: 10, cursor });
        comments = [...comments, ...page.items];
        cursor = page.cursor;
        hasMore = page.hasMore;
        render();
      } else if (task === 'like') {
        await hbSDK.post.setLiked(!post.viewer.liked);
        await refresh();
      } else if (task === 'favorite') {
        await hbSDK.post.setFavorited(!post.viewer.favorited);
        await refresh();
      } else if (task === 'open') {
        await hbSDK.navigation.openAppPage({ target: 'post_detail', linkId: post.id });
      } else if (task === 'comment' || task === 'reply') {
        await hbSDK.post.comments.openEditor(task === 'reply' ? { replyToCommentId: trigger.dataset.commentId } : undefined);
        const status = output.querySelector('.discussion-feedback');
        if (status) status.textContent = '评论编辑器已打开；发表后评论区会刷新。';
      }
    } catch (error) {
      if (task === 'refresh') showError(error);
      else {
        const status = output.querySelector('.discussion-feedback');
        if (status) status.textContent = error?.message || '操作没能完成，请刷新后再试。';
      }
    } finally {
      busy = false;
      if (trigger.isConnected) trigger.disabled = false;
    }
  });

  void refresh().catch(showError);
  return () => { disposed = true; stopChange(); };
}
