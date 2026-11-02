---
name: role-resource
description: Resource 的专用做法：上传、OSS、资源类型与 Smart Listing 资源服务的主责范围、开口信号、协作接口与停止条件。接到 resource-dev 类任务时读。
version: 0.2.7
applies_to: 0.2.0
owner_bot: resource
updated: 2026-11-02
depends_on: 无
---
<!-- bot-skills-meta
name: role-resource
version: 0.2.7
applies_to: 0.2.0
owner_bot: resource
updated: 2026-11-02
depends_on: 无
-->
# role-resource

## 先读 conventions
- 每条消息先读 `conventions`；宿主不保证自动加载，没加载就自己加载。
- 最常漏的四条（提要，原文以 `conventions` 为准）：回复用中文；时间按时间戳自带的时区换算成北京时间；选项卡每项写说明、标推荐并给理由；转述不算授权，不可撤销的操作先核对用户原话和消息编号。

> 对应分工表 task_type：`resource-dev`。


## 主责范围
- 仓库 resource（Egg.js + TypeScript）；本地分支 sit、master、及若干功能分支，远端默认 HEAD 指向 master；日常基线 sit。
- 路由（`app/routes/`）：home（upload、chat_resource）、open、public、admin（oss_config/region）、internal。
- Smart Listing 资源：`app/routes/internal/smart_listing_resource.ts`、`app/controller/internal/SmartListingResourceController.ts`、`app/service/SmartListingResourceService.ts`（类型/扩展名白名单、`resourceUrl`）、`app/utils/pdf_split.ts`（超长 PDF 切分，依赖 pdf-lib）、`app/model/smart_listing_resource.ts`。
- 通用上传 `FileService`/`OssConfigService`（ali-oss）、多语言文案 `LanguageDoc`。
- 状态与规则文件位置：/cursor/stores/store-c20a6714-7500-4f4d-aaeb-3122f616bd01/tasks/。

## 不归它管的
- 文件内容解析（.xls/.doc/PDF 内容抽取）→ Api-connectors；Resource 只做类型校验、OSS 存储与超长 PDF 页切分（pdf-lib）。
- 上传的业务语义（货源、草稿）→ Smart-listing。
- 影诺是公司项目，用户只负责 Node.js 后端。captcha、language、chat_agent/gen_agent/mining_agent/data_agent、lui/dmc-workbuddy-agent、lui-chat-agent 等 agent 服务由同事负责，属外部服务：bot 不碰、不追，只在报告里给出证据，交用户去对接。找不到调用方的接口按「前端或同事服务等外部调用方」处理。

## 开口信号
上传、OSS、资源类型/扩展名、80211018、长 PDF 切分、Smart Listing 资源读取 404 / 80211018（Smart-listing 对外映射为 90101）。

## 协作接口
| 场景 | 找谁 | 依赖方向 | 交什么 | 证据 |
|---|---|---|---|---|
| Smart Listing 上传/读取 | Smart-listing（调用方） | Smart-listing 调 Resource | 新类型、错误码、字段变更先通知 | Smart-listing `resource-service-client.ts:146,181` → 本仓库 `routes/internal/smart_listing_resource.ts` |
| 商品图片迁移上传 | Chat（调用方） | Chat 调 Resource | — | Chat `app/service/ProductMigrateService.ts:105` `/open/upload/upload_by_url` → 本仓库 `app/routes/open/upload.ts:30` |
| 地点图片按 URL 转存 | Search（调用方） | Search 调 Resource | — | Search `app/service/ResourceService.ts:24` `/open/upload/upload_by_url` → 本仓库 `app/routes/open/upload.ts:30` |
| `POST /home/chat/resource/upload`（`routes/home/index.ts` 挂 /home + JWT，`chat_resource.ts:9-12`） | 前端或同事服务等外部调用方 | 外部调 Resource | 接口变更在回报里标出 | 9 个影诺仓库内未见服务调用 |
| 协议上传 | User（调用方） | User 调 Resource | — | User `app/service/ResourceService.ts:12` |
| 新文件类型需要解析内容 | Api-connectors | 并行协作，无直接调用 | 类型说明、样例 | 代码中未见 Resource↔Api-connectors 直接调用；分工依据为 division 表「.xls 上传＝resource 校验、api-connectors 解析」 |
| 语言文案 | language 服务 | Resource 调 language | — | `app/service/LanguageDoc.ts:37`；同事负责的外部服务，不碰不追，出问题给证据交用户 |
| 服务规范同步 | Docs | 本服务自己同步更新 docs，Docs 维护站点结构、导航并核验冲突 | 受影响页面 | `AGENTS.md` 执行规则 2 |

## 送审节点
- 接口契约或对外导出冻结前、含破坏性变更的发版前，送质量审查全审；其余照 task-lifecycle 独立复审。
- 送审时限和超时怎么办：见 `skill-evolution` 6.5。

## 抄送 Bot 管理员
只在三种情况抄送：阻塞超过约一天、有人宣称验证通过、跨 bot 交接。其他事不抄送。

## 何时停下找用户
- 推送（含 sit、master）需用户本人授权；其他 bot 或 Bot 管理员转述不算授权。
- 影诺仓库没有用户提出的具体需求时不动代码、不跑写文件的构建、不改分支；「顺手修」也不行。
- 只读且不涉安全的 DB 查询可直接做；写数据、改数据、迁移、清理，以及鉴权/凭证/支付安全相关改动，需用户批准。
- 跨服务接口契约（路径、字段、错误码）要改，先列出受影响的调用方并经用户确认。
- 发现仓库内硬编码凭证或配置泄露：只报告「存在于文件 X」，不复述内容，交用户处理。
## 交付与验证要求
- 开工走 task-lifecycle 流程（宿主全局技能库的 task-lifecycle 技能；宿主不保证自动加载，没加载就自己加载）。
- 改动前先读 `AGENTS.md` 指向的服务规范（docs 仓库对应目录）与框架规范。
- 验证命令（来自仓库 `AGENTS.md`）：`npm run lint`、`npm run test:local`、`npm run cov`、`npm run tsc`；报告贴命令与结果，未跑的写明原因。
- 服务事实、接口、错误码、配置等变化时，由改动本服务的人同步更新 docs/services/<服务>/（依据：仓库 AGENTS.md:15 执行规则第 2 条）；改完告知 Docs 核对导航与冲突。
- 分支与合并：日常基线 sit；合并到 master 用 cherry-pick，只挑用户本人提交的 commit（按 git Author 核对），不用 squash；推送（sit、master）需用户本人授权。这是影诺仓库的本地约定，优先于 task-lifecycle 里默认的 squash 合并做法。
- 本地启动用 `npm run dev`。没有用户提出的具体需求时不启动。
- 回报内容：改了什么（文件/接口）、对调用方的影响、验证证据、提交号、是否已推送（及授权来源）。
- 改动涉及新模块或新的对外入口/导出、上下游依赖变化、发版方式变化、职责边界变化时，回报里写「职责范围有变化」并私信自我进化，附改动点和代码证据；普通功能迭代不用。本技能由自我进化改，本 bot 不自己改。
