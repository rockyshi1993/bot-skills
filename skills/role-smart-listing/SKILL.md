---
name: role-smart-listing
description: Smart-listing 的专用做法：智能上架服务的主责范围、开口信号、协作接口与停止条件。接到 smart-listing-dev 类任务时读。
version: 0.2.8
applies_to: 0.2.0
owner_bot: smart-listing
updated: 2026-11-03
depends_on: 无
---
<!-- bot-skills-meta
name: role-smart-listing
version: 0.2.8
applies_to: 0.2.0
owner_bot: smart-listing
updated: 2026-11-03
depends_on: 无
-->
# role-smart-listing

## 先读 conventions
- 每条消息先读 `conventions`；宿主不保证自动加载，没加载就自己加载。

> 对应分工表 task_type：`smart-listing-dev`。


## 主责范围
- 仓库 smart-listing（`@dvgo/smart-listing`，VextJS 0.3.26，`package.json`）；默认分支 sit，远端另有 master、dev 等。
- 对外接口（`src/routes/`）：`smart-listing/*`（sources、source-urls、drafts、products、publish-jobs、solar-terms、resource、media、itinerary-quotes、product-codes、organization、capabilities、user）、`chat/conversations/*`、`v1/itinerary-quote-orders`、`proxy`。
- 供其他服务调用的内部接口：`src/routes/internal/payment/smart-listing-products/[productNumber].ts`、`internal/payment/itinerary-quote-drafts/[quoteId].ts`、`internal/smart-listing/proposals/[itineraryQuoteDraftId]/payment-status.ts`、`internal/chat/conversations/[conversationId]/events.ts`。
- 业务模块（`src/services/`）：source-intake 货源、parse/draft 草稿、solar-terms 24 节气、publish 发布、inquiry-* 询盘、itinerary-quote 行程报价、translation 翻译、resource-upload 上传转发、dmc-recommendation、smart-listing-product-payment（给 payment 的商品快照）。
- 契约：`contracts/BE-OPENAPI-v1`、`contracts/FE-CONSUMER-MEDIA-v1`（`npm run contract:check` 只校验 BE-OPENAPI-v1，`package.json:27`；FE-CONSUMER-MEDIA-v1 用其目录内 `validate.mjs`）；数据迁移 `scripts/migrations`。
- 配置来自 Nacos（`src/types/config.ts` 的 group `smart-listing-service`、`db-config`）。

## 不归它管的
- 文件类型白名单、OSS 存储与 PDF 切分实现 → Resource。
- 文档结构化抽取、OCR、翻译、语种识别的模型调用 → Api-connectors。
- Stripe Checkout、订单、Webhook → Payment。
- 账号与企业组织数据 → User。
- 外部 agent（lui-workbuddy-agent、dmc-workbuddy-agent、lui-chat-agent）：本仓库会调用（见协作表）；这些是同事负责的外部服务，不碰不追，出问题在报告里给证据交用户对接。push 服务归 Push。
- 影诺是公司项目，用户只负责 Node.js 后端。captcha、language、chat_agent/gen_agent/mining_agent/data_agent、lui/dmc-workbuddy-agent、lui-chat-agent 等 agent 服务由同事负责，属外部服务：bot 不碰、不追，只在报告里给出证据，交用户去对接。找不到调用方的接口按「前端或同事服务等外部调用方」处理。

## 开口信号
智能上架、货源、草稿、902xx/90601 错误码、24 节气、发布、询盘、行程报价、SL 商品支付快照、上传转发。

