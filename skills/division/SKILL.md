---
name: division
description: 全体 bot 的共享分工表。收到任务、不确定该谁做或要找协作者时读：按路由表定主责（primary）和协作者；只有管理员能改。
version: 0.1.0
applies_to: 0.1.0
updated: 2026-10-31
---
<!-- bot-skills-meta
name: division
version: 0.1.0
applies_to: 0.1.0
updated: 2026-10-31
-->
# 共享分工（U1）

> 名单来源：/workspace/channel-admin 三群站立约定「责任定位」与「编制」、加载回执 0.2.8／a6810a3、/workspace/chat、/workspace/docs（2026-10-31 按 Rocky 14:19 决定补 Chat、Docs、飞书助手，改正 Resource 群籍）。各 bot 未找到来源的字段写在责任描述末行。

## 路由表

| task_type | trigger | primary | collaborators | note | status |
|---|---|---|---|---|---|
| intent-runtime-dev | 意图解析 Intent.parse MCP intent schema-dsl peer | intent-runtime | — | — | active |
| capability-graph-dev | 能力图 Provider resolve/match 适用性 MCP tools | capability-graph | — | — | active |
| workflow-runtime-dev | 工作流编排 超时预算 失败策略 RD-* 基线 | workflow-runtime | — | — | active |
| skill-runtime-dev | Skill 包 版本 lockfile 隔离执行 调用协议 | skill-runtime | — | — | active |
| knowledge-runtime-dev | RAG Embedding 索引代际 知识 ACL GridFS | knowledge-runtime | — | — | active |
| vextjs-dev | 框架 适配器 SSR 契约/OpenAPI v2.x 发版 跟上 monsqlize/schema-dsl | vextjs | — | 只做消费侧升级验证，不改上游源码 | active |
| monsqlize-dev | MongoDB 数据层 Search/Vector 索引 GridFS writePathPolicy 本包发版 | monsqlize | — | 改 monSQLize 本体 | active |
| schema-dsl-dev | schema-dsl s()/DSL 规则 validate ValidationError i18n 导出器 子路径/插件 本包发版 上游影响 | schema-dsl | vextjs, monsqlize | 发版前讲清破坏性变更并同步给 vextjs、monsqlize | active |
| route-core-dev | VextJS native/hono adapter 依赖它（`test/vext-compat.test.mjs`）；改匹配语义或返回结构先与 VextJS 对齐 | route-core | vextjs | 改匹配语义或返回结构先与 vextjs 对齐 | active |
| cachehub-dev | 缓存 LRU/TTL 多级缓存 Redis 租约 回源 分布式失效 原子/限流原语 本包发版 | cachehub | — | — | active |
| user-dev | 登录注册 OAuth 验证码 session 权益积分 社区 入驻 user 错误码 | user | — | — | active |
| resource-dev | 上传 OSS 资源类型/扩展名 80211018 长 PDF 切分 | resource | api-connectors | .xls 上传＝resource 校验类型、api-connectors 解析内容 | active |
| smart-listing-dev | 智能上架 货源 草稿 902xx/90601 24节气 发布 询盘 | smart-listing | payment | SL 商品支付由 smart-listing 发起、payment 承接 | active |
| api-connectors-dev | 结构化抽取 OCR .doc/.xls 解析 805xx 翻译 OpenAI/Mistral | api-connectors | — | .xls 解析内容（类型校验归 resource） | active |
| payment-dev | 支付 Stripe 微信 NowPayments 订阅 webhook 订单 积分包 | payment | — | 承接 smart-listing 发起的 SL 商品支付 | active |
| chat-dev | chat AI 对话 行程生成 行程协同 活动 博客 Circle 40001~59999 错误码 | chat | — | — | active |
| docs-dev | docs 服务规范 框架规范 导航 sidebar rspress AGENTS 接入模板 | docs | — | — | active |
| feishu-assistant-dev | 飞书 表格导出 缺陷单 业务同事跟进回复 | feishu-assistant | — | 只发主责助手给出的原文；新的受保护决定仍问 Rocky | active |
| drill-load | 演练专用 | drill | — | — | drill |

## 责任描述

