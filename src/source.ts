import demoSource from './demos.ts?raw';
import referenceExamples from './reference-examples.json';
import type { Scenario } from './catalog';
const examples: Record<string, string> = referenceExamples;
export function sourceFor(id: string) {
  const start = demoSource.indexOf(`// @demo ${id}\n`);
  if (start < 0) return examples[id] || '';
  const end = demoSource.indexOf('// @end', start);
  if (end < 0) return '';
  const block = demoSource.slice(start, end).split('\n').slice(1).join('\n').trim();
  // Each marked entry contains just the runnable function, including multiline bodies.
  const run = block.match(/^[^:]+:\s*\{\s*run:\s*([\s\S]*?)\s*,?\s*\},?$/)?.[1];
  if (!run) return examples[id] || '';
  return `import hbSDK from '@heybox/hb-sdk';\n\nconst run = ${run.replace(/\n    /g, '\n')};`;
}

export function promptFor(scenario: Scenario) {
  return `请在当前 Vue 3 + TypeScript 小程序工坊项目中实现「${scenario.title}」。\n目标：${scenario.agentTask}\n可以参考 @heybox/hb-sdk 的 ${scenario.apiIds.join('、')}。请先阅读 https://docs.xiaoheihe.cn/hb_sdk/llms.txt 和相关文档，核对项目安装的 SDK 版本、权限与平台支持，再选择调用方式。\n请启动本地预览并验证：${scenario.agentCheck}。完成后告诉我改动文件、预览入口和仍需在目标客户端验收的步骤。`;
}
