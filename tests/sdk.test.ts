// @vitest-environment jsdom
import { afterEach, expect, test, vi } from 'vitest';
import { createApp, type Component } from 'vue';
import { demos } from '../src/demos';
import { sourceFor } from '../src/source';
import Discussion from '../src/workflows/Discussion.vue';
import Companion from '../src/workflows/Companion.vue';

const sdk = vi.hoisted(() => ({
  ui: { showLoading: vi.fn(), hideLoading: vi.fn() },
  post: {
    get: vi.fn(), onChange: vi.fn(),
    comments: { list: vi.fn(), openEditor: vi.fn() },
  },
  companion: { getInfo: vi.fn(), getPreparationStatus: vi.fn(), getActiveSession: vi.fn() },
}));
vi.mock('@heybox/hb-sdk', () => ({ default: sdk }));

let dispose: () => void;
function mount(component: Component) {
  const root = document.createElement('div');
  const app = createApp(component);
  app.mount(root);
  dispose = () => app.unmount();
  return root;
}
afterEach(() => {
  dispose?.();
  vi.useRealTimers();
  vi.restoreAllMocks();
  vi.resetAllMocks();
});

const loading = demos['ui.showLoading'].run;
test('短任务不展示 Loading', async () => {
  await loading({ task: async () => 1 });
  expect(sdk.ui.showLoading).not.toHaveBeenCalled();
  expect(sdk.ui.hideLoading).not.toHaveBeenCalled();
});
test.each([true, false])('Loading 展示成功为 %s 时正确清理并保留业务错误', async (opens) => {
  vi.useFakeTimers();
  vi.spyOn(console, 'warn').mockImplementation(() => {});
  if (opens) sdk.ui.showLoading.mockResolvedValue(undefined);
  else sdk.ui.showLoading.mockRejectedValue({ code: 'REQUEST_UNSUPPORTED' });
  sdk.ui.hideLoading.mockRejectedValue({ code: 'METHOD_FORBIDDEN' });
  const task = Promise.withResolvers<void>();
  const result = loading({ task: () => task.promise });
  await vi.advanceTimersByTimeAsync(300);
  task.reject(new Error('保存失败'));
  await expect(result).rejects.toThrow('保存失败');
  expect(sdk.ui.hideLoading).toHaveBeenCalledTimes(opens ? 1 : 0);
});
test('展示的 Loading 代码来自实际运行函数', () => {
  expect(sourceFor('ui.showLoading')).toContain('setTimeout');
});

const post = (text: string) => ({
  text, content: [], author: { name: '作者' }, viewer: {}, stats: {}, canComment: true,
});
function discussion() {
  sdk.post.get.mockResolvedValue(post('初始内容'));
  sdk.post.comments.list.mockResolvedValue({ items: [] });
  sdk.post.onChange.mockResolvedValue(vi.fn());
  return mount(Discussion);
}
test('过期的刷新错误不能覆盖新帖子', async () => {
  const root = discussion();
  await vi.waitFor(() => expect(root.textContent).toContain('初始内容'));
  const notify = sdk.post.onChange.mock.calls[0][0];
  const old = Promise.withResolvers<unknown>();
  sdk.post.get.mockReturnValueOnce(old.promise).mockResolvedValue(post('最新内容'));
  notify({ changed: ['content'] });
  notify({ changed: ['content'] });
  await vi.waitFor(() => expect(root.textContent).toContain('最新内容'));
  old.reject(new Error('过期请求'));
  await new Promise(resolve => setTimeout(resolve, 0));
  expect(root.textContent).toContain('最新内容');
});
test('订阅失败后提示手动刷新，投递编辑请求不等于已打开', async () => {
  sdk.post.onChange.mockRejectedValueOnce({ code: 'METHOD_FORBIDDEN' });
  const root = discussion();
  await vi.waitFor(() => expect(root.textContent).toContain('初始内容'));
  root.querySelector<HTMLButtonElement>('[data-discussion-task="comment"]')!.click();
  await vi.waitFor(() => expect(root.textContent).toContain('手动刷新'));
  expect(root.textContent).not.toContain('编辑器已打开');
});
test('会话查询异常与尚未启动分开显示', async () => {
  sdk.companion.getInfo.mockResolvedValue({ archiveBytes: 0 });
  sdk.companion.getPreparationStatus.mockResolvedValue({ state: 'ready' });
  sdk.companion.getActiveSession.mockRejectedValue({ code: 'METHOD_FORBIDDEN' });
  const root = mount(Companion);
  await vi.waitFor(() => expect(root.textContent).toContain('无法确认程序状态'));
});

