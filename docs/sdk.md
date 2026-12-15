# SDK 与目录维护

[返回任务索引](../AGENTS.md) · [场景开发](scenarios.md)

## 接入能力

从 [hb-sdk 文档索引](https://docs.xiaoheihe.cn/hb_sdk/llms.txt) 找对应方法、权限和平台说明。对照 [依赖声明](../package.json)、[锁文件](../pnpm-lock.yaml) 和实际安装版本。官方最新文档可能包含当前版本没有的方法。

按需在 `heybox.permissions` 声明能力。平台批准、版本声明、登录状态和用户授权分别检查。可用 `pnpm exec hb-sdk remote info` 查看绑定项目及权限差异。预览能调用不代表正式版已获授权。涉及真实客户端的能力保留明确的不可用状态。

## 错误处理与注释

- 按[公共错误处理](../src/sdk-errors.ts)中的稳定错误码分支。取消操作、缺少授权、宿主不支持和正常空结果分别呈现。未知错误只记录操作和错误码，避免输出完整响应、路径或账号信息。业务提示用 `UserNotice`。
- 注释用中文写明容易误用的约束，例如哪些调用必须由用户点击、Promise 完成能确认什么、谁负责释放订阅。不要逐行复述代码。可选反馈失败时保留主任务结果，并留下可定位的诊断。
- 全局 Loading 只在成功展示后清理，立即处理异步拒绝。多处并发使用时需统一协调。监听器在页面销毁时释放，晚到的订阅也要释放。并发刷新时成功与错误都要检查请求是否过期。
- 对照[场景源码](scenarios.md#折叠源码)核对可复制片段。标记中的函数应独立可用，不能依赖未展示的项目变量。没有示例时只展示签名。更新相关[回归测试](../tests)，再用 Dev 检查实际页面。

## 刷新 API 快照

只在更新 SDK 或同步官方资料时执行。脚本依赖 Python 3.9 以上、curl 和网络。从仓库根目录依次运行，第一步成功后再执行第二步。

```sh
python3 scripts/generate-catalog.py
python3 scripts/generate-reference-examples.py
git diff -- src/api-catalog.json src/reference-examples.json
```

- [目录脚本](../scripts/generate-catalog.py) 从 [已有目录](../src/api-catalog.json) 读取人工维护的中文标题，再生成摘要、文档地址和兼容性。遇到新增 ID 报错时，先给目录数组补上含 `id` 和 `title` 的对象，再重新生成。不要把仅有这两个字段的临时对象提交。
- [示例脚本](../scripts/generate-reference-examples.py) 按目录抓取官方示例。抓取失败时可能保留旧片段，文档缺少示例时可能删除片段。检查 [输出差异](../src/reference-examples.json) 中的新增、删除和过期内容。
- API 更名或移除时，同时核对场景的 `apiIds`、开发参考、运行操作和源码标记。版本标签由 [目录视图](../src/catalog.ts) 汇总。升级 SDK 时还要检查页面中展示的版本文案和迁移要求。

## 0.10.2 升级核对

- [关联帖正文](https://docs.xiaoheihe.cn/hb_sdk/guide/linked-post#正文展示)使用 `<hb-post>{{ comment.html }}</hb-post>`，帖子同理。仅传 SDK 生成的正文，组件不可用或正文为空时用 Vue 插值显示纯文本。评论附图单独处理。验证刷新后表情仍可见，正文图片不重复。
- [分享截图](https://docs.xiaoheihe.cn/hb_sdk/reference/sdk/share/screenshot.html)每次调用都会警告水印要求。配套 Runtime 对低于 0.9.1 正式版的 SDK（含 0.9.1-alpha.*）和兼容模式下缺失版本的记录静默跳过水印。0.9.1 起默认加水印，系统按键截图不加。截图区域或自定义 rect 底部至少留 57 个逻辑像素空白，避免遮住正文、成绩和按钮。邀请卡已留 58px。`watermarkTheme: 'light'` 为黑色水印，默认 `dark` 为白色，不跟随系统，旧 Runtime 可能忽略该参数。Dev 可核对布局和截图请求，最终合成图还需在客户端确认。
- [viewport.setDisplay](https://docs.xiaoheihe.cn/hb_sdk/reference/sdk/viewport/setDisplay.html) 在 0.10.2 仍返回 `{ supported: boolean }`，计划在 1.0.0 改为 `Promise<void>`，不支持时抛错。当前没有运行调用。若接入，应捕获异常并在返回值存在时检查 `supported === false`，避免直接解构。
