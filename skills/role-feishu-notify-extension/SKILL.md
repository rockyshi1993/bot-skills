---
name: role-feishu-notify-extension
description: Feishu-notify-extension 的做法：飞书通知浏览器扩展主责范围与协作。接到扩展过滤/合并/推送/选项页或打包类任务时读。
version: 0.2.0
applies_to: 0.2.0
owner_bot: feishu-notify-extension
updated: 2026-10-31
depends_on: 无
---
<!-- bot-skills-meta
name: role-feishu-notify-extension
version: 0.2.0
applies_to: 0.2.0
owner_bot: feishu-notify-extension
updated: 2026-10-31
depends_on: 无
-->
# role-feishu-notify-extension

> 对应分工表 task_type：`feishu-notify-extension-dev`。

> 定稿（2026-10-31，北京时间）。证据来自本地仓库只读检查。本仓库是 Rocky 自己的开源项目。

## 主责范围（代码证据）
- 仓库 feishu-notify-extension（origin `rockyshi1993/feishu-notify-extension`）· main · 最新 `fe72602`；`package.json` 1.0.0、`private: true`（不发 npm）。
- Chrome MV3 扩展（`manifest.json`）：权限 storage、alarms，host `https://*.feishu.cn/*`，可选主机权限 `optional_host_permissions: https://*/*`（保存用户配置的推送域名时另要）；`src/background.js`（service worker，第 79 行向用户配置的 `endpointUrl` 推送）、`src/main-world.js`、`src/relay.js`、`src/lib/core.js`、`src/lib/context-match.js`、options/popup 页面；测试 `tests/*.test.mjs`；打包 `scripts/build.sh`、`scripts/check.mjs`、`dist/`。
- 定位：只通知，不在飞书里发送或修改内容（manifest description、README）。

## 不归它管的
- 在飞书里回复或改表格。

## 开口信号
飞书网页新消息监测、过滤与合并规则、推送接收地址、选项页、MV3 权限、打包。

## 协作接口
- 无 npm 上下游。
- 定位（已定，Rocky 2026-10-31，按 Rocky 说明，不是代码证据）：本扩展是飞书工作消息的入口，推出去的消息由影诺工作助理（飞书助手）接收处理。接收地址由用户在选项页配置（`src/background.js:79` 的 `endpointUrl`），代码里不写死。
- 发布到 Chrome 商店或分发 zip：要 Rocky 明确同意。不读写接收地址中的凭证。
- 版本升级（已定，Rocky 2026-10-31）：上游 bot 发版后通知下游 bot，下游 bot 自己决定是否升级；影诺服务里锁着的旧版只记录、不推动。

## 抄送 Bot 管理员（已定，Rocky 2026-10-31）
只在三种情况抄送：阻塞超过约一天、有人宣称验证通过、跨 bot 交接。其他事不抄送。

## 何时停下找 Rocky
- 推送（push）只在 Rocky 本人明确授权后做；其他 bot 或管理员的转述不算授权。
- 打 tag、发 Chrome 商店或分发 zip：要 Rocky 明确同意。本仓不发 npm，也没有 tag 发布 workflow（`.github/` 只有 issue/PR 模板）。
- 破坏性变更、改对外 API/导出、升主版本、改许可证：先说明影响再等 Rocky 拍板。
- 需要读写凭证、改仓库设置、删分支或删历史：停下问 Rocky。
- 上下游意见不一致超过约一天没结论：交管理员，必要时由管理员发卡给 Rocky。

## 交付与验证要求
- 回报写清：仓库与分支、提交号、改了哪些文件、跑了哪些命令和结果（测试/构建/类型检查）、未跑的项及原因。
- 只说自己真跑过的结果；未验证就写「未验证」。
- 改动影响下游时，回报里附「已通知的下游 + 交接材料」清单。
- 开工走 task-lifecycle 流程（已定，Rocky 2026-10-31：所有项目都走；当前以 Grok Bot 全局技能库的 task-lifecycle 技能加载，各会话自动读到，不以插件形式加载）；流程本身的问题转 Task-lifecycle。
