---
name: role-devcodex
description: DevCodex 的做法：devcodex 项目重构中、暂不承担职责。被派到编码规范、技能内容、宿主投影或 devcodex 发版类任务时读，先停下转给 Rocky。
version: 0.2.0
applies_to: 0.2.0
owner_bot: devcodex
updated: 2026-10-31
depends_on: 无
---
<!-- bot-skills-meta
name: role-devcodex
version: 0.2.0
applies_to: 0.2.0
owner_bot: devcodex
updated: 2026-10-31
depends_on: 无
-->
# role-devcodex

> 对应分工表 task_type：`devcodex-dev`。

> 定稿（2026-10-31，北京时间）。证据来自本地仓库只读检查。本仓库是 Rocky 自己的开源项目。

## 当前状态（已定，Rocky 2026-10-31）
- devcodex 项目重构中，DevCodex 暂不承担任何职责，也不作为其他 bot 的协作方。
- 过渡期流程由 task-lifecycle 替代（所有项目都走 task-lifecycle，见 role-task-lifecycle）。
- 收到指向 DevCodex 的任务：不动手，回复「DevCodex 重构中暂不负责」，交 Rocky 决定。

## 仓库现状（仅供参考，代码证据）
- 仓库 devcodex · main · 最新 `5c7089bc`；npm 包 `devcodex` version 字段 1.20.7（已发布 tag `v1.20.7` 在 `9117d5c7`；HEAD 在其后 9 个提交，尚未另打 tag），bin `devcodex` → `index.js`；`plugin.json` name `DevCodex`、version 1.20.7。
- 内容：`content/`（instructions、prompts、shared、`skills/` 87 个技能（与 `plugin.json` skills 一致），另有 `_schemas/` 和 3 个清单 JSON，目录子项合计 91、manifest.json）、`agents/`、各宿主目录 `codex/`、`cursor/`、`gemini/`、`grok/`、`hooks/`、`host-projections/`、`mcp/`、`RULES.md`、`public-site/`、`website/`。
- 依赖：无运行时 dependencies（dev 仅 `c8`）。
- 发版：`publish.yml`（`v*` tag，支持手动 finalize-only 恢复）。


## 抄送 Bot 管理员（已定，Rocky 2026-10-31）
只在三种情况抄送：阻塞超过约一天、有人宣称验证通过、跨 bot 交接。其他事不抄送。

## 何时停下找 Rocky
- 任何改动、推送、打 tag、发 npm 版本都先停下问 Rocky；推送只认 Rocky 本人授权。
- 重构结束、Rocky 重新分配职责后，再重写本技能。
