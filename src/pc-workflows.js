import { escapeHtml } from './html.js';
import hbSDK from '@heybox/hb-sdk';

const CARD_ID = 'wukong-note';
const GAME_ID = '2358720';
const NOTE_KEY = 'example_wukong_workspace_note';
const COMPANION_ALIAS = 'runner';

const button = (task, title, secondary = false) => `<button class="workflow-button${secondary ? ' is-secondary' : ''}" type="button" data-pc-task="${task}">${title}</button>`;
const message = (title, detail = '') => `<strong class="workflow-result-heading">${escapeHtml(title)}</strong>${detail ? `<p>${escapeHtml(detail)}</p>` : ''}`;

export function pcWorkflowMarkup(id) {
  if (id === 'companion') return `<div class="workflow-lead"><h2>让桌面程序处理一段文字</h2><p>先准备并启动随小程序打包的文字统计助手，再把文字交给它计算。准备和启动需要分别确认。</p></div>
    <div class="pc-step"><span class="pc-step-number">01</span><div><strong>准备辅助程序</strong><small data-pc-preparation>正在读取客户端状态…</small></div></div>
    <div class="workflow-actions">${button('prepare', '准备程序')}${button('cancel', '取消准备', true)}${button('inspect', '刷新状态', true)}</div>
    <div class="pc-progress" data-pc-progress hidden><span></span></div>
    <div class="pc-step"><span class="pc-step-number">02</span><div><strong>启动与使用</strong><small data-pc-session>程序尚未启动</small></div></div>
    <div class="workflow-actions">${button('launch', '启动程序')}${button('stop', '结束程序', true)}</div>
    <label class="workflow-field"><span>交给桌面程序统计的文字</span><textarea name="pc-text" rows="4">今天又发现一条游戏里的线索。\n记在这里，稍后继续。</textarea></label>
    <div class="workflow-actions">${button('analyze', '统计这段文字')}</div>
    <div class="workflow-display" data-pc-result aria-live="polite">${message('等待连接桌面程序')}</div>
    <p class="workflow-hint">浏览器预览只用于检查页面流程；真实准备、启动和计算需在支持的 PC 客户端验收。</p>`;
  if (id === 'workspace-card') return `<div class="workflow-lead"><h2>把一条备忘放进游戏工作区</h2><p>在小程序里写一条《黑神话：悟空》备忘，保存后请求卡片更新。卡片会出现在这台电脑的游戏工作区。</p></div>
    <div class="pc-note-preview"><span>悟空备忘 · 工作区卡片</span><strong data-card-preview>还没有备忘</strong><small>这台设备上的内容</small></div>
    <label class="workflow-field"><span>想放在卡片上的备忘</span><textarea name="card-note" rows="3" maxlength="48" placeholder="例如：下一次去找隐藏的支线" disabled></textarea></label>
    <div class="workflow-actions">${button('save-note', '保存并请求刷新')}${button('add-card', '添加到工作区', true)}${button('check-card', '查看卡片状态', true)}</div>
    <div class="workflow-display" data-pc-result aria-live="polite">${message('正在读取这台设备的备忘')}</div>
    <div class="workflow-origin" data-card-launch>这次从小程序直接打开</div>
    <p class="workflow-hint">浏览器预览不会渲染 PC 工作区卡片。添加与刷新需要支持此能力的客户端和平台批准。</p>`;
  return '';
}

export function mountPcWorkflow(page, id) {
  return id === 'companion' ? mountCompanion(page) : mountWorkspaceCard(page);
}

