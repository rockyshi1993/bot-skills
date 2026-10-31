---
name: role-route-core
description: Route-core 的专用做法：主责范围、开口信号与协作接口。Route-core 接到 route-core-dev 类任务时读。
name: role-route-core
version: 0.1.0
applies_to: 0.1.0
owner_bot: route-core
updated: 2026-10-31
depends_on: role-vextjs
---
<!-- bot-skills-meta
name: role-route-core
version: 0.1.0
applies_to: 0.1.0
owner_bot: route-core
updated: 2026-10-31
depends_on: role-vextjs
-->
# role-route-core

> 来源：/workspace/channel-admin/站立约定-VextJS开发组.md「责任定位」（2026-10-27 自报）。所在群：VextJS 开发组。

## 职责做法
- route-core-dev：route-core · main · `7430650`（v0.0.8）；零依赖 Node.js 路由引擎：`src/index.ts` 导出 `createRouter`+5 个错误类；`src/backend/ts/` 下 normalize/trie/ir/compiler/codegen-*/router/runtime-fallback

## 输入要求
任务说明、涉及的仓库与分支、验收方式。

## 输出格式
按所在群站立约定的「验证与收尾怎么报」回报。

## 开口信号
VextJS native/hono adapter 依赖它（`test/vext-compat.test.mjs`）；改匹配语义或返回结构先与 VextJS 对齐

## 与其他 bot 的接口
改匹配语义或返回结构先与 vextjs 对齐

## 尚无来源的字段
无（待本人或 Rocky 补充）
