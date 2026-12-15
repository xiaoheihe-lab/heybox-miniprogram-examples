# 项目架构

[返回任务索引](../AGENTS.md) · [运行项目](../README.md#本地开发)

[入口 HTML](../index.html) 提供 `#app`，由 [main.ts](../src/main.ts) 向 hb-sdk 注册页面。[Vite 配置](../vite.config.ts) 用 `miniappManifest()` 生成宿主需要的清单。每次入栈用 `createApp` 挂载独立的 Vue 3 页面，手机页面和分类页复用 [PageShell](../src/components/PageShell.vue)。PC 的首页和分享直达页使用[桌面布局](desktop.md#窗口与布局)，与手机共用体验组件和 [API 展示](../src/components/AbilityList.vue)。

## 页面栈与入口

| 路径 | 参数 | 页面职责 |
| --- | --- | --- |
| `/home` | 无 | 搜索、快捷场景、分类入口，保存首页导航对象 |
| `/category` | `id` 为分组 ID | 挂载分类分页器，维护当前标签和各组状态 |
| `/scenario` | `id` 为场景 ID | 渲染场景标题、分享、体验区、Agent 任务和折叠源码 |

组件用 [useNavigation](../src/navigation.ts) 获取当前页面注入的导航对象，调用 `nav.push()` 或 `nav.pop()`。同页分类点击通过 `select` 事件交给分页器。桌面和偏好减少动态效果的用户使用 `none` 转场，其余使用 `slide`。

优先使用 hb-sdk 页面栈。移动端需要客户端达到 1.3.500 且宿主开放页面栈能力。当 `registerPages` 返回[能力不支持错误](../src/sdk-errors.ts)时，入口会用 `mountLocalPages()` 挂载相同的 Vue 页面，保留各页的输入和滚动位置。此时使用页面左上角返回，系统返回仍由宿主处理。各示例依旧调用真实 SDK。参数、重复注册和挂载异常进入启动错误页，避免二次挂载掩盖故障。

外部入口都在首页挂载完成后处理，保留返回首页的路径。

- **分享**。详情页由 [CopyButton](../src/components/CopyButton.vue) 调用 `share.copyLink`，仅传 `extra: { view: 'scenario', id }`。启动时用 `share.getExtra()` 取值，匹配已注册场景后再跳转。老链接 `view: 'invite'` 进入 `sharing`。未知 ID 留在首页。不要把表单、账号或运行结果塞进链接。
- **卡片**。监听 `workspaceCards.onLaunchContextChange`，按 `launchId` 去重。`wukong-note` 指向 `workspace-card`，两者分别是卡片和场景的 ID。

## 从目录到结果

1. [目录模型](../src/catalog.ts) 从 [API 快照](../src/api-catalog.json) 和 [场景](../src/scenarios.ts) 筛选结果。[首页](../src/pages/Home.vue) 和 [分类页](../src/pages/Category.vue) 复用 [CatalogList](../src/components/CatalogList.vue) 展示场景和开发参考。
2. [详情页](../src/pages/Scenario.vue) 通过 `apiIds` 计算版本门槛、生成 Agent 任务和能力列表。每个 ID 都需要能在目录里找到。
3. [Workflow](../src/workflows/Workflow.vue) 按场景 ID 挂载独立组件。场景内用 `ref` 或 `reactive` 维护状态。可复用的 SDK 调用在 [demos.ts](../src/demos.ts)，操作状态和错误处理见 [useTask](../src/workflows/task.ts)。
4. [Output](../src/workflows/Output.vue) 提供标题、状态和自定义结果插槽。阅读用代码由 [sourceFor](../src/source.ts) 从演示函数或官方快照提取，经 [语法高亮](../src/code-highlight.ts) 展示。

## 页面生命周期

页面工厂返回 `{ element, dispose }`。页面被覆盖时 Vue 实例保留，退场后 SDK 调用 `dispose`，由 `app.unmount()` 触发组件清理。订阅、计时器和手势在 `onBeforeUnmount` 或 `onUnmounted` 中释放。异步获取的订阅若在卸载后返回，要立即取消，见[讨论区](../src/workflows/Discussion.vue)。

需要测量布局的逻辑应等页面插入 SDK 的滚动容器。参照[分类分页器](../src/category-pager.ts)，把手势和尺寸测量留在 TypeScript 模块，内容、选中态和搜索交给 Vue。
