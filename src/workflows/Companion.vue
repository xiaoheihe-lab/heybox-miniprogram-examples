<script setup lang="ts">
import { UserNotice, errorCode, warnFailure } from '../sdk-errors';
import { ref, shallowRef, onMounted, onUnmounted, computed } from 'vue';
import { useTask } from './task';
import { pcError } from './pc-error';
import Output from './Output.vue';

import hbSDK, {
  type CompanionPreparationStatus,
  type CompanionPrepareProgress,
  type CompanionSession,
} from '@heybox/hb-sdk';
const COMPANION_ALIAS = 'runner';
const { result, show: setResult } = useTask();
const prep = ref('正在读取客户端状态…'),
  sessionLabel = ref('程序尚未启动');
const text = ref('今天又发现一条游戏里的线索。\n记在这里，稍后继续。');
const progress = ref<number | null>(null);
const state = ref('not-prepared');
const session = shallowRef<CompanionSession>();
const pendingId = ref<string>();
const running = computed(() => session.value?.state === 'running');
const pending = ref(new Set<string>());
let sessionCleanup: Array<() => void> = [];
let disposed = false,
  requestSerial = 0,
  stdoutBuffer = '';
let decoder = new TextDecoder();
const showProgress = (value: CompanionPrepareProgress) => {
  if (disposed) return;
  const labels = { downloading: '正在下载', verifying: '正在校验', extracting: '正在解压' };
  const done = value.phase === 'downloading' ? value.loaded : value.processed;
  const percent = value.total ? Math.round((done / value.total) * 100) : null;
  prep.value = `${labels[value.phase] || '正在准备'}${percent == null ? '' : ` · ${percent}%`}`;
  progress.value = percent;
};
const showStatus = (status: CompanionPreparationStatus) => {
  if (disposed) return;
  state.value = status.state;
  progress.value = null;
  if (status.state === 'preparing') showProgress(status.progress);
  else if (status.state === 'failed') prep.value = status.error.message || '准备失败，请重试';
  else
    prep.value =
      { 'not-prepared': '还没有准备，可点击开始', ready: '已准备好，可以单独启动' }[status.state] ||
      '状态未知';
};
const refresh = async () => {
  try {
    const info = await hbSDK.companion.getInfo(COMPANION_ALIAS);
    const status = await hbSDK.companion.getPreparationStatus(COMPANION_ALIAS);
    if (disposed) return;
    showStatus(status);
    const source = info.source
      ? { 'local-dev': '本地调试', preview: '审核预览', released: '已发布' }[info.source]
      : '来源未知';
    setResult(info.displayName, `${info.target} · ${source} · ${Math.round(info.archiveBytes / 1024)} KB`);
  } catch (error) {
    prep.value = '当前无法读取准备状态';
    setResult('当前还不能使用桌面辅助程序', pcError(error), true);
  }
};
const detachSession = () => {
  sessionCleanup.forEach((stop) => stop());
  sessionCleanup = [];
  stdoutBuffer = '';
  decoder = new TextDecoder();
  pendingId.value = undefined;
};
const bindSession = (current?: CompanionSession) => {
  if (disposed) return;
  detachSession();
  session.value = current;
  if (!current) {
    sessionLabel.value = '程序尚未启动';
    return;
  }
  sessionLabel.value = current.state === 'running' ? '程序正在运行' : '程序已退出';
  sessionCleanup.push(
    current.onExit((result) => {
      sessionLabel.value = `程序已退出${result.reason === 'exited' ? ` · 代码 ${result.exitCode}` : ''}`;
      session.value = undefined;
      detachSession();
    }),
  );
  sessionCleanup.push(
    current.onOwnershipLost(() => {
      sessionLabel.value = '控制权已转移到其他页面';
      session.value = undefined;
      detachSession();
    }),
  );
  // stdout 分块与消息边界无关。流式解码后按换行分帧，用请求 ID 排除重放。
  if (current.stdio)
    sessionCleanup.push(
      current.stdio.onStdout((bytes) => {
        stdoutBuffer += decoder.decode(bytes, { stream: true });
        if (stdoutBuffer.length > 1024 * 1024) {
          stdoutBuffer = '';
          pendingId.value = undefined;
          setResult('结果太长', '桌面程序输出超出页面处理范围。', true);
          return;
        }
        for (let split = stdoutBuffer.indexOf('\n'); split >= 0; split = stdoutBuffer.indexOf('\n')) {
          const line = stdoutBuffer.slice(0, split);
          stdoutBuffer = stdoutBuffer.slice(split + 1);
          try {
            const result = JSON.parse(line);
            if (!pendingId.value || result.id !== pendingId.value) continue;
            pendingId.value = undefined;
            if (result.error) setResult('程序没有完成统计', result.error, true);
            else
              setResult(
                '桌面程序已完成统计',
                `${result.characters ?? 0} 个字符 · ${result.lines} 行 · ${result.nonemptyLines ?? 0} 行有内容`,
              );
          } catch {
            /* 非 JSON 行不是统计结果，等待匹配当前请求 ID 的消息。 */
          }
        }
      }),
    );
};

