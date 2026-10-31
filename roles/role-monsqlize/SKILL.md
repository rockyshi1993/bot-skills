---
name: role-monsqlize
description: MonSQLize 的专用做法：仓库 monSQLize 的主责范围、开口信号与协作接口。MonSQLize 接到 monsqlize-dev 类任务时读。
version: 0.1.0
applies_to: 0.1.0
owner_bot: monsqlize
updated: 2026-10-31
depends_on: 无
---
<!-- bot-skills-meta
name: role-monsqlize
version: 0.1.0
applies_to: 0.1.0
owner_bot: monsqlize
updated: 2026-10-31
depends_on: 无
-->
# role-monsqlize

> 来源：/workspace/channel-admin/站立约定-VextJS开发组.md「责任定位」（各成员读代码后自报，2026-10-27）。

## 职责做法
- monsqlize-dev：`src/entry/index.ts`、`src/adapters/mongodb/*`、`src/capabilities/*`、`src/core/*`、`src/cli`、docs 与发版 workflows

## 输入要求
任务说明、涉及的仓库与分支、验收方式。

## 输出格式
按所在群站立约定的「验证与收尾怎么报」回报。

## 开口信号
MongoDB 数据层 Search/Vector 索引 GridFS writePathPolicy 本包发版

## 与其他 bot 的接口
改 monSQLize 本体
