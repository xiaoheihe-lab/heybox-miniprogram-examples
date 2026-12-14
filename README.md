# 小程序工坊 API 实例

基于 `@heybox/hb-sdk 0.10.1` 的开发者示例合集。首页从用户想做的事进入；场景页先体验操作，再按需复制任务给 Agent。API 与源码折叠在实现区域。

当前有 13 个场景，覆盖环境、设备反馈、账号、分享、讨论、本地与云端数据、文件、PC 辅助程序、工作区卡片和生命周期。分类页把场景与 8 组开发参考分开；需要权限、服务端、关联内容或真实客户端条件的能力不模拟成功结果。`device.executeProtocol` 和 `commerce.openCheckout` 暂不对普通开发者开放，`reportError` 需要 SDK 0.10.2。

## 本地开发

```bash
npm install
npm run hb-sdk -- login
npm run hb-sdk -- remote create
# 已有远端小程序时改用：npm run hb-sdk -- remote bind <mini-program-id>
npm run dev
```

生产构建需要 Go，以便交叉编译 Windows x64 和 macOS arm64 的文字统计助手：

```bash
npm run build
```

项目已绑定《黑神话：悟空》游戏 ID `2358720`，用于 PC 工作区备忘卡；这仍是通用 API 示例项目。工作区卡片和受管辅助程序分别需要平台批准，浏览器 Dev Host 不会运行真实卡片或桌面程序。发布前还需在 Android、iOS、鸿蒙、Windows、macOS 上核验实际保留的平台声明。

PC 首次开窗默认内容尺寸为 `960 × 720` 逻辑像素，允许拖拽缩放，最小 `360 × 600`。这是 `package.json#heybox.window` 的开窗初值；用户上次调整的尺寸与显示器工作区也会影响实际窗口，当前尺寸应通过 `viewport.getWindowInfo()` 读取。

## 增加示例

页面入口和路由在 `src/main.js`；目录分组、版本标签、搜索结果与参考列表在 `src/catalog-view.js`；分类 tab 的滑动、滚动位置和下拉刷新由 `src/category-pager.js` 管理。可运行的操作在 `src/demos.js`，场景交互分别在 `src/scenario-workflows.js`、`src/discussion-workflow.js` 和 `src/pc-workflows.js`。

1. 在 [`src/demos.js`](src/demos.js) 中增加与目录 ID 同名的操作，再将该 ID 加入 [`src/scenarios.js`](src/scenarios.js) 中的使用场景。完整交互放在 [`src/scenario-workflows.js`](src/scenario-workflows.js)。尚不具备运行条件的能力按任务编入 [`src/recipes.js`](src/recipes.js)。
2. 用 `// @demo <id>` 与 `// @end` 包裹操作。场景页从同一个文件提取折叠源码，避免运行逻辑与展示代码分叉。
3. 需要权限时，在 `package.json#heybox.permissions` 中按官方文档声明；涉及网络、游戏资料和平台批准的能力还需分别完成对应配置。
4. 运行 `npm run build`，在调试台和目标客户端检验实际行为。

分类页顶部支持下拉刷新：[`src/pull-refresh.js`](src/pull-refresh.js) 提供页面手势，`src/category-pager.js` 在刷新时重建当前分类的本地示例列表。它是列表页的交互，不占用示例入口或独立路由，也不是 hb-sdk 的独立 API。

`src/api-catalog.json` 是从官方 Markdown Reference 和[兼容性表](https://docs.xiaoheihe.cn/hb_sdk/reference/compatibility)生成的目录快照，并为每项能力维护人工撰写的功能标题。页面用 tag 展示 API 的最低 SDK 版本和高于平台基线的客户端专属门槛；组合示例展示所用 API 中的最高要求。SDK 更新后可运行 `python3 scripts/generate-catalog.py`，然后复核新增、删除和兼容性变化；新增 API 需要先补功能标题。生成脚本从[官方文档索引](https://docs.xiaoheihe.cn/hb_sdk/llms.txt)选择 Markdown 页面。

`src/reference-examples.json` 保存官方文档「示例」代码片段，可运行 `python3 scripts/generate-reference-examples.py` 更新。它们是阅读用代码，不会在当前小程序中直接执行。

视觉结构参考[小黑盒 2026.3 组件库](https://www.figma.com/design/HUhaoOrOrXImniEbIV9TDD/%E3%80%902026.3%E3%80%91%E5%B0%8F%E9%BB%91%E7%9B%92%E7%BB%84%E4%BB%B6%E5%BA%93?node-id=62927-8808&m=dev)中的 token、导航、表单、页面状态与弹层分区；当前实现仍需在目标客户端对照组件库逐项验收。
