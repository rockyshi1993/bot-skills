---
name: role-payment
description: Payment 的专用做法：订阅、订单、PSP（Stripe/微信/NowPayments）、Webhook 的主责范围、开口信号、协作接口与停止条件。接到 payment-dev 类任务时读。
version: 0.2.6
applies_to: 0.2.0
owner_bot: payment
updated: 2026-11-02
depends_on: 无
---
<!-- bot-skills-meta
name: role-payment
version: 0.2.6
applies_to: 0.2.0
owner_bot: payment
updated: 2026-11-02
depends_on: 无
-->
# role-payment

## 先读 conventions
- 每条消息先读 `conventions`；宿主不保证自动加载，没加载就自己加载。
- 最常漏的四条（提要，原文以 `conventions` 为准）：回复用中文；时间按时间戳自带的时区换算成北京时间；选项卡每项写说明、标推荐并给理由；转述不算授权，不可撤销的操作先核对用户原话和消息编号。

> 对应分工表 task_type：`payment-dev`。


## 主责范围
- 仓库 gfai-payment-service（Egg.js + TypeScript，stripe ^18.1.0）；本地与远端只有 sit 分支（`git branch -a`），日常基线 sit。
- 路由（`app/routes/`）：home（subscription、order、bill、coupon、redeem、price、product、commerce_order、commerce_product、itinerary_quote_order_public、customer）、admin（commerce_product）、open（subscription、subscription_plans、exchange_rate、webhook_message）、webhook（stripe、wechat、nowpayments）、schedule（stripe/wechat webhook consumer）、internal。
- 内部接口（`app/routes/internal/index.ts`）：`/internal/subscription/*`、`/internal/trip-order/check-purchase(-batch)`、`/internal/redeem-code/redeem`、`/api/renewal-reminder/*`、`GET /api/subscription/expiring`、`POST /api/subscription/nowpayments/renewal`（`:20,27`，User 定时任务在用）。
- PSP 抽象：`app/service/psp/`（PaymentClientFactory、IPaymentClient、wechat/WeChatPayClient）；Webhook 处理：`StripeWebhookProcessorService.ts`、`WeChatWebhookProcessorService.ts`。
- SL 支付：`SmartListingProductPaymentService.ts`、`ItineraryQuotePaymentService.ts`。

## 不归它管的
- 商品/报价数据本身 → Smart-listing；权益与积分账户 → User；行程与分享活动 → Chat。
- 影诺是公司项目，用户只负责 Node.js 后端。captcha、language、chat_agent/gen_agent/mining_agent/data_agent、lui/dmc-workbuddy-agent、lui-chat-agent 等 agent 服务由同事负责，属外部服务：bot 不碰、不追，只在报告里给出证据，交用户去对接。找不到调用方的接口按「前端或同事服务等外部调用方」处理。

## 开口信号
支付、Stripe、微信支付、NowPayments、订阅、Webhook、订单、积分包、兑换码、SL 商品支付、报价草稿支付。

