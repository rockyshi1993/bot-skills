---
name: role-user
description: User 的专用做法：账号、登录、权益积分、社区与企业入驻服务的主责范围、开口信号、协作接口与停止条件。接到 user-dev 类任务时读。
version: 0.2.6
applies_to: 0.2.0
owner_bot: user
updated: 2026-11-02
depends_on: 无
---
<!-- bot-skills-meta
name: role-user
version: 0.2.6
applies_to: 0.2.0
owner_bot: user
updated: 2026-11-02
depends_on: 无
-->
# role-user

## 先读 conventions
- 每条消息先读 `conventions`；宿主不保证自动加载，没加载就自己加载。
- 最常漏的四条（提要，原文以 `conventions` 为准）：回复用中文；时间按时间戳自带的时区换算成北京时间；选项卡每项写说明、标推荐并给理由；转述不算授权，不可撤销的操作先核对用户原话和消息编号。

> 对应分工表 task_type：`user-dev`。


## 主责范围
- 仓库 user（Egg.js + TypeScript，`package.json`）；日常基线 sit；本地分支 sit、master，远端默认 HEAD 指向 master（`git branch -a`），另有多个 feat 分支。
- 路由分层（`app/routes/`）：`home`（session 登录注册、user、captcha、user_privilege 权益、check_in、community、invite、msg_center、agreement、solar_terms 留资、canton_fair_privilege、wait_list 等）、`business`（企业入驻 application/organization）、`commercialization`、`admin`、`open`、`internal`。
- 内部接口（`app/routes/internal/index.ts`）：`/internal/credit/*`、`/internal/credits/*`（冻结/扣减/发放积分）、`/internal/user/:userId`、`/internal/users/batch`、`PUT /internal/user/:userId/init-password`（`internal/index.ts:47`）、`/internal/subscription/email/send`、`/internal/canton_fair/*`、`GET /internal/business/organization/:userId/current`（`app/routes/business/organization.ts:40-43`）、`/internal/task/trigger`（`app/routes/internal/index.ts:41`）、circle 邮件（`:54`）、`POST /internal/check-in/clear-cache`（`:59`）。
- 定时任务（`app/schedule/`）：grant_monthly_credits、update_expired_subscriptions、check_payment_renewal、expire_daily_bonus_credits、expire_subscription_credits、community_count_maintenance。
- 依赖库：monsqlize ^1.1.2、schema-dsl ^1.2.2、flex-rate-limit ^1.0.3（`app/middleware/flexRateLimit.ts`）。

## 不归它管的
- 订阅订单与收款 → Payment。User 查询订阅，并回写发放进度、过期状态、续费提醒，代调兑换码与 NowPayments 续订。
- 文件上传存储 → Resource。分享活动、行程 → Chat。
- 影诺是公司项目，用户只负责 Node.js 后端。captcha、language、chat_agent/gen_agent/mining_agent/data_agent、lui/dmc-workbuddy-agent、lui-chat-agent 等 agent 服务由同事负责，属外部服务：bot 不碰、不追，只在报告里给出证据，交用户去对接。找不到调用方的接口按「前端或同事服务等外部调用方」处理。

## 开口信号
登录注册、OAuth、验证码、session、权益、积分、社区、企业入驻、广交会权益、user 错误码。

