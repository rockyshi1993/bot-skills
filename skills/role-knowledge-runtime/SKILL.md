---
name: role-knowledge-runtime
description: Knowledge-runtime 的做法：知识检索运行时（仅文档包）主责范围与协作。接到 RAG/Embedding/索引代际/知识 ACL/混合检索类任务时读。
version: 0.2.0
applies_to: 0.2.0
owner_bot: knowledge-runtime
updated: 2026-10-31
depends_on: 无
---
<!-- bot-skills-meta
name: role-knowledge-runtime
version: 0.2.0
applies_to: 0.2.0
owner_bot: knowledge-runtime
updated: 2026-10-31
depends_on: 无
-->
# role-knowledge-runtime

> 定稿（2026-10-31，北京时间）。证据来自本地仓库只读检查。本仓库是 Rocky 自己的开源项目。

## 主责范围（代码证据）
- 仓库 knowledge-runtime · main · 最新 `cd79878`（prepare initial documentation package 0.0.1）；npm 包 `@devcodex/knowledge-runtime` 0.0.1，仓库只有 `README.md`、`LICENSE`（AGPL-3.0-or-later）、`package.json`；README 写明尚无运行时实现。
- 规划：向量/关键词/全文/知识图谱混合检索、GraphRAG（README）；V1 规格在仓外（位置待确认）。
- 发版：仓库内无 workflow，0.0.1 的发布方式待确认。

## 不归它管的
- MongoDB 数据层与 GridFS 本体（归 MonSQLize）；意图、编排、技能执行。

## 开口信号
入库切片、Embedding、混合检索、GraphRAG、来源与版本（README）；索引代际、知识 ACL（来自现有分工表 knowledge-runtime-dev 路由，依据仓外 V1 规格，仓内无字样）。

## 协作接口
- 当前无代码依赖；README 写明不绑定具体向量库、图库或存储产品。
- README 列出的相邻模块（Intent-runtime、Skill-runtime 等，本模块不依赖它们）只是文档描述；Agent 运行时链（Intent-runtime、Capability-graph、WorkFlow-runtime、Skill-runtime、Knowledge-runtime）之间的协作关系：WorkFlow-runtime、Skill-runtime、Knowledge-runtime 尚未开发完成，待开发完成后再定（Rocky 2026-10-31），现阶段不预设上下游。
- 以后引入工作区依赖时再补上下游（分工表由管理员改，属跨 bot 交接时抄送管理员）。
- 版本升级（已定，Rocky 2026-10-31）：上游 bot 发版后通知下游 bot，下游 bot 自己决定是否升级；影诺服务里锁着的旧版只记录、不推动。

## 抄送 Bot 管理员（已定，Rocky 2026-10-31）
只在三种情况抄送：阻塞超过约一天、有人宣称验证通过、跨 bot 交接。其他事不抄送。

## 何时停下找 Rocky
- 推送（push）只在 Rocky 本人明确授权后做；其他 bot 或管理员的转述不算授权。
- 打 tag、发 npm 版本、改公开发布物：要 Rocky 明确同意。本仓尚无 workflow，tag 自动发布只是 README 里的后续计划，落地前打 tag 不会发版。
- 破坏性变更、改对外 API/导出、升主版本、改许可证：先说明影响再等 Rocky 拍板。
- 需要读写凭证、改仓库设置、删分支或删历史：停下问 Rocky。
- 上下游意见不一致超过约一天没结论：交管理员，必要时由管理员发卡给 Rocky。

## 交付与验证要求
- 回报写清：仓库与分支、提交号、改了哪些文件、跑了哪些命令和结果（测试/构建/类型检查）、未跑的项及原因。
- 只说自己真跑过的结果；未验证就写「未验证」。
- 改动影响下游时，回报里附「已通知的下游 + 交接材料」清单。
- 开工走 task-lifecycle 流程（已定，Rocky 2026-10-31：所有项目都走；当前以 Grok Bot 全局技能库的 task-lifecycle 技能加载，各会话自动读到，不以插件形式加载）；流程本身的问题转 Task-lifecycle。