function mountCompanion(page) {
  const root = page.querySelector('.workflow');
  const output = root.querySelector('[data-pc-result]');
  const prep = root.querySelector('[data-pc-preparation]');
  const sessionLabel = root.querySelector('[data-pc-session]');
  const progress = root.querySelector('[data-pc-progress]');
  const controls = Object.fromEntries(['prepare', 'cancel', 'launch', 'stop', 'analyze'].map((task) => [task, root.querySelector(`[data-pc-task="${task}"]`)]));
  let disposed = false;
  let state = 'not-prepared';
  let session;
  let sessionCleanup = [];
  let pendingId;
  let requestSerial = 0;
  let stdoutBuffer = '';
  let decoder = new TextDecoder();
  const setResult = (title, detail, error = false) => { if (disposed) return; output.classList.toggle('is-error', error); output.innerHTML = message(title, detail); };
  const updateControls = () => {
    controls.cancel.hidden = state !== 'preparing';
    controls.prepare.disabled = state === 'ready';
    controls.launch.disabled = state !== 'ready' || session?.state === 'running';
    controls.stop.hidden = session?.state !== 'running' || !session?.stdio;
    controls.analyze.disabled = session?.state !== 'running' || !session.stdio || Boolean(pendingId);
  };
  const showProgress = (value) => {
    if (disposed) return;
    const labels = { downloading: '正在下载', verifying: '正在校验', extracting: '正在解压' };
    const done = value.phase === 'downloading' ? value.loaded : value.processed;
    const percent = value.total ? Math.round(done / value.total * 100) : null;
    prep.textContent = `${labels[value.phase] || '正在准备'}${percent == null ? '' : ` · ${percent}%`}`;
    progress.hidden = percent == null;
    if (percent != null) progress.querySelector('span').style.width = `${percent}%`;
  };
  const showStatus = (status) => {
    if (disposed) return;
    state = status.state;
    progress.hidden = status.state !== 'preparing';
    if (status.state === 'preparing') showProgress(status.progress);
    else prep.textContent = ({ 'not-prepared': '还没有准备，可点击开始', ready: '已准备好，可以单独启动', failed: `准备失败：${status.error?.message || status.error?.code || '请重试'}` })[status.state] || '状态未知';
    updateControls();
  };
  const refresh = async () => {
    try {
      const info = await hbSDK.companion.getInfo(COMPANION_ALIAS);
      const status = await hbSDK.companion.getPreparationStatus(COMPANION_ALIAS);
      if (disposed) return;
      showStatus(status);
      const source = ({ 'local-dev': '本地调试', preview: '审核预览', released: '已发布' })[info.source] || '来源未知';
      setResult(info.displayName, `${info.target} · ${source} · ${Math.round(info.archiveBytes / 1024)} KB`);
    } catch (error) {
      prep.textContent = '当前无法读取准备状态';
      setResult('当前还不能使用桌面辅助程序', pcError(error), true);
    }
  };
  const detachSession = () => { sessionCleanup.forEach((stop) => stop()); sessionCleanup = []; stdoutBuffer = ''; decoder = new TextDecoder(); pendingId = undefined; };
  const bindSession = (current) => {
    detachSession();
    session = current;
    if (!current) { sessionLabel.textContent = '程序尚未启动'; updateControls(); return; }
    sessionLabel.textContent = current.state === 'running' ? '程序正在运行' : '程序已退出';
    sessionCleanup.push(current.onExit((result) => {
      sessionLabel.textContent = `程序已退出${result.reason === 'exited' ? ` · 代码 ${result.exitCode}` : ''}`;
      session = undefined;
      detachSession();
      updateControls();
    }));
    sessionCleanup.push(current.onOwnershipLost(() => {
      sessionLabel.textContent = '控制权已转移到其他页面';
      session = undefined;
      detachSession();
      updateControls();
    }));
    if (current.stdio) sessionCleanup.push(current.stdio.onStdout((bytes) => {
      stdoutBuffer += decoder.decode(bytes, { stream: true });
      if (stdoutBuffer.length > 1024 * 1024) { stdoutBuffer = ''; setResult('结果太长', '桌面程序输出超出页面处理范围。', true); return; }
      for (let split = stdoutBuffer.indexOf('\n'); split >= 0; split = stdoutBuffer.indexOf('\n')) {
        const line = stdoutBuffer.slice(0, split);
        stdoutBuffer = stdoutBuffer.slice(split + 1);
        try {
          const result = JSON.parse(line);
          if (result.id !== pendingId) continue;
          pendingId = undefined;
          if (result.error) setResult('程序没有完成统计', result.error, true);
          else setResult('桌面程序已完成统计', `${result.characters} 个字符 · ${result.lines} 行 · ${result.nonemptyLines} 行有内容`);
          updateControls();
        } catch { /* Ignore non-protocol output. */ }
      }
    }));
    updateControls();
  };
  root.addEventListener('click', async (event) => {
    const trigger = event.target.closest('[data-pc-task]');
    if (!trigger || trigger.disabled) return;
    const task = trigger.dataset.pcTask;
    try {
      if (task === 'inspect') { await refresh(); bindSession(await hbSDK.companion.getActiveSession(COMPANION_ALIAS)); }
      if (task === 'prepare') {
        state = 'preparing'; updateControls();
        await hbSDK.companion.prepare(COMPANION_ALIAS, { onProgress: showProgress });
        showStatus(await hbSDK.companion.getPreparationStatus(COMPANION_ALIAS));
        setResult('程序已准备好', '现在可以单独点击“启动程序”。');
      }
      if (task === 'cancel') {
        await hbSDK.companion.cancelPreparation(COMPANION_ALIAS);
        showStatus(await hbSDK.companion.getPreparationStatus(COMPANION_ALIAS));
        setResult('已请求取消准备', '已重新读取客户端状态；若准备已完成，仍可以启动。');
      }
      if (task === 'launch') {
        const current = await hbSDK.companion.launch(COMPANION_ALIAS);
        bindSession(current);
        setResult('程序正在运行', '输入一段文字，交给桌面程序统计。');
      }
      if (task === 'analyze') {
        const value = root.querySelector('[name="pc-text"]').value;
        if (!value.trim()) { setResult('先写一点文字', '桌面程序会统计字符和行数。', true); return; }
        if (new TextEncoder().encode(value).length > 500000) { setResult('文字太长', '请控制在 500 KB 内。', true); return; }
        pendingId = `${Date.now()}-${++requestSerial}`;
        updateControls();
        setResult('桌面程序正在统计', '等待程序返回实际结果。');
        await session.stdio.write(new TextEncoder().encode(`${JSON.stringify({ id: pendingId, action: 'analyze', text: value })}\n`));
      }
      if (task === 'stop') {
        await session.stdio?.closeStdin();
        setResult('已请求结束程序', '等待客户端确认退出。');
      }
    } catch (error) {
      pendingId = undefined;
      if (task === 'prepare' || task === 'cancel') await hbSDK.companion.getPreparationStatus(COMPANION_ALIAS).then(showStatus).catch(() => { state = 'not-prepared'; updateControls(); });
      setResult(error?.code === 'COMPANION_USER_CANCELLED' ? '已取消操作' : '桌面程序暂时不可用', pcError(error), error?.code !== 'COMPANION_USER_CANCELLED');
    }
  });
  updateControls();
  void refresh().then(async () => {
    if (disposed) return;
    try { bindSession(await hbSDK.companion.getActiveSession(COMPANION_ALIAS)); } catch { /* No active session. */ }
  });
  return () => { disposed = true; detachSession(); };
}

