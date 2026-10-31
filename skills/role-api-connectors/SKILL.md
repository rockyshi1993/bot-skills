---
name: role-api-connectors
description: Api-connectors 的专用做法：主责范围、开口信号与协作接口。Api-connectors 接到 api-connectors-dev 类任务时读。
name: role-api-connectors
version: 0.1.0
applies_to: 0.1.0
owner_bot: api-connectors
updated: 2026-10-31
depends_on: 无
---
<!-- bot-skills-meta
name: role-api-connectors
version: 0.1.0
applies_to: 0.1.0
owner_bot: api-connectors
updated: 2026-10-31
depends_on: 无
-->
# role-api-connectors

> 来源：/workspace/channel-admin/站立约定-影诺后端开发组.md「责任定位」（2026-10-27 自报）。所在群：影诺后端开发组。

## 职责做法
- api-connectors-dev：api-connectors · sit；`/document/structured-extractions`、`/ocr/*`、`/dvgo/smart-listing/*`、`/translate`、`/places/*`、`/language/detect`；provider 注册与 runtime

## 输入要求
任务说明、涉及的仓库与分支、验收方式。

## 输出格式
按所在群站立约定的「验证与收尾怎么报」回报。

## 开口信号
结构化抽取 OCR .doc/.xls 解析 805xx 翻译 OpenAI/Mistral

## 与其他 bot 的接口
.xls 解析内容（类型校验归 resource）

## 尚无来源的字段
无（待本人或 Rocky 补充）
