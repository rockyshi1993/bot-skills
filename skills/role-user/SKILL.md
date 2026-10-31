---
name: role-user
description: User 的专用做法：主责范围、开口信号与协作接口。User 接到 user-dev 类任务时读。
name: role-user
version: 0.1.0
applies_to: 0.1.0
owner_bot: user
updated: 2026-10-31
depends_on: 无
---
<!-- bot-skills-meta
name: role-user
version: 0.1.0
applies_to: 0.1.0
owner_bot: user
updated: 2026-10-31
depends_on: 无
-->
# role-user

> 来源：/workspace/channel-admin/站立约定-影诺后端开发组.md「责任定位」（2026-10-27 自报）。所在群：影诺后端开发组。

## 职责做法
- user-dev：user · master（另 sit/uat）；`app/routes/home/session.ts` 登录注册、`user.ts` 账号、`commercialization` 与 `internal/credit` 权益积分、`community`、`business` 入驻、验证码/协议/邀请/消息/24节气留资

## 输入要求
任务说明、涉及的仓库与分支、验收方式。

## 输出格式
按所在群站立约定的「验证与收尾怎么报」回报。

## 开口信号
登录注册 OAuth 验证码 session 权益积分 社区 入驻 user 错误码

## 与其他 bot 的接口
无特别约定；跨仓事项经管理员转达。

## 尚无来源的字段
无（待本人或 Rocky 补充）
