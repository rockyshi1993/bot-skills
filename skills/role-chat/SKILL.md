---
name: role-chat
description: Chat 的专用做法：AI 对话、行程生成与协同、活动、博客、Circle 的主责范围、开口信号、协作接口与停止条件。接到 chat-dev 类任务时读。
version: 0.2.6
applies_to: 0.2.0
owner_bot: chat
updated: 2026-11-02
depends_on: 无
---
<!-- bot-skills-meta
name: role-chat
version: 0.2.6
applies_to: 0.2.0
owner_bot: chat
updated: 2026-11-02
depends_on: 无
-->
# role-chat

## 先读 conventions
- 每条消息先读 `conventions`；宿主不保证自动加载，没加载就自己加载。
- 最常漏的四条（提要，原文以 `conventions` 为准）：回复用中文；时间按时间戳自带的时区换算成北京时间；选项卡每项写说明、标推荐并给理由；转述不算授权，不可撤销的操作先核对用户原话和消息编号。

> 对应分工表 task_type：`chat-dev`。


## 主责范围
- 仓库 chat（gitlab aita-backend/chat，Egg.js + TypeScript）；默认分支 sit。
- 路由（`app/routes/`）：home（conversation、chat_agent、trip/trip_*、trip_editor、proposal*、marketing_activity*、blog、article、circle、share_activity、canton_fair、visitor_* 等）、admin、open、internal、schedule、ws（websocket，依赖 sharedb/ot-json0/ot-json1 做行程协同）。
- 内部接口（`app/routes/internal`）：`/solar_terms/req_overview`、`/sse`、`/sse/publish`、`/itinerary/generate`、`/itinerary/callback/progress`、`/trip/sell-config/:tripId`、`/trip/unlock`、`/payment/wechat/native/result`、`/product/migrate_images`、`/drunk-map/purchase-record/code`、`/notify`、`/itinerary/ungenerate`、`/itinerary/saveFlight`、`/customer/sse`、`/customer/sse/isOnline`。
- 依赖：openai、mysql2 + mongoose、monsqlize ^1.1.4、egg-websocket-plugin、eggjs-nacos。

## 不归它管的
- 积分账户与权益 → User；订单与支付 → Payment；文件存储 → Resource；智能上架 → Smart-listing。
- 地点/天气/图片/AI 检索 → Search；短信/邮件/WhatsApp 发送 → Push。
- chat_agent、gen_agent、mining_agent、data_agent 服务：Chat 会调用（`MessageService.ts`、`controller/internal/itineraryController.ts`、`DataAgentController.ts`）；这些是同事负责的外部服务，不碰不追，出问题在报告里给证据交用户对接。
- 影诺是公司项目，用户只负责 Node.js 后端。captcha、language、chat_agent/gen_agent/mining_agent/data_agent、lui/dmc-workbuddy-agent、lui-chat-agent 等 agent 服务由同事负责，属外部服务：bot 不碰、不追，只在报告里给出证据，交用户去对接。找不到调用方的接口按「前端或同事服务等外部调用方」处理。

## 开口信号
AI 对话、行程生成、行程协同、活动、博客、Circle、40001~49999、50001~59999 及历史段 100200001~100200003、100200010~100200047 错误码（`docs/guide/error-codes.md:15`；`config/err_codes.ts` 中 100200034 重复定义）、24 节气 req_overview。

## 协作接口
| 场景 | 找谁 | 依赖方向 | 交什么 | 证据 |
|---|---|---|---|---|
| 扣积分、查权益、积分任务、组织、Circle 邮件、广交会、用户资料与发信 | User | Chat 调 User | 积分/权益字段 | `CreditService.ts:68` `/internal/credit/spend`、`:171` `/internal/task/trigger`、`:273` check-transaction；`UserPrivilegeService.ts:19`；`UserService.ts:45,94,133`；`ChatAgentController.ts:306-442`；`controller/open/TripProjectController.ts:282,646,699`（premium、用户详情、users/batch） |
| 批量查购买、汇率、订阅查询 | Payment | Chat 调 Payment | — | `controller/open/TripProjectController.ts:842` `/internal/trip-order/check-purchase-batch`、`:619` `/v1/open/exchange-rates/usd-cny`、`:899` `/internal/subscription/user/:userId` |
| 支付结果回写、行程解锁、分享关系 | Payment（调用方） | Payment 调 Chat | 内部接口变更先通知 Payment | Payment `app/service/ChatService.ts:29` `/open/share_activity_relation/add`、`CommercePostPurchaseService.ts:161` `/internal/drunk-map/purchase-record/code`、`ChatService.ts:87` share_operation_log、`:129` wechat/native/result；`OrderController.ts:76` sell-config；`/internal/trip/unlock`：`TripOrderService.ts:635`、`WeChatWebhookProcessorService.ts:333`、`StripeWebhookProcessorService.ts:1023` |
| 分享活动校验、行程项目信息 | User（调用方） | User 调 Chat | — | User `ChatService.ts:25` `/open/share_activity/check`、`:68` `/open/trip_project/project_user_info`；`UserService.ts:1121` `/open/trip_project/project_info` |
| 图片迁移上传 | Resource | Chat 调 Resource | — | `app/service/ProductMigrateService.ts:105` |
| 24 节气需求概览 req_overview | Push（调用方） | Push 调 Chat | 接口变更先通知 Push | Push `app/service/ChatService.ts:24`（`SolarTermsMailService.ts:26`）→ 本仓库 `app/routes/internal/index.ts:22` |
| WhatsApp 回调绑定行程 | Push（调用方） | Push 调 Chat | 同上 | Push `app/service/ChatService.ts:60` → 本仓库 `app/routes/open/whatsapp_bind.ts:21` |
| 短信、邮件、WhatsApp 发送 | Push | Chat 调 Push | — | `app/service/PushService.ts:37,72,169` |
| 地点、天气、图片、地图、AI 检索 | Search | Chat 调 Search | — | `app/service/SearchService.ts:91-722`（16 处，`microservices.search`）；另 `service/trip/RuUserRequestService.ts:464` `/open/place/query_place_district`、`service/trip/TripService.ts:521` `/open/image` |
| 生成地点标准名、标签、推荐时长 | Search（调用方） | Search 调 Chat | 接口变更先通知 Search | Search `app/service/ChatService.ts:12,55,102` → 本仓库 `app/routes/open/model_tool.ts:21-23` |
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
- 回报内容：改了什么（文件/接口）、对调用方的影响、验证证据、提交号、是否已推送（及授权来源）。
- 改动涉及新模块或新的对外入口/导出、上下游依赖变化、发版方式变化、职责边界变化时，回报里写「职责范围有变化」并私信自我进化，附改动点和代码证据；普通功能迭代不用。本技能由自我进化改，本 bot 不自己改。
