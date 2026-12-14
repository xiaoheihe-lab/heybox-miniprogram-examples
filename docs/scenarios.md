# 场景开发

[返回任务索引](../AGENTS.md) · [数据流](architecture.md#从目录到结果)

## 先判断放在哪里

用户在同一件事里连续使用的能力放进已有场景。例如「保存一张卡片」把写入、加载、提示和震动放在一次保存里。只有独立的用户目标才新建场景。依赖尚未接入的服务或资源、无法提供实际体验的内容放进 [开发参考](../src/recipes.ts)。

## 新增可体验场景

以 `environment` 为例，依次查找下列文件中的同名条目。

1. 在 [scenarios.ts](../src/scenarios.ts) 定义唯一、稳定的 `id`，`group` 对应 [groups](../src/catalog.ts)。填入功能标题、简短描述、图标和 `apiIds`。核对 [目录和权限](sdk.md)，避免缺失 ID 造成搜索或详情渲染失败。
2. 写 `agentTask` 和 `agentCheck`。前者描述用户操作、结果和失败处理，后者给出可观察的验收条件。例如「进入页面自动显示平台和窗口尺寸，改变窗口宽度后可刷新，读取失败时仍能重试」。通用 SDK 上下文由 [promptFor](../src/source.ts) 补齐。
3. 在 [demos.ts](../src/demos.ts) 注册可复用的调用，键与 API ID 完全一致。需要专属状态、会话或订阅的逻辑留在场景模块。仅添加目录引用不会自动产生操作按钮。
4. 在 [workflows](../src/workflows) 新建使用 `<script setup lang="ts">` 的组件，参考 [Environment.vue](../src/workflows/Environment.vue)。在 [Workflow.vue](../src/workflows/Workflow.vue) 按 ID 注册，漏项会触发类型错误。首次只读查询可以自动执行，写入、授权、分享由用户触发。防止重复提交，在 `finally` 恢复控件。
5. 分别处理成功、空结果、取消、拒绝和不支持。用名称、数值、列表或可继续操作的状态展示结果，避免直接输出 JSON。用 [useTask](../src/workflows/task.ts) 管理操作状态，在 [Output](../src/workflows/Output.vue) 的插槽里展示场景内容。
6. 按[验证清单](verification.md#按改动验证)走一遍搜索、操作、任务复制和分享直达。普通场景自动获得分享按钮，无需另建路由。

## 折叠源码

[source.ts](../src/source.ts) 通过 Vite 的 `?raw` 读取操作源文件。`// @demo <API ID>` 和 `// @end` 各占一行，包住仅含 `run` 的同名对象条目。保留精确标记，参考已有的 `share.copyLink`。页面可以缩短预览，复制应保留完整片段。

没有标记时回退到 [官方示例快照](../src/reference-examples.json)。这类片段只供阅读，不能当作当前场景实际执行的代码。不要在文案里再维护一份 SDK 调用。