test('订阅晚于页面销毁完成时立即清理', async () => {
  const pending = Promise.withResolvers<() => void>();
  const unsubscribe = vi.fn();
  sdk.post.onChange.mockReturnValueOnce(pending.promise);
  discussion();
  await vi.waitFor(() => expect(sdk.post.onChange).toHaveBeenCalledOnce());
  dispose();
  dispose = () => {};
  pending.resolve(unsubscribe);
  await vi.waitFor(() => expect(unsubscribe).toHaveBeenCalledOnce());
});

test('查询正常返回空会话时显示尚未启动', async () => {
  sdk.companion.getInfo.mockResolvedValue({ archiveBytes: 0 });
  sdk.companion.getPreparationStatus.mockResolvedValue({ state: 'ready' });
  sdk.companion.getActiveSession.mockResolvedValue(undefined);
  const root = mount(Companion);
  await vi.waitFor(() => expect(sdk.companion.getActiveSession).toHaveBeenCalledOnce());
  expect(root.textContent).toContain('程序尚未启动');
});

test.each(Object.keys(demos))('%s 有独立的本地示例函数', (id) => {
  expect(sourceFor(id)).toMatch(/^import hbSDK from '@heybox\/hb-sdk';\n\nconst run = /);
});

test('帖子和评论把 SDK html 作为子文本交给 hb-post，刷新后同步更新', async () => {
  if (!customElements.get('hb-post')) customElements.define('hb-post', class extends HTMLElement {});
  const html = '<span data-hb-emoji="cube_流口水"></span>';
  const comment = { id: '1', author: { name: '读者' }, text: '[cube_流口水]', html, hasImages: true };
  sdk.post.get.mockResolvedValueOnce({ ...post('摘要'), html: '<p>正文</p>' });
  sdk.post.comments.list.mockResolvedValueOnce({ items: [comment] });
  const root = discussion();
  await vi.waitFor(() => expect(root.querySelectorAll('hb-post')).toHaveLength(2));
  expect(root.querySelector('.discussion-post hb-post')?.textContent).toBe('<p>正文</p>');
  const body = root.querySelector('.discussion-comment hb-post')!;
  expect(body.textContent).toBe(html);
  expect(body.childElementCount).toBe(0);
  expect(root.querySelector('.discussion-image-note')).toBeTruthy();
  sdk.post.comments.list.mockResolvedValueOnce({ items: [{ ...comment, html: '更新<br>内容' }] });
  root.querySelector<HTMLButtonElement>('[data-discussion-task="refresh"]')!.click();
  await vi.waitFor(() => expect(body.textContent).toBe('更新<br>内容'));
});

test('无 html 时保留原始文字和系统表情，不将尖括号解析为标签', async () => {
  const text = '你好 🐱 <b>测试</b>';
  sdk.post.comments.list.mockResolvedValueOnce({ items: [{ id: '1', author: {}, text, html: '' }] });
  const root = discussion();
  await vi.waitFor(() => expect(root.querySelector('.discussion-comment p')?.textContent).toBe(text));
  expect(root.querySelector('.discussion-comment b')).toBeNull();
  expect(root.querySelector('.discussion-excerpt')?.textContent).toBe('初始内容');
});
