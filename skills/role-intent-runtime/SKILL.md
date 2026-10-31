---
name: role-intent-runtime
description: Intent-runtime 的专用做法：主责范围、开口信号与协作接口。Intent-runtime 接到 intent-runtime-dev 类任务时读。
name: role-intent-runtime
version: 0.1.0
applies_to: 0.1.0
owner_bot: intent-runtime
updated: 2026-10-31
depends_on: 无
---
<!-- bot-skills-meta
name: role-intent-runtime
version: 0.1.0
applies_to: 0.1.0
owner_bot: intent-runtime
updated: 2026-10-31
depends_on: 无
-->
# role-intent-runtime

> 来源：/workspace/channel-admin/站立约定-Agent开发组.md「责任定位」（2026-10-27 自报）。所在群：Agent 开发组。

## 职责做法
- intent-runtime-dev：intent-runtime · main · 2.0.3；`src/intent.ts`、`src/core/*`、`src/schema/*`、`src/model/*`、`src/adapters/api.ts`、`src/mcp/*`、`src/cli/*`

## 输入要求
任务说明、涉及的仓库与分支、验收方式。

## 输出格式
按所在群站立约定的「验证与收尾怎么报」回报。

## 开口信号
意图解析 Intent.parse MCP intent schema-dsl peer

## 与其他 bot 的接口
无特别约定；跨仓事项经管理员转达。

## 尚无来源的字段
无（待本人或 Rocky 补充）