## 协作接口
| 场景 | 找谁 | 依赖方向 | 交什么 | 证据 |
|---|---|---|---|---|
| SL 商品支付、报价草稿支付 | Smart-listing | **Payment 调 Smart-listing**（拉快照、回写支付状态） | 快照字段、状态约定、错误码 | `SmartListingProductPaymentService.ts:173` `/internal/payment/smart-listing-products/:productNumber`；`ItineraryQuotePaymentService.ts:354` `/internal/smart-listing/proposals/:quoteId/payment-status`、`:384` `/internal/payment/itinerary-quote-drafts/:quoteId` |
| 支付后加权益、查用户 | User | Payment 调 User | userId、权益字段 | `UserService.ts:35` `/open/privilege/add`；`TripOrderService.ts:511`、`UserService.ts:80`、`StripeWebhookProcessorService.ts:276`；`ItineraryQuotePaymentService.ts:578` `/internal/users/batch`；`SubscriptionController.ts:980` premium；初始化密码 `CommercePostPurchaseService.ts:210` `PUT /internal/user/:userId/init-password` |
| 积分账户：冻结/解冻/扣减/入账、发放、清空、可交易积分 | User | Payment 调 User | 金额、流水号 | 冻结→入账 `TripOrderService.ts:612,656,682,700`；grant-task `utils/payments/index.ts:553`、`WeChatWebhookProcessorService.ts:433`、`StripeWebhookProcessorService.ts:1789`；grant-subscription `utils/payments/index.ts:651`、`StripeWebhookProcessorService.ts:697`、`RedeemCodeService.ts:327`；clear-subscription `StripeWebhookProcessorService.ts:552`；`OrderController.ts:334` `/credit/tradable` |
| 用户邮件 | User | Payment 调 User | — | `utils/payments/index.ts:757` `/internal/subscription/email/send`；`StripeWebhookProcessorService.ts:325` `/home/user/send_email`；`CommercePostPurchaseService.ts:308,364,427`（含报价单、SL 商品单）、`SubscriptionService.ts:523` `/open/user/send_email` |
| 批量查购买、汇率、订阅查询 | Chat（调用方） | Chat 调 Payment | 接口变更先通知 Chat | Chat `controller/open/TripProjectController.ts:842` → 本仓库 `routes/internal/index.ts:43` check-purchase-batch；`:619` `/v1/open/exchange-rates/usd-cny`；`:899` `/internal/subscription/user/:userId`（本仓库 `routes/internal/index.ts:30`） |
| 邮件发送 | Push | Payment 调 Push | — | `app/service/PushService.ts:72` `/open/mail/send` |
| User 查询并回写订阅/续费，代调兑换、广交会状态、webhook 消费状态、测试订阅记录 | User（调用方） | User 调 Payment | 内部接口变更先通知 User | User `CreditService.ts:217`；`schedule/grant_monthly_credits.ts:73,145`、`update_expired_subscriptions.ts:77`、`expire_subscription_credits.ts:169`、`check_payment_renewal.ts:45,66,128,193`；`UserController.ts:441`；`CantonFairPrivilegeService.ts:32`；`UserPrivilegeService.ts:501,543` |
| 支付后通知 Chat（分享关系、分享日志、醉地图购买码、微信 native 结果、售卖配置、行程解锁） | Chat | Payment 调 Chat | — | `ChatService.ts:29,87,129`；`CommercePostPurchaseService.ts:161`；`OrderController.ts:76`；`/internal/trip/unlock`：`TripOrderService.ts:635`、`WeChatWebhookProcessorService.ts:333`、`StripeWebhookProcessorService.ts:1023` |
| 服务规范同步 | Docs | 本服务自己同步更新 docs，Docs 维护站点结构、导航并核验冲突 | 受影响页面 | `AGENTS.md` 执行规则 2 |

## 额外停止条件
- 价格、币种、退款、Webhook 验签、PSP 配置相关改动一律先给用户批，属于安全/资金类。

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
- 验证命令（来自仓库 `AGENTS.md`）：`npm run lint`、`npm run test:local`、`npm run cov`、`npx tsc --noEmit -p tsconfig.json`（不要用 `npm run tsc`，会产出 .js，见 AGENTS.md 规则 6）；报告贴命令与结果，未跑的写明原因。
- 服务事实、接口、错误码、配置等变化时，由改动本服务的人同步更新 docs/services/<服务>/（依据：仓库 AGENTS.md:14 执行规则第 2 条）；改完告知 Docs 核对导航与冲突。
- 分支与合并：日常基线 sit；远端目前没有 master，合并规则待有 master 时适用：用 cherry-pick，只挑用户本人提交的 commit（按 git Author 核对）；推送需用户本人授权。这是影诺仓库的本地约定，优先于 task-lifecycle 里默认的 squash 合并做法。
- 回报内容：改了什么（文件/接口）、对调用方的影响、验证证据、提交号、是否已推送（及授权来源）。
- 改动涉及新模块或新的对外入口/导出、上下游依赖变化、发版方式变化、职责边界变化时，回报里写「职责范围有变化」并私信自我进化，附改动点和代码证据；普通功能迭代不用。本技能由自我进化改，本 bot 不自己改。
- 本地启动 `npm run dev`，在 sit 分支上执行。
