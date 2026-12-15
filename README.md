# 小程序工坊 API 实例

基于 Vue 3、TypeScript、Vite 和 `@heybox/hb-sdk 0.10.2` 的开发者示例合集。首页从用户想做的事进入；场景页先体验操作，再按需复制任务给 Agent。API 与源码折叠在实现区域。

当前有 13 个场景，覆盖环境、设备反馈、账号、分享、讨论、本地与云端数据、文件、PC 辅助程序、工作区卡片和生命周期。分类页把场景与 8 组开发参考分开；需要权限、服务端、关联内容或真实客户端条件的能力不模拟成功结果。`device.executeProtocol` 和 `commerce.openCheckout` 暂不对普通开发者开放，`reportError` 需要 SDK 0.10.2。

## 界面预览

以下截图来自 hb-sdk Dev。点击图片可查看原图。

| 首页 · 选择场景 | 分类 · 数据与文件 | 实例 · 查看运行环境 |
| :---: | :---: | :---: |
| [![首页的快捷体验和场景分类](docs/screenshots/home.png)](docs/screenshots/home.png) | [![数据与文件分类中的云存档、阅读偏好和便签](docs/screenshots/category.png)](docs/screenshots/category.png) | [![设备信息、Agent 任务和展开的 API 列表](docs/screenshots/environment.png)](docs/screenshots/environment.png) |

**桌面端 · 制作邀请卡**

从左侧选择示例。编辑邀请卡时右侧实时预览，底部可复制 Agent 任务或查看 API 和代码。

[![桌面端完整窗口，包含标题栏、侧边导航和邀请卡实时预览](docs/screenshots/desktop-window.png)](docs/screenshots/desktop-window.png)

## 本地开发

准备 Node.js、pnpm 和 Go。开发和生产构建都会先交叉编译桌面文字统计助手。在仓库根目录运行以下命令。

```sh
pnpm install --frozen-lockfile
pnpm exec hb-sdk login
pnpm run dev
```

使用终端输出的调试台地址预览。运行 `pnpm run typecheck` 检查类型。生产构建运行 `pnpm run build`，此命令也会执行类型检查。

本仓库已绑定远端小程序，协作者可用 `pnpm exec hb-sdk remote info` 核对访问权限。独立开发者在自己的副本中使用 `pnpm exec hb-sdk remote create` 创建项目，或用 `pnpm exec hb-sdk remote bind <mini-program-id>` 绑定自己已有的项目。

《黑神话：悟空》绑定用于 PC 工作区备忘卡。浏览器调试台可预览页面，真实卡片和辅助程序需在获批的目标客户端验证。

## 参与开发

从 [AGENTS.md](AGENTS.md) 按任务选读。第一次了解代码可先看[项目架构](docs/architecture.md)，新增功能直接看[场景开发](docs/scenarios.md)。提交前按[验证与交付](docs/verification.md)检查受影响的部分。

改动小程序后，请按[截图更新流程](docs/verification.md#更新界面截图)同步更新相关预览图。Dev 运行时可执行 `pnpm run screenshots` 重截全部页面，或用 `pnpm run screenshots category environment` 只更新分类页和运行环境页。

## 开源协议

本项目采用 [MIT 许可证](LICENSE)。
