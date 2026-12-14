import { escapeHtml } from './html.js';
import hbSDK, { AuthorFollowStatus } from '@heybox/hb-sdk';
import { demos } from './demos.js';
import { presentResult } from './result-presenter.js';
import { mountDiscussion } from './discussion-workflow.js';
import { pcWorkflowMarkup, mountPcWorkflow } from './pc-workflows.js';


const button = (task, label, secondary = false) => `<button class="workflow-button${secondary ? ' is-secondary' : ''}" type="button" data-task="${task}">${label}</button>`;
const field = (name, label, value, multiline = false) => `<label class="workflow-field"><span>${label}</span>${multiline ? `<textarea name="${name}" rows="3">${escapeHtml(value)}</textarea>` : `<input name="${name}" value="${escapeHtml(value)}" />`}</label>`;

const views = {
  environment: `<div class="workflow-lead"><h2>这台设备的运行空间</h2></div><div class="workflow-display" data-output aria-live="polite"><p class="workflow-placeholder">正在读取运行环境…</p></div><div class="workflow-actions">${button('environment', '刷新设备信息', true)}</div>`,
  feedback: `<div class="workflow-lead"><h2>写一张卡片</h2></div>${field('message', '内容', '我的第一张小黑盒卡片')}<div class="workflow-actions">${button('feedback', '保存这张卡片')}${button('copy', '复制卡片文字', true)}</div><div class="workflow-display" data-output aria-live="polite"><p class="workflow-placeholder">卡片尚未保存</p></div><div class="workflow-divider"></div><div class="workflow-row"><div><strong>导航栏外观</strong><small>切换明暗，观察顶部按钮与状态栏</small></div><button class="workflow-toggle" type="button" data-task="navigation-style">切换深色导航栏</button></div>`,
  user: `<div class="workflow-lead"><h2>我的游戏库</h2><p>看看当前账号已授权的游戏；登录、绑定或许可缺失时会说明原因。</p></div><div class="workflow-actions">${button('games', '查看我的游戏')}${button('more-games', '加载更多', true)}</div><div class="workflow-display" data-output aria-live="polite"><p class="workflow-placeholder">游戏库尚未读取</p></div>`,
  author: `<div class="workflow-lead"><h2>我与作者的关系</h2></div><div class="workflow-display" data-output aria-live="polite"><p class="workflow-placeholder">正在读取关注状态…</p></div><div class="workflow-actions">${button('follow-author', '关注作者')}${button('follow', '刷新关注状态', true)}</div>`,
  sharing: `<div class="workflow-lead"><h2>做一张邀请卡</h2><p>改好文字后，卡片会立即更新。</p></div><div class="invite-card"><span>编辑卡片</span>${field('title', '标题', '一起看看这个小程序')}${field('desc', '介绍', '我发现了一个有趣的小程序，分享给你')}</div><div class="share-preview-card" data-share-preview><span>小黑盒小程序</span><strong data-preview-title></strong><p data-preview-desc></p><div class="share-watermark-space" aria-hidden="true"></div></div><div class="workflow-actions">${button('screenshot', '分享卡片图片')}${button('share', '分享小程序', true)}${button('link', '复制邀请链接', true)}</div><div class="workflow-display" data-output aria-live="polite"><p class="workflow-placeholder">卡片准备好了，可以选择分享方式</p></div><div class="workflow-origin" data-origin>正在查看本次打开方式…</div>`,
  discussion: `<div class="workflow-lead"><h2>作品讨论区</h2><p>查看真实的关联帖和评论，互动会同步到小黑盒社区。</p></div><div data-discussion aria-live="polite"><p class="workflow-placeholder">正在打开讨论…</p></div>`,
  'game-save': `<div class="workflow-lead"><h2>《黑神话：悟空》的云存档</h2><p>看看当前 Steam 账号已有的存档和文件。读取不会触发同步。</p></div><div class="workflow-actions">${button('game-save-read', '查看我的存档')}</div><div class="workflow-display" data-output aria-live="polite"><p class="workflow-placeholder">点击后读取当前账号的真实存档</p></div>`,
  'local-data': `<div class="workflow-lead"><h2>记住我的阅读偏好</h2><p>只保存在这台设备上。</p></div><label class="workflow-field"><span>阅读模式</span><select name="mode"><option value="深色">深色</option><option value="浅色">浅色</option><option value="跟随系统">跟随系统</option></select></label><div class="workflow-actions">${button('local-save', '保存偏好')}${button('local-read', '读取已存偏好', true)}</div><div class="workflow-display" data-output aria-live="polite"><p class="workflow-placeholder">尚未读取本机偏好</p></div>`,
  'cloud-data': `<div class="workflow-lead"><h2>一条随账号保存的便签</h2><p>换设备登录同一账号，也能读回这条便签。</p></div>${field('note', '便签内容', '下次打开小程序时继续看这里', true)}<div class="workflow-actions">${button('cloud-save', '保存便签')}${button('cloud-read', '读回便签', true)}${button('cloud-delete-ask', '删除便签', true)}</div><div class="workflow-delete-confirm" data-delete-confirm hidden><p>确定删除账号里的这条便签吗？</p><div class="workflow-actions">${button('cloud-delete', '确认删除')}${button('cloud-delete-cancel', '保留便签', true)}</div></div><div class="workflow-display" data-output aria-live="polite"><p class="workflow-placeholder">云端便签尚未读取</p></div><details class="workflow-extra"><summary>查看账号里的其他云端记录</summary><div class="workflow-actions">${button('cloud-keys', '查看记录')}</div><div data-keys-output></div></details>`,
  'file-note': `<div class="workflow-lead"><h2>一份可以带走的笔记</h2><p>先写在小程序里，也可以从设备导入或导出文本文件。文件操作需在支持的手机或 PC 客户端体验。</p></div>${field('file-note', '笔记内容', '今天记下一个想法。', true)}<div class="workflow-actions">${button('file-save', '保存到小程序')}${button('file-import', '从设备导入', true)}${button('file-export', '保存到设备', true)}</div><div class="workflow-display" data-output aria-live="polite"><p class="workflow-placeholder">笔记还没有保存</p></div>`,
  connection: `<div class="workflow-lead"><h2>小程序连接状态</h2></div><div class="workflow-display" data-output aria-live="polite"><p class="workflow-placeholder">正在检查连接…</p></div>`,
};

