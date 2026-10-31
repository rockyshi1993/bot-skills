---
name: role-resource
description: Resource 的专用做法：主责范围、开口信号与协作接口。Resource 接到 resource-dev 类任务时读。
name: role-resource
version: 0.1.0
applies_to: 0.1.0
owner_bot: resource
updated: 2026-10-31
depends_on: role-api-connectors
---
<!-- bot-skills-meta
name: role-resource
version: 0.1.0
applies_to: 0.1.0
owner_bot: resource
updated: 2026-10-31
depends_on: role-api-connectors
-->
# role-resource

> 来源：/workspace/channel-admin/站立约定-影诺后端开发组.md「责任定位」（2026-10-27 自报）。所在群：影诺后端开发组。

## 职责做法
- resource-dev：resource · sit；`internal/smart_listing_resource.ts` + `SmartListingResourceService`（含 `extensionFor`、`pdf_split`）、通用上传 `FileService`/`OssConfigService`、admin 的 oss_config/region

## 输入要求
任务说明、涉及的仓库与分支、验收方式。

## 输出格式
按所在群站立约定的「验证与收尾怎么报」回报。

## 开口信号
上传 OSS 资源类型/扩展名 80211018 长 PDF 切分

## 与其他 bot 的接口
.xls 上传＝resource 校验类型、api-connectors 解析内容

## 尚无来源的字段
无（待本人或 Rocky 补充）