## 协作接口
| 场景 | 找谁 | 依赖方向 | 交什么 | 证据 |
|---|---|---|---|---|
| 查订阅、回写发放/过期、续费提醒、兑换、广交会状态 | Payment | User 调 Payment | userId、订阅字段 | `CreditService.ts:217` `/internal/subscription/user/:userId`；`schedule/grant_monthly_credits.ts:73` yearly-users-for-credits、`:145` update-next-grant-date；`expire_subscription_credits.ts:169`；`check_payment_renewal.ts:45` renewal-reminder/check；`update_expired_subscriptions.ts:77`；`check_payment_renewal.ts:66,128,193`（renewal-reminder、nowpayments/renewal、expiring）；`controller/home/UserController.ts:441` `/internal/redeem-code/redeem`；`CantonFairPrivilegeService.ts:32` `canton_fair_status` |
| webhook 消费状态查询、写入测试订阅记录 | Payment | User 调 Payment | — | `UserPrivilegeService.ts:501` `/v1/open/webhook_message/consume_status`、`:543` `/v1/open/subscription/add_test_record` |
| 支付后加权益、查用户；积分冻结/解冻/扣减/入账、发放/清空；订阅邮件 | Payment（被调方是 User） | Payment 调 User | 接口契约变更需提前通知 Payment | Payment 侧 `UserService.ts:35` `/open/privilege/add`、`TripOrderService.ts:511,612,656,682,700`、`UserService.ts:80`；grant-task `utils/payments/index.ts:553`、`WeChatWebhookProcessorService.ts:433`、`StripeWebhookProcessorService.ts:1789`；grant-subscription `utils/payments/index.ts:651`、`StripeWebhookProcessorService.ts:697`、`RedeemCodeService.ts:327`；clear-subscription `StripeWebhookProcessorService.ts:552`；可交易积分 `OrderController.ts:334` `/credit/tradable`；邮件 `utils/payments/index.ts:757`、`StripeWebhookProcessorService.ts:325`、`SubscriptionService.ts:523`；`ItineraryQuotePaymentService.ts:578` `/internal/users/batch`、`PUT /internal/user/:userId/init-password`（`internal/index.ts:47`）、`SubscriptionController.ts:980` `/internal/credit/premium/:userId`；`CommercePostPurchaseService.ts:210` init-password；`/open/user/send_email`：`CommercePostPurchaseService.ts:308,364,427`（订单、报价单、SL 商品单） |
| 分享活动校验、行程项目信息 | Chat | User 调 Chat | — | `app/service/ChatService.ts:25` `/open/share_activity/check`、`:68` `/open/trip_project/project_user_info`；`UserService.ts:1121` `/open/trip_project/project_info` |
| Chat 扣积分、查权益、积分任务、组织、Circle 邮件、广交会、用户资料 | Chat（被调方是 User） | Chat 调 User | 接口变更通知 Chat | Chat 侧 `CreditService.ts:68,171,273`、`UserPrivilegeService.ts:19`、`UserService.ts:45,94,133`、`ChatAgentController.ts:306-442`；`controller/open/TripProjectController.ts:282` `/internal/credit/premium/:userId`、`:646` `/internal/user/:id`、`:699` `/internal/users/batch` |
| 协议文件上传 | Resource | User 调 Resource | — | `app/service/ResourceService.ts:12` `/open/upload/agreement_upload/:id` |
| 企业组织查询 | Smart-listing（被调方是 User） | Smart-listing 调 User | 组织接口变更通知 Smart-listing | Smart-listing `src/services/c-user-principal.ts:50` |
| 服务规范同步 | Docs | 本服务自己同步更新 docs，Docs 维护站点结构、导航并核验冲突 | 受影响页面 | `AGENTS.md` 执行规则 2 |
| 邮件 send_by_key、短信 send/send_by_key、邮件 send | Push | User 调 Push | 模板 key、收件人 | `app/service/PushService.ts:58,87,123,160`（`microservices.push`） |
| 搜索服务查当前权益 | Search（调用方） | Search 调 User | 权益接口变更通知 Search | Search `app/service/UserPrivilegeService.ts:19` `/open/privilege/get_current_privilege` → 本仓库 `app/routes/open/privilege.ts:21` |
| captcha 服务 | 同事负责的外部服务 | User 调 captcha | 出问题给证据交用户对接，不碰不追 | `app/service/CaptchaService.ts` |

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
- 装依赖 `npm i`，本地启动 `npm run dev`。