export function workflowMarkup(id) {
  return `<section class="workflow"><div class="workflow-kicker">亲手体验</div>${views[id] || pcWorkflowMarkup(id)}</section>`;
}

export function mountWorkflow(page, id) {
  const workflow = page.querySelector('.workflow');
  if (!workflow) return () => {};
  if (id === 'discussion') return mountDiscussion(workflow);
  if (id === 'companion' || id === 'workspace-card') return mountPcWorkflow(page, id);
  const output = workflow.querySelector('[data-output]');
  const setOutput = (html, error = false) => {
    output.classList.toggle('is-error', error);
    output.innerHTML = html;
  };
  const note = (title, description = '') => `<strong class="workflow-result-heading">${escapeHtml(title)}</strong>${description ? `<p>${escapeHtml(description)}</p>` : ''}`;
  const friendlyErrors = {
    UNAUTHORIZED: '先登录小黑盒账号，再回来试一次。',
    HEYBOX_APP_LOGIN_REQUIRED: '登录状态已变化，请重新登录后再试。',
    PERMISSION_NOT_IN_SNAPSHOT: '当前小程序还没有声明这项能力。',
    PERMISSION_DENIED: '这项能力尚未授权或未开放。',
    METHOD_FORBIDDEN: '当前客户端暂未开放这项能力。',
    METHOD_NOT_FOUND: '当前客户端版本暂不支持这项能力。',
    USER_GESTURE_REQUIRED: '请直接点击操作按钮后再试。',
  };
  const errorNote = (error) => note('暂时没能完成', friendlyErrors[error?.code] || error?.message || '请稍后再试。');
  const call = (apiId, input = {}) => demos[apiId].run(input);
  const busy = new Set();
  let saveAction;
  const showSaves = (result) => {
    saveAction = undefined;
    if (!result) { setOutput(note('已取消操作', '存档没有被读取。')); return; }
    if (result.status === 'blocked') {
      saveAction = result.action;
      const reason = result.message || '当前账号还不具备读取条件。';
      setOutput(`${note('还不能查看存档', reason)}${saveAction ? `<button class="workflow-button" type="button" data-task="game-save-action">${escapeHtml(saveAction.label || '继续')}</button>` : ''}`);
      return;
    }
    if (result.status === 'empty' || !result.data?.length) {
      setOutput(note('还没有可查看的云存档', result.message || '当前 Steam 账号没有这款游戏的存档文件。'));
      return;
    }
    const saves = result.data;
    const formatDate = (value) => {
      const date = new Date(value);
      return Number.isNaN(date.getTime()) ? '时间未知' : new Intl.DateTimeFormat('zh-CN', { year: 'numeric', month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' }).format(date);
    };
    setOutput(`${note(`找到 ${saves.length} 份云存档`)}<div class="workflow-save-list">${saves.slice(0, 5).map((save) => `<div class="workflow-save-item"><strong>${escapeHtml(formatDate(save.createdAt))}</strong><small>${escapeHtml(save.files?.length || 0)} 个文件</small>${save.files?.length ? `<ul>${save.files.slice(0, 3).map((file) => `<li><span>${escapeHtml(file.name)}</span><small>${escapeHtml((file.sizeBytes / 1024 / 1024).toFixed(1))} MB</small></li>`).join('')}${save.files.length > 3 ? `<li>另有 ${escapeHtml(save.files.length - 3)} 个文件</li>` : ''}</ul>` : ''}</div>`).join('')}</div>${saves.length > 5 ? `<p>仅显示最近的 5 份存档，共 ${escapeHtml(saves.length)} 份。</p>` : ''}`);
  };
  if (id === 'user') workflow.querySelector('[data-task="more-games"]').hidden = true;
  if (id === 'author') workflow.querySelector('[data-task="follow-author"]').hidden = true;
  if (id === 'sharing') {
    const updatePreview = () => {
      workflow.querySelector('[data-preview-title]').textContent = workflow.querySelector('[name="title"]').value.trim() || '一起看看这个小程序';
      workflow.querySelector('[data-preview-desc]').textContent = workflow.querySelector('[name="desc"]').value.trim() || '分享一张来自小黑盒的邀请卡';
    };
    workflow.addEventListener('input', updatePreview);
    updatePreview();
  }
  let gameItems = [];
  let nextGameOffset = 0;
  const handle = async (task, trigger) => {
    const get = (name) => workflow.querySelector(`[name="${name}"]`)?.value?.trim() || '';
    if (task === 'environment') {
      const info = await call('environment.getInfo');
      let cache;
      try { cache = await call('environment.getInfoSync'); } catch { /* A cache is optional before handshake. */ }
      const windowInfo = await call('viewport.getWindowInfo');
      const platform = ({ ios: 'iOS', android: 'Android', ohos: '鸿蒙', windows: 'Windows', macos: 'macOS' })[info?.operatingSystem?.name] || info?.operatingSystem?.name || '未知平台';
      const mode = ({ development: '开发', preview: '预览', production: '正式' })[info?.runtime?.mode] || info?.runtime?.mode || '未知';
      const cacheDiffers = cache && (cache.operatingSystem?.name !== info?.operatingSystem?.name || cache.runtime?.mode !== info?.runtime?.mode);
      setOutput(`${note(`${platform} · ${mode}环境`)}<div class="workflow-facts"><div><span>窗口</span><strong>${escapeHtml(windowInfo?.windowWidth ?? '—')} × ${escapeHtml(windowInfo?.windowHeight ?? '—')}</strong></div><div><span>顶部安全距离</span><strong>${escapeHtml(windowInfo?.statusBarHeight ?? '—')} px</strong></div><div><span>宿主版本</span><strong>${escapeHtml(info?.host?.appVersion ?? '未提供')}</strong></div></div>${cacheDiffers ? '<p class="workflow-warning">缓存与当前环境不一致，请刷新后再判断设备适配。</p>' : ''}`);
      return;
    }
    if (task === 'feedback') {
      const message = get('message');
      if (!message) throw new Error('先填写卡片内容');
      await call('ui.showLoading', { task: () => call('storage.setStorage', { key: 'example_feedback_card', data: JSON.stringify({ message }) }) });
      await call('ui.showToast', { message: '卡片已保存', status: 'success' });
      try { await call('device.vibrate', { intensity: 'light' }); } catch { /* Desktop hosts may not vibrate. */ }
      setOutput(note('卡片已保存', message));
      return;
    }
    if (task === 'copy') {
      const message = get('message');
      if (!message) throw new Error('先填写卡片内容');
      await call('device.setClipboard', { text: message });
      setOutput(note('卡片文字已复制', '现在可以粘贴到聊天或笔记中。'));
      return;
    }
    if (task === 'navigation-style') {
      const light = trigger.dataset.light !== 'true';
      await call('viewport.setNavigationBarStyle', { foregroundStyle: light ? 'light' : 'dark' });
      trigger.dataset.light = String(light);
      page.querySelector('.mini-nav').classList.toggle('is-dark', light);
      trigger.textContent = light ? '切换浅色导航栏' : '切换深色导航栏';
      return;
    }
    if (task === 'games' || task === 'more-games') {
      const result = await call('user.getGameList', { offset: task === 'games' ? 0 : nextGameOffset });
      if (!result?.isLogin || !result?.isBound) {
        const presentation = presentResult('user.getGameList', result);
        setOutput(note(presentation.summary) + presentation.html);
        return;
      }
      gameItems = task === 'games' ? result.data.gameList : [...gameItems, ...result.data.gameList];
      nextGameOffset = result.data.nextOffset;
      workflow.querySelector('[data-task="more-games"]').hidden = !result.data.hasMore;
      setOutput(gameItems.length ? `${note(`已找到 ${gameItems.length} 个游戏`)}<div class="workflow-game-list">${gameItems.slice(0, 30).map((game) => `<div>${game.portraitImage || game.image ? `<img src="${escapeHtml(game.portraitImage || game.image)}" alt="" />` : ''}<strong>${escapeHtml(game.name || game.title || '未命名游戏')}</strong></div>`).join('')}</div>` : note('游戏库暂时是空的', '绑定并授权的平台游戏会出现在这里。'));
      return;
    }
    if (task === 'game-save-read') {
      showSaves(await hbSDK.user.games.get('black_myth_wukong').saves.list());
      return;
    }
    if (task === 'game-save-action') {
      if (!saveAction) return;
      const action = saveAction;
      saveAction = undefined;
      showSaves(await action.resolve());
      return;
    }
    if (task === 'follow') {
      const result = await call('user.getFollowStatus');
      const presentation = presentResult('user.getFollowStatus', result);
      setOutput(note(presentation.summary));
      workflow.querySelector('[data-task="follow-author"]').hidden = result !== AuthorFollowStatus.NotFollowing;
      return;
    }
    if (task === 'follow-author') {
      const result = await call('user.requestFollowAuthor');
      const presentation = presentResult('user.getFollowStatus', result);
      setOutput(note(presentation.summary));
      workflow.querySelector('[data-task="follow-author"]').hidden = true;
      return;
    }
    if (task === 'share') {
      await call('share.showShareMenu', { title: get('title'), desc: get('desc') });
      setOutput(note('已请求打开分享面板', '是否完成分享由你在客户端确认。'));
      return;
    }
    if (task === 'screenshot') {
      await hbSDK.share.screenshotElement({ element: workflow.querySelector('[data-share-preview]'), delay: 100, watermarkTheme: 'light' });
      setOutput(note('已请求打开图片分享', '是否完成分享由你在客户端确认。'));
      return;
    }
    if (task === 'link') {
      await call('share.copyLink');
      setOutput(note('邀请链接已复制', '现在可以发送给朋友。'));
      return;
    }
    if (task === 'local-save' || task === 'local-read') {
      const key = 'example_reading_mode';
      if (task === 'local-save') await call('storage.setStorage', { key, data: JSON.stringify({ mode: get('mode') }) });
      const result = await call('storage.getStorage', { key });
      const mode = result?.data?.mode;
      if (mode && [...workflow.querySelector('[name="mode"]').options].some((option) => option.value === mode)) workflow.querySelector('[name="mode"]').value = mode;
      setOutput(mode ? note(task === 'local-save' ? '已保存并读回偏好' : '已读回本机偏好', `当前阅读模式：${mode}`) : note('还没有保存偏好', '先选择阅读模式并保存。'));
      return;
    }
    if (task === 'file-save') {
      const value = get('file-note');
      if (!value) throw new Error('先写一点笔记内容');
      const file = hbSDK.files.sandbox.file('example-note.txt');
      await file.writeText(value);
      const saved = await file.readText();
      const stat = await file.stat();
      setOutput(note('已保存到小程序', `${file.name} · ${stat.size} 字节。已读回 ${saved.length} 个字符。`));
      return;
    }
    if (task === 'file-import') {
      const [file] = await hbSDK.files.pickFiles({ mode: 'read', accept: ['.txt'] });
      const value = await file.readText();
      workflow.querySelector('[name="file-note"]').value = value;
      setOutput(note('已从设备导入', `${file.name} · ${value.length} 个字符。可继续编辑后保存。`));
      return;
    }
    if (task === 'file-export') {
      const file = await hbSDK.files.saveFile({ suggestedName: '小黑盒笔记.txt' });
      await file.writeText(get('file-note'));
      setOutput(note('笔记已保存到设备', file.name));
      return;
    }
    if (task === 'cloud-delete-ask') {
      workflow.querySelector('[data-delete-confirm]').hidden = false;
      return;
    }
    if (task === 'cloud-delete-cancel') {
      workflow.querySelector('[data-delete-confirm]').hidden = true;
      return;
    }
    if (task === 'cloud-delete') {
      await hbSDK.cloud.storage.removeItem('example_note');
      const value = await hbSDK.cloud.storage.getStorage('example_note');
      if (value != null) throw new Error('删除后仍读到了便签，请稍后再试');
      workflow.querySelector('[data-delete-confirm]').hidden = true;
      workflow.querySelector('[name="note"]').value = '';
      setOutput(note('云端便签已删除', '账号里已没有这条示例便签。'));
      return;
    }
    if (task === 'cloud-save' || task === 'cloud-read') {
      const key = 'example_note';
      if (task === 'cloud-save') {
        const value = get('note');
        if (!value) throw new Error('先写一句便签内容');
        await call('cloud.storage.setStorage', { key, value });
      }
      const value = await call('cloud.storage.getStorage', { key });
      if (task === 'cloud-read' && value != null) workflow.querySelector('[name="note"]').value = value;
      setOutput(value == null ? note('云端还没有便签', '写一句话并保存后，就能从这里读回。') : note(task === 'cloud-save' ? '已保存并读回云端便签' : '已读回云端便签', value));
      return;
    }
    if (task === 'cloud-keys') {
      const keys = await call('cloud.storage.getKeys');
      workflow.querySelector('[data-keys-output]').innerHTML = note(keys?.length ? `账号里有 ${keys.length} 条记录` : '还没有云端记录', keys?.includes('example_note') ? '这份示例便签已保存在云端。' : '');
      return;
    }
  };
  workflow.addEventListener('click', async (event) => {
    const trigger = event.target.closest('[data-task]');
    if (!trigger || busy.has(trigger.dataset.task)) return;
    const task = trigger.dataset.task;
    busy.add(task);
    trigger.disabled = true;
    try { await handle(task, trigger); }
    catch (error) {
      if (task === 'follow-author' && error?.code === 'FOLLOW_CANCELLED') setOutput(note('已取消关注操作', '关注状态没有改变。'));
      else if (error?.code === 'FILE_PICKER_CANCELLED') setOutput(note('已取消文件选择', '笔记内容没有改变。'));
      else if (task.startsWith('file-') && (['METHOD_FORBIDDEN', 'METHOD_NOT_FOUND'].includes(error?.code) || /暂未开放|暂不支持|not supported|forbidden/i.test(error?.message || ''))) setOutput(note('当前预览不支持文件操作', '请在支持的手机或 PC 客户端体验这一页。'), true);
      else setOutput(errorNote(error), true);
    } finally { trigger.disabled = false; busy.delete(task); }
  });
  if (id === 'environment' || id === 'author' || id === 'local-data') {
    const task = id === 'author' ? 'follow' : id === 'local-data' ? 'local-read' : 'environment';
    void handle(task).catch((error) => setOutput(errorNote(error), true));
  }
  if (id === 'sharing') {
    void (async () => {
      try {
        const extra = await call('share.getExtra');
        workflow.querySelector('[data-origin]').textContent = extra == null ? '本次从小程序直接打开' : '本次从分享链接打开';
      } catch { workflow.querySelector('[data-origin]').textContent = '暂时无法读取打开方式'; }
    })();
  }
  let stopConnection = () => {};
  if (id === 'connection') {
    const initial = hbSDK.getHandshakeState();
    const showState = (state) => {
      const presentation = presentResult('getHandshakeState', state);
      setOutput(note(presentation.summary) + presentation.html, state.status === 'failed');
    };
    showState(initial);
    stopConnection = demos.onHandshakeStateChange.run(showState);
  }
  return () => {
    stopConnection();
    if (id === 'feedback') void hbSDK.viewport.setNavigationBarStyle({ foregroundStyle: window.matchMedia('(prefers-color-scheme: dark)').matches ? 'light' : 'dark' }).catch(() => {});
  };
}
