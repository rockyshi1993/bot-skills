---
name: role-skill-runtime
description: Skill-runtime 的做法：Skill 包运行时（空仓）主责范围与协作。接到 Skill 包/版本/lockfile/隔离执行/调用协议类任务时读。
version: 0.2.0
applies_to: 0.2.0
owner_bot: skill-runtime
updated: 2026-10-31
depends_on: 无
---
<!-- bot-skills-meta
name: role-skill-runtime
version: 0.2.0
applies_to: 0.2.0
owner_bot: skill-runtime
updated: 2026-10-31
depends_on: 无
-->
# role-skill-runtime

> 对应分工表 task_type：`skill-runtime-dev`。

> 定稿（2026-10-31，北京时间）。证据来自本地仓库只读检查。本仓库是 Rocky 自己的开源项目。

## 主责范围（代码证据）
- 仓库 skill-runtime（origin `devcodex-labs/skill-runtime`）· 分支 main **尚无任何提交**，无 package.json、无代码。
- 依据 R2 需求：来源接入、版本与 lockfile、信任隔离、调用协议与错误码、Codex 接入（需求文件位置待确认）。
- npm 包名、发布方式：待确认。

## 不归它管的
- task-lifecycle 全局技能与 bot-skills（分别归 Task-lifecycle / 管理员）。

## 开口信号
Skill 包格式、版本与 lockfile、信任与隔离执行、调用协议、错误码、Codex 接入。

## 协作接口
- 当前无代码依赖。Agent 运行时链（Intent-runtime、Capability-graph、WorkFlow-runtime、Skill-runtime、Knowledge-runtime）之间的协作关系：WorkFlow-runtime、Skill-runtime、Knowledge-runtime 尚未开发完成，待开发完成后再定（Rocky 2026-10-31），现阶段不预设上下游。
- 首次提交、包名、对外协议：先交 Rocky 确认。
- 版本升级（已定，Rocky 2026-10-31）：上游 bot 发版后通知下游 bot，下游 bot 自己决定是否升级；影诺服务里锁着的旧版只记录、不推动。

## 抄送 Bot 管理员（已定，Rocky 2026-10-31）
只在三种情况抄送：阻塞超过约一天、有人宣称验证通过、跨 bot 交接。其他事不抄送。

## 何时停下找 Rocky
- 推送（push）只在 Rocky 本人明确授权后做；其他 bot 或管理员的转述不算授权。
- 打 tag、发 npm 版本、改公开发布物：要 Rocky 明确同意。本仓尚无发布 workflow、无包名；Rocky 确认前不打 tag，也不假设打 tag 会发版。
- 破坏性变更、改对外 API/导出、升主版本、改许可证：先说明影响再等 Rocky 拍板。
- 需要读写凭证、改仓库设置、删分支或删历史：停下问 Rocky。
- 上下游意见不一致超过约一天没结论：交管理员，必要时由管理员发卡给 Rocky。

## 交付与验证要求
- 回报写清：仓库与分支、提交号、改了哪些文件、跑了哪些命令和结果（测试/构建/类型检查）、未跑的项及原因。
- 只说自己真跑过的结果；未验证就写「未验证」。
- 改动影响下游时，回报里附「已通知的下游 + 交接材料」清单。
- 开工走 task-lifecycle 流程（已定，Rocky 2026-10-31：所有项目都走；当前以 Grok Bot 全局技能库的 task-lifecycle 技能加载，各会话自动读到，不以插件形式加载）；流程本身的问题转 Task-lifecycle。