async function inspect() {
  await refresh();
  if (disposed) return;
  try {
    // 查询会接管会话，只有正常返回 undefined 才表示没有活动进程。
    bindSession(await hbSDK.companion.getActiveSession(COMPANION_ALIAS));
  } catch (error) {
    if (disposed) return;
    sessionLabel.value = '无法确认程序状态';
    setResult('无法确认程序状态', pcError(error), true);
  }
}

async function perform(task: 'inspect' | 'prepare' | 'cancel' | 'launch' | 'analyze' | 'stop') {
  if (pending.value.has(task)) return;
  pending.value.add(task);
  try {
    if (task === 'inspect') return await inspect();
    if (task === 'prepare') {
      state.value = 'preparing';
      await hbSDK.companion.prepare(COMPANION_ALIAS, { onProgress: showProgress });
      const status = await hbSDK.companion.getPreparationStatus(COMPANION_ALIAS);
      showStatus(status);
      if (status.state !== 'ready') return;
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
      const io = session.value?.stdio;
      if (!io) throw new UserNotice('请先启动程序。');
      const value = text.value;
      if (!value.trim()) {
        setResult('先写一点文字', '桌面程序会统计字符和行数。', true);
        return;
      }
      if (new TextEncoder().encode(value).length > 500000) {
        setResult('文字太长', '请控制在 500 KB 内。', true);
        return;
      }
      pendingId.value = `${Date.now()}-${++requestSerial}`;

      setResult('桌面程序正在统计', '等待程序返回实际结果。');
      await io.write(
        new TextEncoder().encode(
          `${JSON.stringify({ id: pendingId.value, action: 'analyze', text: value })}\n`,
        ),
      );
    }
    if (task === 'stop') {
      await session.value?.stdio?.closeStdin();
      setResult('已请求结束程序', '等待客户端确认退出。');
    }
  } catch (error) {
    if (task === 'analyze') pendingId.value = undefined;
    const cancelled = ['COMPANION_USER_CANCELLED', 'COMPANION_PREPARATION_CANCELLED'].includes(errorCode(error));
    if (task === 'prepare' || task === 'cancel')
      await hbSDK.companion
        .getPreparationStatus(COMPANION_ALIAS)
        .then(showStatus)
        .catch((reason) => {
          warnFailure('读取辅助程序准备状态失败', reason);
          state.value = 'unknown';
          prep.value = '准备状态未知，请刷新';
        });
    setResult(cancelled ? '已取消操作' : '桌面程序暂时不可用', pcError(error), !cancelled);
  } finally {
    pending.value.delete(task);
  }
}
onMounted(() => perform('inspect'));
onUnmounted(() => {
  disposed = true;
  detachSession();
});
</script>
<template>
  <div class="workflow-lead">
    <h2>让桌面程序处理一段文字</h2>
    <p>先准备并启动随小程序打包的文字统计助手，再把文字交给它计算。准备和启动需要分别确认。</p>
  </div>
  <div class="pc-step">
    <span class="pc-step-number">01</span>
    <div>
      <strong>准备辅助程序</strong>
      <small data-pc-preparation>{{ prep }}</small>
    </div>
  </div>
  <div class="workflow-actions">
    <button
      class="workflow-button"
      data-pc-task="prepare"
      :disabled="pending.has('prepare') || state === 'ready' || state === 'preparing'"
      @click="perform('prepare')"
    >
      准备程序
    </button>
    <button
      class="workflow-button is-secondary"
      data-pc-task="cancel"
      v-if="state === 'preparing'"
      :disabled="pending.has('cancel')"
      @click="perform('cancel')"
    >
      取消准备
    </button>
    <button
      class="workflow-button is-secondary"
      data-pc-task="inspect"
      :disabled="pending.has('inspect') || !!pendingId || pending.has('launch')"
      @click="perform('inspect')"
    >
      刷新状态
    </button>
  </div>
  <div class="pc-progress" data-pc-progress v-if="progress !== null">
    <span :style="{ width: progress + '%' }"></span>
  </div>
  <div class="pc-step">
    <span class="pc-step-number">02</span>
    <div>
      <strong>启动与使用</strong>
      <small data-pc-session>{{ sessionLabel }}</small>
    </div>
  </div>
  <div class="workflow-actions">
    <button
      class="workflow-button"
      data-pc-task="launch"
      :disabled="pending.has('launch') || pending.has('inspect') || state !== 'ready' || running"
      @click="perform('launch')"
    >
      启动程序
    </button>
    <button
      class="workflow-button is-secondary"
      data-pc-task="stop"
      v-if="running && session?.stdio"
      :disabled="pending.has('stop')"
      @click="perform('stop')"
    >
      结束程序
    </button>
  </div>
  <label class="workflow-field">
    <span>交给桌面程序统计的文字</span>
    <textarea name="pc-text" rows="4" v-model="text"></textarea>
  </label>
  <div class="workflow-actions">
    <button
      class="workflow-button"
      data-pc-task="analyze"
      :disabled="pending.has('analyze') || pending.has('inspect') || !running || !session?.stdio || !!pendingId"
      @click="perform('analyze')"
    >
      统计这段文字
    </button>
  </div>
  <Output data-pc-result :result="result" placeholder="等待连接桌面程序" />
  <p class="workflow-hint">浏览器预览只用于检查页面流程；真实准备、启动和计算需在支持的 PC 客户端验收。</p>
</template>
