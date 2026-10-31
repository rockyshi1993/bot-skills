---
name: role-payment
description: Payment 的专用做法：主责范围、开口信号与协作接口。Payment 接到 payment-dev 类任务时读。
name: role-payment
version: 0.1.0
applies_to: 0.1.0
owner_bot: payment
updated: 2026-10-31
depends_on: 无
---
<!-- bot-skills-meta
name: role-payment
version: 0.1.0
applies_to: 0.1.0
owner_bot: payment
updated: 2026-10-31
depends_on: 无
-->
# role-payment

> 来源：/workspace/channel-admin/站立约定-影诺后端开发组.md「责任定位」（2026-10-27 自报）。所在群：已移出影诺后端开发组（2026-10-28），仍是在用 bot。

## 职责做法
- payment-dev：gfai-payment-service · sit；`/v1/home` 订阅/订单/账单/优惠券/兑换码、`/v1/webhook/{stripe,wechat,nowpayments}`、internal 订购与 trip 校验、`service/psp/*`

## 输入要求
任务说明、涉及的仓库与分支、验收方式。

## 输出格式
按所在群站立约定的「验证与收尾怎么报」回报。

## 开口信号
支付 Stripe 微信 NowPayments 订阅 webhook 订单 积分包

## 与其他 bot 的接口
承接 smart-listing 发起的 SL 商品支付

## 尚无来源的字段
无（待本人或 Rocky 补充）
