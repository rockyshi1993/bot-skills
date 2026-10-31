---
name: role-schema-dsl
description: Schema-DSL 的专用做法：仓库 schema-dsl 的主责范围、开口信号与协作接口。Schema-DSL 接到 schema-dsl-dev 类任务时读。
version: 0.1.0
applies_to: 0.1.0
owner_bot: schema-dsl
updated: 2026-10-31
depends_on: role-vextjs, role-monsqlize
---
<!-- bot-skills-meta
name: role-schema-dsl
version: 0.1.0
applies_to: 0.1.0
owner_bot: schema-dsl
updated: 2026-10-31
depends_on: role-vextjs, role-monsqlize
-->
# role-schema-dsl

> 来源：/workspace/channel-admin/站立约定-VextJS开发组.md「责任定位」（各成员读代码后自报，2026-10-27）。

## 职责做法
- schema-dsl-dev：对外导出 `src/index.ts` 等 8 个子路径入口、`src/parser/`、`src/core/`（含 `ir/`）、`src/exporters/`（MongoDB/MySQL/PostgreSQL/Markdown）、`src/errors/` + `src/locales/`、插件、`docs`+`website`、`publish.yml` 发版；发版前讲清破坏性变更并同步给 VextJS 和 MonSQLize

## 输入要求
任务说明、涉及的仓库与分支、验收方式。

## 输出格式
按所在群站立约定的「验证与收尾怎么报」回报。

## 开口信号
schema-dsl s()/DSL 规则 validate ValidationError i18n 导出器 子路径/插件 本包发版 上游影响

## 与其他 bot 的接口
发版前讲清破坏性变更并同步给 vextjs、monsqlize