function mountWorkspaceCard(page) {
  const root = page.querySelector('.workflow');
  const output = root.querySelector('[data-pc-result]');
  const input = root.querySelector('[name="card-note"]');
  const saveButton = root.querySelector('[data-pc-task="save-note"]');
  saveButton.disabled = true;
  const preview = root.querySelector('[data-card-preview]');
  const launch = root.querySelector('[data-card-launch]');
  let disposed = false;
  let lastLaunchId;
  let userEdited = false;
  const setResult = (title, detail, error = false) => { if (disposed) return; output.classList.toggle('is-error', error); output.innerHTML = message(title, detail); };
  const showLaunch = (context) => {
    if (disposed) return;
    if (!context || context.cardId !== CARD_ID) { launch.textContent = '这次从小程序直接打开'; return; }
    if (lastLaunchId === context.launchId) return;
    lastLaunchId = context.launchId;
    launch.textContent = '这次从《黑神话：悟空》工作区卡片打开';
  };
  let stopLaunch = () => {};
  try {
    showLaunch(hbSDK.workspaceCards.getLaunchContext());
    stopLaunch = hbSDK.workspaceCards.onLaunchContextChange(showLaunch);
  } catch { launch.textContent = '当前客户端无法读取工作区卡片入口'; }
  const updatePreview = () => { preview.textContent = input.value.trim() || '还没有备忘'; };
  input.addEventListener('input', () => { userEdited = true; updatePreview(); });
  const load = async () => {
    const stored = await hbSDK.storage.getStorage({ key: NOTE_KEY });
    if (disposed) return;
    if (!userEdited) {
      input.value = typeof stored?.data === 'string' ? stored.data : '';
      updatePreview();
      setResult(input.value ? '已读回这台设备的备忘' : '还没有备忘', input.value || '写一条备忘，再放到游戏工作区。');
    }
  };
  root.addEventListener('click', async (event) => {
    const trigger = event.target.closest('[data-pc-task]');
    if (!trigger || trigger.disabled) return;
    const task = trigger.dataset.pcTask;
    trigger.disabled = true;
    try {
      if (task === 'check-card') {
        const status = await hbSDK.workspaceCards.getStatus(CARD_ID);
        const labels = { added: '卡片已在当前工作区', not_added: '卡片还没有添加', unavailable: '当前工作区暂时无法使用这张卡片' };
        setResult(labels[status] || '状态未知', status === 'unavailable' ? '请检查 PC 客户端、游戏工作区和卡片权限。' : '');
      }
      if (task === 'add-card') {
        const result = await hbSDK.workspaceCards.requestAdd(CARD_ID);
        const labels = { added: '卡片已添加', cancelled: '已取消添加', unavailable: '当前工作区无法添加卡片' };
        setResult(labels[result.status] || '添加结果未知', result.status === 'added' ? '回到游戏工作区可以看到这条备忘。' : '备忘内容没有改变。');
      }
      if (task === 'save-note') {
        const value = input.value.trim();
        if (!value) { setResult('先写一条备忘', '最多 48 个字。', true); return; }
        await hbSDK.storage.setStorage({ key: NOTE_KEY, data: value });
        updatePreview();
        try {
          const result = await hbSDK.workspaceCards.requestRefresh({ gameAppId: GAME_ID, cardIds: [CARD_ID] });
          setResult('备忘已保存', result.scheduled ? `已为 ${result.scheduled} 个活动实例调度刷新；请到工作区查看最终显示。` : '当前没有活动卡片实例；打开游戏工作区后可查看。');
        } catch (error) { setResult('备忘已保存', `卡片刷新未发出：${pcError(error)}`); }
      }
    } catch (error) { setResult('暂时没能完成', pcError(error), true); }
    finally { trigger.disabled = false; }
  });
  void load().catch((error) => setResult('备忘暂时无法读取', pcError(error), true)).finally(() => {
    if (!disposed) { input.disabled = false; saveButton.disabled = false; }
  });
  return () => { disposed = true; stopLaunch(); };
}

function pcError(error) {
  const messages = {
    METHOD_FORBIDDEN: '当前客户端没有开放这项 PC 能力。',
    COMPANION_UNSUPPORTED: '请在支持辅助程序的新 PC 客户端打开。',
    COMPANION_NOT_DECLARED: '当前预览或运行版本没有提供这份辅助程序，请在支持的 PC 客户端核对。',
    COMPANION_TARGET_UNSUPPORTED: '当前电脑没有匹配的辅助程序产物。',
    COMPANION_NOT_PREPARED: '请先准备程序，再单独点击启动。',
    COMPANION_PREVIEW_UNSUPPORTED: '当前 PC 客户端暂不支持预览版辅助程序。',
    COMPANION_USER_CANCELLED: '没有更改程序状态。',
    PERMISSION_NOT_IN_SNAPSHOT: '当前运行版本未声明这项权限。',
    PERMISSION_DENIED: '这项能力还没有获得平台批准。',
    CAPABILITY_UNAVAILABLE: '当前 PC 客户端暂不支持工作区卡片。',
    USER_GESTURE_REQUIRED: '请直接点击操作按钮后再试。',
  };
  return messages[error?.code] || error?.message || '请稍后再试。';
}
