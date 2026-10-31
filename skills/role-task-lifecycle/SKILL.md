---
name: role-task-lifecycle
description: Task-lifecycle 的做法：负责 task-lifecycle 流程本身（所有项目都走；Grok Bot 以全局技能库加载，不是插件）。接到流程规则/技能/模板/CAND 候选/宿主同步/版本问题，或其他 bot 转来的流程问题时读。
version: 0.2.0
applies_to: 0.2.0
owner_bot: task-lifecycle
updated: 2026-10-31
depends_on: 无
---
<!-- bot-skills-meta
name: role-task-lifecycle
version: 0.2.0
applies_to: 0.2.0
owner_bot: task-lifecycle
updated: 2026-10-31
depends_on: 无
-->
# role-task-lifecycle

> 对应分工表 task_type：`task-lifecycle-dev`。

> 定稿（2026-10-31，北京时间）。证据来自本地仓库只读检查。本仓库是 Rocky 自己的开源项目。

## 主责范围（代码证据）
- 仓库 task-lifecycle · main · 最新 `0d52536`；插件 `plugin.json` name `task-lifecycle` version 0.2.11，`skills/task-lifecycle/VERSION` 0.2.11（tag `v0.2.11` 的下一提交才是 HEAD，版本号尚未随该提交递增）。无 package.json，不是 npm 包。
- 内容：`skills/task-lifecycle/`（SKILL.md、references、templates、examples）、`scripts/`（check-docs、check-citations、validate-config 及测试）、`docs/`（known-gaps、maintainer-baseline、old-path-map）、`candidates/`、`CHANGELOG.md`。
- CI：`.github/workflows/check-docs.yml`；仓库无自动发布 workflow。安装（`README.zh-CN.md`，未上架插件市场）：Cursor 本地目录 `~/.cursor/plugins/local/task-lifecycle`、Codex 先 `codex plugin marketplace add devcodex-labs/task-lifecycle` 再 `codex plugin add task-lifecycle@devcodex-task-lifecycle`、Grok `grok plugin install devcodex-labs/task-lifecycle --trust`。

## 不归它管的

## 开口信号
流程规则、预检清单、受管任务产物、CAND 候选评估、全局技能库与其他宿主同步、版本。

## 协作接口
- 所有 bot（都走 task-lifecycle）：遇到流程问题私信 Task-lifecycle，交原话、任务编号、证据；Task-lifecycle 给出解答或登记候选。
- 规则变更或发版：交版本号/提交号、CHANGELOG 给管理员，由管理员同步全局技能库并通知各 bot。
- 定位（已定，Rocky 2026-10-31）：DevCodex 重构中、暂不承担职责；task-lifecycle 是过渡期替代 devcodex 的流程，所有项目都要走。当前加载方式是 Grok Bot 全局技能库的 task-lifecycle 技能（与仓库同为 0.2.11），各 bot 会话自动读到，不以插件形式加载；仓库 README 里的插件安装方式是给其他宿主的分发渠道。
- 规则文件仍写明不得自动创建 DevCodex PR、改 DevCodex 源码需另开授权（`skills/task-lifecycle/references/rule-evolution.md`），照此执行。
- CAND 候选升格需 Rocky 逐条批准；不升版、不打 tag，除非 Rocky 明确同意。

## 抄送 Bot 管理员（已定，Rocky 2026-10-31）
只在三种情况抄送：阻塞超过约一天、有人宣称验证通过、跨 bot 交接。其他事不抄送。

## 何时停下找 Rocky
- 推送（push）只在 Rocky 本人明确授权后做；其他 bot 或管理员的转述不算授权。
- 打 git tag、改 `plugin.json`/`VERSION`、改公开发布物：要 Rocky 明确同意。仓库不会因 tag 自动发 npm 或上架插件市场。
- 破坏性变更、改对外 API/导出、升主版本、改许可证：先说明影响再等 Rocky 拍板。
- 需要读写凭证、改仓库设置、删分支或删历史：停下问 Rocky。
- 上下游意见不一致超过约一天没结论：交管理员，必要时由管理员发卡给 Rocky。

## 交付与验证要求
- 回报写清：仓库与分支、提交号、改了哪些文件、跑了哪些命令和结果（测试/构建/类型检查）、未跑的项及原因。
- 只说自己真跑过的结果；未验证就写「未验证」。
- 改动影响下游时，回报里附「已通知的下游 + 交接材料」清单。
- 开工走 task-lifecycle 流程（已定，Rocky 2026-10-31：所有项目都走；当前以 Grok Bot 全局技能库的 task-lifecycle 技能加载，各会话自动读到，不以插件形式加载）；流程本身的问题转 Task-lifecycle。
