# PC 端

[返回任务索引](../AGENTS.md) · [验证与交付](verification.md)

## 窗口与布局

[heybox.window](../package.json) 声明首次开窗内容尺寸 960 × 720，允许缩放，最小 360 × 600。宿主可能恢复用户上次使用的窗口。实时尺寸读 `viewport.getWindowInfo()`。检查窄窗口、默认窗口和最大化时的导航、键盘焦点、滚动和返回。

Windows 和 macOS 由入口标记 `data-desktop`，只保留宿主窗口标题栏。[桌面页](../src/pages/Desktop.vue)默认打开无需授权的邀请卡。左栏直接选示例，点击分组名通过 SDK 进入分类页。Ctrl / ⌘ + K 搜索示例和 API。当前示例的体验区、目录、底部开发面板独立滚动。切换 Agent 任务与 API 代码不卸载体验区。分享直达和卡片入口按 SDK 页面栈返回。

宽度不超过 700px 时从菜单打开目录。窄窗口或高度不超过 640px 时默认收起底部面板。回归时编辑邀请卡后切换面板，检查草稿和预览。再从「PC 与进阶」分组搜索「桌面」，从 960px 缩到 360px，进入统计助手再返回，最后放大到 1440px。检查分类、搜索词、滚动和返回路径。

## 文字统计助手

[文字统计场景](../src/workflows/Companion.vue) 使用别名 `runner` 检查准备状态、启动和恢复会话。[Go 程序](../companion/runner/main.go) 通过标准输入输出逐行收发 JSON。请求含 `id`、`action` 和 `text`，当前动作是 `analyze`。响应通过同一 ID 匹配请求，零值字段可能省略。读取时要处理半行和多行，日志不要写进协议输出。

[构建脚本](../scripts/build-companion.sh) 交叉编译 Windows x64 与 macOS arm64。修改别名、入口或目标时，同步核对 `heybox.companions` 和页面代码。提交源码和构建脚本，生成的二进制由构建流程提供。

核验准备、取消、启动、统计、退出及重新进入。离开页面时释放订阅，区分关闭页面和结束程序。

## 悟空备忘卡

| 约定 | 对应值 |
| --- | --- |
| 关联游戏 | 《黑神话：悟空》`2358720` |
| 场景 ID | `workspace-card` |
| 卡片 ID | `wukong-note` |
| 共享存储键 | `example_wukong_workspace_note` |

[备忘页面](../src/workflows/WorkspaceCard.vue) 写入备忘并请求刷新。[卡片控制器](../src/workspace-cards.ts) 独立读取存储，生成 1×1 和 2×1 视图。卡片点击由 [应用入口](../src/main.ts) 处理。改键名需要考虑已有备忘，改卡片 ID 也要同步检查启动判断。

在支持的平台上验证添加、空内容、保存后刷新和点击卡片直达。浏览器预览无法验证真实卡片和受管进程。
