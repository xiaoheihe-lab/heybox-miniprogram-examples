# 界面与交互

[返回任务索引](../AGENTS.md) · [交互验证](verification.md#按改动验证)

## 页面层次

- 首页用封面、搜索、快捷入口和分类帮助用户找到任务。列表主标题写「查看我的云存档」这类功能名，API 名保留在搜索和实现区。
- 场景页依次呈现标题和分享、实际操作、Agent 任务、实现细节。任务可以直接复制，长提示词和代码默认折叠。说明优先回答下一步能做什么。
- 版本标签复用 [VersionTags](../src/components/VersionTags.vue)。组合场景取各 API 的最高 SDK 门槛及各平台最高要求，必要时由 `sdkMin` 补充。仅 PC 可用的场景标记 `pcOnly`。避免在模板里重复写版本号。

## 样式与导航

参考[小黑盒组件库](https://www.figma.com/design/HUhaoOrOrXImniEbIV9TDD/%E3%80%902026.3%E3%80%91%E5%B0%8F%E9%BB%91%E7%9B%92%E7%BB%84%E4%BB%B6%E5%BA%93?node-id=62927-8808&m=dev)。优先使用 [基础样式](../src/heybox-official.css) 的颜色、圆角和字体变量及 [图标类](../src/heybox-icons.css)。项目布局写在 [app.css](../src/app.css)。

- 手机宽度不超过 700px 时使用移动布局。让 `syncHostTopHeight()` 读取宿主高度，标题两侧预留等宽位置，右侧避开宿主胶囊。按 `NavigationBar` 规范，将 20px 返回图标居中放在贴左的 44 × 44px 点击区内，图标框左距为 12px。检查深浅色和 Android 点击反馈，保留键盘焦点样式。
- 桌面宿主负责窗口标题，页面不重复绘制品牌栏。宽屏用常驻目录选择示例，窄窗口用菜单打开目录。独立分类页在窄窗口使用横向标签。返回按钮与页面标题或标签同行。详见[桌面布局](desktop.md#窗口与布局)。
- 发布用图标和封面由 [package.json](../package.json) 指向 `assets/`。导航和浏览器图标复用 [icon.png](../assets/icon.png)。首页使用单独压缩的 [home-cover.jpg](../src/assets/home-cover.jpg)，更新[封面原图](../assets/cover.png)时同步检查。

## 分类手势

[分类分页器](../src/category-pager.ts) 维护指示器、横向拖动和各组滚动位置。[分类页](../src/pages/Category.vue) 维护选中标签和每组的搜索词。新交互应沿用同一个滚动容器，检查吸顶标签不会盖住内容。横向滑动不增加返回层级。

[下拉刷新](../src/pull-refresh.ts) 在列表顶部触发，由分页器重建本地分类列表。它是页面手势，不代表服务器数据已刷新。修改方向判定时同时验证斜向拖动、纵向滚动、搜索输入和取消手势。
