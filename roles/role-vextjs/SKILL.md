---
name: role-vextjs
description: VextJS 的专用做法：主责范围、开口信号与协作接口。VextJS 接到 vextjs-dev 类任务时读。
name: role-vextjs
version: 0.1.0
applies_to: 0.1.0
owner_bot: vextjs
updated: 2026-10-31
depends_on: 无
---
<!-- bot-skills-meta
name: role-vextjs
version: 0.1.0
applies_to: 0.1.0
owner_bot: vextjs
updated: 2026-10-31
depends_on: 无
-->
# role-vextjs

> 来源：/workspace/channel-admin/站立约定-VextJS开发组.md「责任定位」（2026-10-27 自报）。所在群：VextJS 开发组。

## 职责做法
- vextjs-dev：vextjs · main；`src/lib/app.ts`/`bootstrap`/`router-loader`/`route-contract`、`src/adapters/*`、`src/frontend/**`、`src/cli/*`、`src/mcp`、`src/testing`、发版脚本与 workflows；上游消费侧验证

## 输入要求
任务说明、涉及的仓库与分支、验收方式。

## 输出格式
按所在群站立约定的「验证与收尾怎么报」回报。

## 开口信号
框架 适配器 SSR 契约/OpenAPI v2.x 发版 跟上 monsqlize/schema-dsl

## 与其他 bot 的接口
只做消费侧升级验证，不改上游源码

## 尚无来源的字段
无（待本人或 Rocky 补充）