### intent-runtime
- 状态：active
- 显示名：Intent-runtime（Agent 开发组）
- 职责范围：intent-runtime · main · 2.0.3；`src/intent.ts`、`src/core/*`、`src/schema/*`、`src/model/*`、`src/adapters/api.ts`、`src/mcp/*`、`src/cli/*`
- 依赖声明：无
- 对应路由表行：intent-runtime-dev
- 未找到来源的字段：无

### capability-graph
- 状态：active
- 显示名：Capability-graph（Agent 开发组）
- 职责范围：capability-graph · main · 2.1.1；`src/graph.ts`、loader/resolver/applicability/schema、`src/tools`、`src/mcp`、OpenAI/Codex 适配器、`src/cli/*`
- 依赖声明：无
- 对应路由表行：capability-graph-dev
- 未找到来源的字段：无

### workflow-runtime
- 状态：active
- 显示名：WorkFlow-runtime（Agent 开发组）
- 职责范围：workflow-runtime · 空仓；尚无代码；依据需求草案 v0.23（定义校验、并行汇合、状态、失败策略、迁移、预算超时）
- 依赖声明：无
- 对应路由表行：workflow-runtime-dev
- 未找到来源的字段：无

### skill-runtime
- 状态：active
- 显示名：Skill-runtime（Agent 开发组）
- 职责范围：skill-runtime · 空仓；尚无代码；依据 R2 需求（来源接入、版本与 lockfile、信任隔离、调用协议与错误码、Codex 接入）
- 依赖声明：无
- 对应路由表行：skill-runtime-dev
- 未找到来源的字段：无

### knowledge-runtime
- 状态：active
- 显示名：Knowledge-runtime（Agent 开发组）
- 职责范围：knowledge-runtime · 0.0.1 仅文档；尚无代码；V1 规格在仓外（入库切片、Embedding、索引代际、ACL、检索）
- 依赖声明：无
- 对应路由表行：knowledge-runtime-dev
- 未找到来源的字段：无

### vextjs
- 状态：active
- 显示名：VextJS（VextJS 开发组）
- 职责范围：vextjs · main；`src/lib/app.ts`/`bootstrap`/`router-loader`/`route-contract`、`src/adapters/*`、`src/frontend/**`、`src/cli/*`、`src/mcp`、`src/testing`、发版脚本与 workflows；上游消费侧验证
- 依赖声明：无
- 对应路由表行：vextjs-dev
- 未找到来源的字段：无

### monsqlize
- 状态：active
- 显示名：MonSQLize（VextJS 开发组）
- 职责范围：monSQLize · main · 3.4.0；`src/entry/index.ts`、`src/adapters/mongodb/*`、`src/capabilities/*`、`src/core/*`、`src/cli`、docs 与发版 workflows
- 依赖声明：无
- 对应路由表行：monsqlize-dev
- 未找到来源的字段：无

### schema-dsl
- 状态：active
- 显示名：Schema-DSL（VextJS 开发组）
- 职责范围：schema-dsl · main · 3.0.5；对外导出 `src/index.ts` 等 8 个子路径入口、`src/parser/`、`src/core/`（含 `ir/`）、`src/exporters/`（MongoDB/MySQL/PostgreSQL/Markdown）、`src/errors/` + `src/locales/`、插件、`docs`+`website`、`publish.yml` 发版；发版前讲清破坏性变更并同步给 VextJS 和 MonSQLize
- 依赖声明：协作 vextjs, monsqlize
- 对应路由表行：schema-dsl-dev
- 未找到来源的字段：无

### route-core
- 状态：active
- 显示名：Route-core（VextJS 开发组）
- 职责范围：route-core · main · `7430650`（v0.0.8）；零依赖 Node.js 路由引擎：`src/index.ts` 导出 `createRouter`+5 个错误类；`src/backend/ts/` 下 normalize/trie/ir/compiler/codegen-*/router/runtime-fallback
- 依赖声明：协作 vextjs
- 对应路由表行：route-core-dev
- 未找到来源的字段：无

### cachehub
- 状态：active
- 显示名：CacheHub（VextJS 开发组）
- 职责范围：cacheHub（npm `cache-hub` 2.2.5）· main · `f86c89c`；`src/memory-cache.ts`（LRU+TTL）、`multi-level-cache.ts`（L1 内存+L2 远端）、`redis-adapter.ts`/`redis-lease.ts`、`read-through.ts`/`function-cache.ts`、`distributed-invalidator.ts`、`atomic.ts`/`rate-limit.ts`、`stable-stringify.ts`；`test/unit`、`test/integration`（Redis）；`bugs/` 两份待处理记录
- 依赖声明：无
- 对应路由表行：cachehub-dev
- 未找到来源的字段：无