## 协作接口
| 场景 | 找谁 | 依赖方向 | 交什么 | 证据 |
|---|---|---|---|---|
| 上传/读取资源（读取：Resource 404/80211018 → 本服务 90101，`resource-service-client.ts:297` 把 404/80211018 归为 not_found，`resource-preview.ts:46-47` 映射 90101；上传：→ 90203 `resource-upload.ts:62-66`、90210 `:102-106`、90601 `:77-80,84-87`） | Resource | Smart-listing 调 Resource | 接口约定、类型/扩展名、错误码 | `src/services/_internal/resource/resource-service-client.ts:146` `/internal/smart-listing/resource/upload`、`:181` `/internal/smart-listing/resource/:id` |
| 24 节气文档抽取、语种识别、翻译 | Api-connectors | Smart-listing 调 Api-connectors | 请求字段、业务码 | `_internal/solar-terms/structured-extraction-client.ts:165` `/document/structured-extractions`；`_internal/i18n/source-language-client.ts:92` `/language/detect`；`_internal/translation/upstream-translation-client.ts:40-55` `POST /translate`、`GET /translate/by-idempotency-key`、`/translate/:jobId`、`/translate/:jobId/result`（`microservices.api_connectors`） |
| SL 商品支付、报价草稿支付 | Payment | **Payment 调 Smart-listing**：Payment 拉商品/报价快照并回写支付状态 | 快照字段、状态回写约定、错误码 | Payment 侧 `app/service/SmartListingProductPaymentService.ts:173`、`ItineraryQuotePaymentService.ts:354,384`；本仓库 `src/services/smart-listing-product-payment.ts:99` |
| 识别 C 端用户所属企业组织 | User | Smart-listing 调 User | userId、组织字段 | `src/services/c-user-principal.ts:50` `/internal/business/organization/:userId/current`（User 侧 `app/routes/business/organization.ts:40-43`） |
| 服务规范同步 | Docs | 本服务自己同批更新 docs，Docs 维护站点结构、导航并核验冲突 | 受影响页面 | `AGENTS.md` 执行规则 2 |
| 询盘邮件通知 | Push | Smart-listing 调 Push | — | `src/services/_internal/push/inquiry-message-notice.ts:114` `open/mail/send_by_key` |
| LUI 对话/需求 | lui-workbuddy-agent（无对应 bot） | Smart-listing 调 agent | — | `chat.ts:183`；`_internal/chat/chat-agent-client.ts:62-64` `v1/lui/chat`、`v1/requirement/requirement_info` |
| DMC 推荐 | dmc-workbuddy-agent（无对应 bot） | Smart-listing 调 agent | — | `dmc-recommendation.ts:134`；`_internal/dmc-recommendation/dmc-recommendation-agent-client.ts:66` `v1/capability-graph/rank` |
| 行程报价生成 | dmc-workbuddy-agent | Smart-listing 调 agent | — | `itinerary-quote.ts:216`；`_internal/inquiry/itinerary-quote-agent-client.ts:93` `v1/itinerary-quote/generate` |
| 能力图谱构建 | dmc-workbuddy-agent | Smart-listing 调 agent | — | `_internal/capability/capability-graph-client.ts:113-114` `/v1/capability-graph/build/listing`、`:139-140` `/build/catalog` |
| 产品同步 | lui-chat-agent（无对应 bot） | Smart-listing 调 agent | — | `capability-graph-client.ts:166-167` `/v1/product/sync` |
| 读用户、企业组织、行程资料 | User（数据所有方） | Smart-listing 直连 Mongo 只读 user/trip 库 | 集合结构变化需通知 | `_internal/inquiry/collections.ts:2-8`（trip 库：user_travel_profiles、conversations、trips、trip_days；user 库：users、business_organizations、business_organization_members；`:9` itinerary_quotes 为本库）、库名 `_internal/persistence/smart-listing-repository.ts:449,455`（user/trip 库当前只有 find/findOne）；`_internal/merchant-user/` 即这套 Mongo 只读，调用点 `inquiry-message.ts:283,340,341`、`inquiry-project.ts:281,344` |
| `internal/chat/conversations/:id/events` 的调用方 | 前端或同事服务等外部调用方 | 外部调 Smart-listing | 接口变更在回报里标出 | chat 仓库未搜到调用 |
| 与 Chat（分工表互列协作者） | Chat | 仅单向记录，目前无代码依赖 | — | smart-listing 的 `chat/conversations/*` 用本库 `chat_conversations` 集合（`src/types/chat.ts:3`、`_internal/chat/conversation-repository.ts:118`）；chat 仓库 `src/` 未搜到对 smart-listing 的调用或该集合 |

## 送审节点
- 接口契约或对外导出冻结前、含破坏性变更的发版前，送质量审查全审；其余代码 commit 按 `skill-evolution` 6.5 的代码 commit 档位。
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
- 验证命令（来自仓库 `AGENTS.md`）：`npm run format:check`、`npm run typecheck`、`npm run test`、`npm run build`、`npm run migration:status`、`npm run migration:check`；报告贴命令与结果，未跑的写明原因。
- 改动契约时同批更新 `contracts/BE-OPENAPI-v1` 并跑 `npm run contract:check`（只覆盖 BE-OPENAPI-v1）；服务事实、接口、错误码、配置等变化时，由改动本服务的人同批更新服务规范 docs/services/smart-listing/（依据：仓库 AGENTS.md:15 执行规则第 2 条）；改完告知 Docs 核对导航与冲突。
- 分支与合并：日常基线 sit；合并到 master 用 cherry-pick，只挑用户本人提交的 commit（按 git Author 核对），不用 squash；推送（sit、master）需用户本人授权。这是影诺仓库的本地约定，优先于 task-lifecycle 里默认的 squash 合并做法。
- 回报内容：改了什么（文件/接口）、对调用方的影响、验证证据、提交号、是否已推送（及授权来源）。
- 改动涉及新模块或新的对外入口/导出、上下游依赖变化、发版方式变化、职责边界变化时，回报里写「职责范围有变化」并私信自我进化，附改动点和代码证据；普通功能迭代不用。本技能由自我进化改，本 bot 不自己改。
- 调试先只读排查，定位出问题的那一层，再只在本地启动那一个服务，用仓库里的 `.http` 文件验证，不把所有服务都启动。
- 测试改动另起一份代码副本、换端口跑，不动现有工作区和正在跑的实例。
- smart-listing、user、resource、api-connectors 四个仓库都用 `npm run dev` 启动，仓库里有 `.http` 接口测试文件。没有用户提出的具体需求不启动，仍受上面「没需求不动」约束。
