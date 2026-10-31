---
name: role-smart-listing
description: Smart-listing 的专用做法：主责范围、开口信号与协作接口。Smart-listing 接到 smart-listing-dev 类任务时读。
name: role-smart-listing
version: 0.1.0
applies_to: 0.1.0
owner_bot: smart-listing
updated: 2026-10-31
depends_on: role-payment
---
<!-- bot-skills-meta
name: role-smart-listing
version: 0.1.0
applies_to: 0.1.0
owner_bot: smart-listing
updated: 2026-10-31
depends_on: role-payment
-->
# role-smart-listing

> 来源：/workspace/channel-admin/站立约定-影诺后端开发组.md「责任定位」（2026-10-27 自报）。所在群：影诺后端开发组。

## 职责做法
- smart-listing-dev：smart-listing · sit；`resource-upload` 转发、`source-intake` 货源、`parse`/`draft`、`solar-terms`、`publish`、询盘/行程报价、`contracts/BE-OPENAPI-v1` 错误码

## 输入要求
任务说明、涉及的仓库与分支、验收方式。

## 输出格式
按所在群站立约定的「验证与收尾怎么报」回报。

## 开口信号
智能上架 货源 草稿 902xx/90601 24节气 发布 询盘

## 与其他 bot 的接口
SL 商品支付由 smart-listing 发起、payment 承接

## 尚无来源的字段
无（待本人或 Rocky 补充）