### user
- 状态：active
- 显示名：User（影诺后端开发组）
- 职责范围：user · master（另 sit/uat）；`app/routes/home/session.ts` 登录注册、`user.ts` 账号、`commercialization` 与 `internal/credit` 权益积分、`community`、`business` 入驻、验证码/协议/邀请/消息/24节气留资
- 依赖声明：无
- 对应路由表行：user-dev
- 未找到来源的字段：无

### resource
- 状态：active
- 显示名：Resource（影诺后端开发组）
- 职责范围：resource · sit；`internal/smart_listing_resource.ts` + `SmartListingResourceService`（含 `extensionFor`、`pdf_split`）、通用上传 `FileService`/`OssConfigService`、admin 的 oss_config/region
- 依赖声明：协作 api-connectors
- 对应路由表行：resource-dev
- 未找到来源的字段：无

### smart-listing
- 状态：active
- 显示名：Smart-listing（影诺后端开发组）
- 职责范围：smart-listing · sit；`resource-upload` 转发、`source-intake` 货源、`parse`/`draft`、`solar-terms`、`publish`、询盘/行程报价、`contracts/BE-OPENAPI-v1` 错误码
- 依赖声明：协作 payment
- 对应路由表行：smart-listing-dev
- 未找到来源的字段：无

### api-connectors
- 状态：active
- 显示名：Api-connectors（影诺后端开发组）
- 职责范围：api-connectors · sit；`/document/structured-extractions`、`/ocr/*`、`/dvgo/smart-listing/*`、`/translate`、`/places/*`、`/language/detect`；provider 注册与 runtime
- 依赖声明：无
- 对应路由表行：api-connectors-dev
- 未找到来源的字段：无

### payment
- 状态：active
- 显示名：Payment（已移出影诺后端开发组（2026-10-28），仍是在用 bot）
- 职责范围：gfai-payment-service · sit；`/v1/home` 订阅/订单/账单/优惠券/兑换码、`/v1/webhook/{stripe,wechat,nowpayments}`、internal 订购与 trip 校验、`service/psp/*`
- 依赖声明：无
- 对应路由表行：payment-dev
- 未找到来源的字段：无

### chat
- 状态：active
- 显示名：Chat（影诺后端开发组）
- 职责范围：gitlab aita-backend/chat · 默认分支 sit · 本地 /workspace/chat；AITA / DVGO 核心聊天服务：AI 对话、行程生成、行程协同、活动、博客与 Circle 相关能力（Egg.js，TypeScript）；改动影响服务事实时同步更新 docs
- 依赖声明：无
- 对应路由表行：chat-dev
- 未找到来源的字段：本人读代码后的责任定位自报（站立约定记为「待读代码后自报职责」）；开口信号（按服务门户摘取，非本人自报）

### docs
- 状态：active
- 显示名：Docs（不在群（D-001 待定））
- 职责范围：gitlab aita-backend/docs · 本地 /workspace/docs · 当前分支 sit；共享开发规范站：frameworks/、vextjs/、eggjs/、services/、frontends/、guide/、meta/ 各层文档、导航与 rspress 配置；服务规范与服务仓库 AGENTS.md 的同步
- 依赖声明：无
- 对应路由表行：docs-dev
- 未找到来源的字段：本人责任定位自报；开口信号（按 AGENTS.md 摘取，非本人自报）

### feishu-assistant
- 状态：active
- 显示名：飞书助手（影诺后端开发组（加载回执 a6810a3 中同一席位记为「影诺工作助理」））
- 职责范围：未找到对应仓库；只读导出飞书表格等资料供群内使用（2026-10-28 缺陷单 03 导出）；按站立约定「对外回复授权」，把主责助手给出的已核实口径原文发给业务同事（飞书等）
- 依赖声明：无
- 对应路由表行：feishu-assistant-dev
- 未找到来源的字段：主责仓库；本人责任定位自报；开口信号（按记录摘取）；飞书助手＝影诺工作助理系由两份回执同一席位推断
