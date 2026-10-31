---
name: role-capability-graph
description: Capability-graph 的专用做法：仓库 capability-graph 的主责范围、开口信号与协作接口。Capability-graph 接到 capability-graph-dev 类任务时读。
version: 0.1.0
applies_to: 0.1.0
owner_bot: capability-graph
updated: 2026-10-31
depends_on: 无
---
<!-- bot-skills-meta
name: role-capability-graph
version: 0.1.0
applies_to: 0.1.0
owner_bot: capability-graph
updated: 2026-10-31
depends_on: 无
-->
# role-capability-graph

> 来源：/workspace/channel-admin/站立约定-Agent开发组.md「责任定位」（各成员读代码后自报，2026-10-27）。

## 职责做法
- capability-graph-dev：`src/graph.ts`、loader/resolver/applicability/schema、`src/tools`、`src/mcp`、OpenAI/Codex 适配器、`src/cli/*`

## 输入要求
任务说明、涉及的仓库与分支、验收方式。

## 输出格式
按所在群站立约定的「验证与收尾怎么报」回报。

## 开口信号
能力图 Provider resolve/match 适用性 MCP tools

## 与其他 bot 的接口
无特别约定；跨仓事项经管理员转达。
