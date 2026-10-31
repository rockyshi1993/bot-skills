---
name: division
description: 全体 bot 的共享分工表。收到任务、不确定该谁做或要找协作者时读：按路由表定主责（primary）和协作者；只有管理员能改。
version: 0.2.0
applies_to: 0.2.0
updated: 2026-10-31
---
<!-- bot-skills-meta
name: division
version: 0.2.0
applies_to: 0.2.0
updated: 2026-10-31
-->
# 共享分工（U1）

> 2026-10-31 定稿：按各仓库代码只读核对与 Rocky 2026-10-31 决定（t229u、t233u、t234u）更新 collaborators、补 Search/Push/Extraction-runtime 与 7 个开源项目、更正 Payment→Smart-listing 调用方向、DevCodex 标 paused。影诺是公司项目（Rocky 只负责 Node.js 后端，同事负责的 agent/captcha/language 等外部服务不归任何 bot），其余是 Rocky 自己的开源项目。所有项目开工都走 task-lifecycle。抄送 Bot 管理员只限：阻塞超过约一天、有人宣称验证通过、跨 bot 交接。
>
> 原名单来源：管理员工作区（宿主约定）三群站立约定「责任定位」与「编制」、加载回执 0.2.8／a6810a3、chat 与 docs 仓库（2026-10-31 按 Rocky 14:19 决定补 Chat、Docs、飞书助手，改正 Resource 群籍）。各 bot 未找到来源的字段写在责任描述末行。

## 规则吸纳（Rocky 2026-10-31 t250u、t251u、t252u）

> 原话：「我不想进化吸纳国产很复杂，应该根据每次应该意图来」；「还有我i希望不用审批能自动进化，除非实在是要我确认的才给我」。

- Rocky 定下或纠正一条规则时，收到的 bot 当轮照做，然后把他的原话和消息编号转给这条规则的维护者。
- 维护者：bot-skills（division、role-*）归 Bot 管理员；流程和格式类归 Task-lifecycle（它的 CAND 也按这个方式当天吸纳）；业务细则归各 bot 自己的规则文件。
- 维护者当天写入、提交、推送、发布，清掉重复的记忆，回 Rocky 一句结果。bot-skills 的这些步骤已获 Rocky 长期授权（t252u），不用再问。
- 只有这几种情况先问 Rocky：和旧规则冲突又判断不了；不确定是一次性还是长期规则；打 tag、宿主安装、影诺仓库改动、task-lifecycle 发版。
- 不设候选区，不攒批，不分信号等级，不做每周体检。

## 路由表

| task_type | trigger | primary | collaborators | note | status |
|---|---|---|---|---|---|
| intent-runtime-dev | 意图解析 Intent.parse MCP intent schema-dsl peer | intent-runtime | schema-dsl | 上游 schema-dsl（peer 3.0.4）；运行时链之间暂不预设协作，WorkFlow/Skill/Knowledge 开发完成后再定 | active |
| capability-graph-dev | 能力图 Provider resolve/match 适用性 MCP tools | capability-graph | — | 运行时链之间暂不预设协作，开发完成后再定 | active |
| workflow-runtime-dev | 工作流编排 超时预算 失败策略 RD-* 基线 | workflow-runtime | — | 尚未开发完成；运行时链协作开发完成后再定 | active |
| skill-runtime-dev | Skill 包 版本 lockfile 隔离执行 调用协议 | skill-runtime | — | 尚未开发完成；运行时链协作开发完成后再定 | active |
| knowledge-runtime-dev | RAG Embedding 索引代际 知识 ACL GridFS | knowledge-runtime | — | 尚未开发完成；运行时链协作开发完成后再定 | active |
| vextjs-dev | 框架 适配器 SSR 契约/OpenAPI v2.x 发版 跟上 monsqlize/schema-dsl | vextjs | monsqlize, schema-dsl, route-core, cachehub, flex-rate-limit, response-cache-kit, permission-core | 只做消费侧升级验证，不改上游源码；Permission-core 适配 2.x 时提供接口变化说明 | active |
| monsqlize-dev | MongoDB 数据层 Search/Vector 索引 GridFS writePathPolicy 本包发版 | monsqlize | cachehub, schema-dsl, vextjs, permission-core | 本地 3.5.1；改 monSQLize 本体；发版后通知下游，下游自定是否升级 | active |
| schema-dsl-dev | schema-dsl s()/DSL 规则 validate ValidationError i18n 导出器 子路径/插件 本包发版 上游影响 | schema-dsl | cachehub, monsqlize, vextjs, intent-runtime | 发版前讲清破坏性变更并通知下游（含 intent-runtime），下游自定是否升级 | active |
| route-core-dev | VextJS native/hono adapter 依赖它（`test/vext-compat.test.mjs`）；改匹配语义或返回结构先与 VextJS 对齐 | route-core | vextjs | 改匹配语义或返回结构先与 vextjs 对齐 | active |
| cachehub-dev | 缓存 LRU/TTL 多级缓存 Redis 租约 回源 分布式失效 原子/限流原语 本包发版 | cachehub | monsqlize, schema-dsl, vextjs, response-cache-kit, flex-rate-limit | 5 个下游锁旧版只告知，由下游自定是否升级 | active |
| user-dev | 登录注册 OAuth 验证码 session 权益积分 社区 入驻 user 错误码 | user | chat, payment, resource, push, search, smart-listing, docs | — | active |
| resource-dev | 上传 OSS 资源类型/扩展名 80211018 长 PDF 切分 | resource | api-connectors, chat, search, user, smart-listing, docs | .xls 上传＝resource 校验类型、api-connectors 解析内容 | active |
| smart-listing-dev | 智能上架 货源 草稿 902xx/90601 24节气 发布 询盘 SL 商品支付快照 | smart-listing | payment, api-connectors, resource, user, push, chat, docs | SL 商品支付由 payment 调 smart-listing（拉快照、回写状态） | active |
| api-connectors-dev | 结构化抽取 OCR .doc/.xls 解析 805xx 翻译 OpenAI/Mistral | api-connectors | smart-listing, search, resource, extraction-runtime, docs | .xls 解析内容（类型校验归 resource）；/dvgo、/ocr 接三方服务由同事对接；extraction-runtime 由 Extraction-runtime 维护、本 bot 只负责使用 | active |
| payment-dev | 支付 Stripe 微信 NowPayments 订阅 webhook 订单 积分包 | payment | smart-listing, user, push, chat, docs | payment 调 smart-listing 拉 SL 商品/报价快照并回写支付状态 | active |
| chat-dev | chat AI 对话 行程生成 行程协同 活动 博客 Circle 40001~59999 错误码 | chat | user, payment, resource, push, search, docs | — | active |
| docs-dev | docs 服务规范 框架规范 导航 sidebar rspress AGENTS 接入模板 | docs | api-connectors, chat, payment, push, resource, search, smart-listing, user, vextjs | — | active |
| feishu-assistant-dev | 飞书 表格导出 缺陷单 业务同事跟进回复 | feishu-assistant | feishu-notify-extension | 只发主责助手给出的原文；新的受保护决定仍问 Rocky；接收 feishu-notify-extension 推送（Rocky 说明） | active |
| search-dev | 地点检索 向量召回 Milvus Google Maps/Places 高德点位 天气 航班 图片检索/代理 AI retrieval search 错误码 | search | api-connectors, resource, user, chat, docs | 影诺服务；锁 monsqlize ^1.1.2 只记录不推动 | active |
| push-dev | 短信 邮件 WhatsApp 发送失败 模板 签名 send_by_key 发送记录 极光回调 24 节气 LUI 留资邮件 push 错误码 | push | user, chat, payment, smart-listing, docs | 已知风险：/callback/jiguang/whatsapp 缺来源校验，Rocky 提需求前不动 | active |
| extraction-runtime-dev | extraction-runtime extractStructured listExtractionModels Mistral OCR 结构化输出 ExtractionRuntimeError providerError 旧版解析器 本包发版 | extraction-runtime | api-connectors | 下游 api-connectors 锁 1.0.2，影诺仓库只记录不推动 | active |
| permission-core-dev | RBAC 角色/权限计算 策略条件 数据范围 菜单权限 语义缓存 Vext 插件 本包发版 | permission-core | vextjs, monsqlize | 已定适配升级到 vextjs 2.x（当前 peer ^1.0.1） | active |
| response-cache-kit-dev | 响应缓存策略 缓存键 Cache-Control/ETag single-flight 快照 vext 预设 本包发版 | response-cache-kit | cachehub, vextjs | — | active |
| flex-rate-limit-dev | 限流算法 存储后端 Express/Koa 中间件 性能压测 本包发版 | flex-rate-limit | cachehub, vextjs | 影诺 user 锁 ^1.0.3 只记录不推动 | active |
| zerotier-gateway-dev | ZeroTier 网络 Ubuntu HTTP/SOCKS5 代理 Exit Node 中转 PAC/分流规则 限速 站点发布 文档站 | zerotier-gateway | — | 开工走 task-lifecycle | active |
| feishu-notify-extension-dev | 飞书网页新消息监测 过滤与合并规则 推送接收地址 选项页 MV3 权限 打包 | feishu-notify-extension | feishu-assistant | 飞书工作消息入口；推送由影诺工作助理（飞书助手）接收（Rocky 说明，接收地址由用户配置） | active |
| task-lifecycle-dev | 流程规则 预检清单 受管任务产物 CAND 候选评估 全局技能库与其他宿主同步 版本 | task-lifecycle | — | 全体项目都走 task-lifecycle（过渡期替代 devcodex，以全局技能加载） | active |
| devcodex-dev | devcodex 编码规范 技能内容 宿主投影 devcodex 发版 | devcodex | — | paused：重构中暂不负责，收到任务不动手、转 Rocky | active |
| drill-load | 演练专用 | drill | — | — | drill |

## 责任描述

### intent-runtime
- 状态：active
- 显示名：Intent-runtime（Agent 开发组）
- 职责范围：intent-runtime · main · 2.0.3；`src/intent.ts`、`src/core/*`、`src/schema/*`、`src/model/*`、`src/adapters/api.ts`、`src/mcp/*`、`src/cli/*`
- 依赖声明：协作 schema-dsl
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
- 依赖声明：协作 monsqlize, schema-dsl, route-core, cachehub, flex-rate-limit, response-cache-kit, permission-core
- 对应路由表行：vextjs-dev
- 未找到来源的字段：无

### monsqlize
- 状态：active
- 显示名：MonSQLize（VextJS 开发组）
- 职责范围：monSQLize · main · 3.5.1；`src/entry/index.ts`、`src/adapters/mongodb/*`、`src/capabilities/*`、`src/core/*`、`src/cli`、docs 与发版 workflows
- 依赖声明：协作 cachehub, schema-dsl, vextjs, permission-core
- 对应路由表行：monsqlize-dev
- 未找到来源的字段：无

### schema-dsl
- 状态：active
- 显示名：Schema-DSL（VextJS 开发组）
- 职责范围：schema-dsl · main · 3.0.5；对外导出 `src/index.ts` 等 8 个子路径入口、`src/parser/`、`src/core/`（含 `ir/`）、`src/exporters/`（MongoDB/MySQL/PostgreSQL/Markdown）、`src/errors/` + `src/locales/`、插件、`docs`+`website`、`publish.yml` 发版；发版前讲清破坏性变更并同步给 VextJS 和 MonSQLize
- 依赖声明：协作 cachehub, monsqlize, vextjs, intent-runtime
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
- 依赖声明：协作 monsqlize, schema-dsl, vextjs, response-cache-kit, flex-rate-limit
- 对应路由表行：cachehub-dev
- 未找到来源的字段：无

### user
- 状态：active
- 显示名：User（影诺后端开发组）
- 职责范围：user · 日常基线 sit（已定；远端默认 master，合并到 master 只 cherry-pick Rocky 本人提交）；`app/routes/home/session.ts` 登录注册、`user.ts` 账号、`commercialization` 与 `internal/credit` 权益积分、`community`、`business` 入驻、验证码/协议/邀请/消息/24节气留资
- 依赖声明：协作 chat, payment, resource, push, search, smart-listing, docs
- 对应路由表行：user-dev
- 未找到来源的字段：无

### resource
- 状态：active
- 显示名：Resource（影诺后端开发组）
- 职责范围：resource · sit；`internal/smart_listing_resource.ts` + `SmartListingResourceService`（含 `extensionFor`、`pdf_split`）、通用上传 `FileService`/`OssConfigService`、admin 的 oss_config/region
- 依赖声明：协作 api-connectors, chat, search, user, smart-listing, docs
- 对应路由表行：resource-dev
- 未找到来源的字段：无

### smart-listing
- 状态：active
- 显示名：Smart-listing（影诺后端开发组）
- 职责范围：smart-listing · sit；`resource-upload` 转发、`source-intake` 货源、`parse`/`draft`、`solar-terms`、`publish`、询盘/行程报价、`contracts/BE-OPENAPI-v1` 错误码
- 依赖声明：协作 payment, api-connectors, resource, user, push, chat, docs
- 对应路由表行：smart-listing-dev
- 未找到来源的字段：无

### api-connectors
- 状态：active
- 显示名：Api-connectors（影诺后端开发组）
- 职责范围：api-connectors · sit；`/document/structured-extractions`、`/ocr/*`、`/dvgo/smart-listing/*`、`/translate`、`/places/*`、`/language/detect`；provider 注册与 runtime
- 依赖声明：协作 smart-listing, search, resource, extraction-runtime, docs
- 对应路由表行：api-connectors-dev
- 未找到来源的字段：无

### payment
- 状态：active
- 显示名：Payment（影诺后端）
- 职责范围：gfai-payment-service · sit；`/v1/home` 订阅/订单/账单/优惠券/兑换码、`/v1/webhook/{stripe,wechat,nowpayments}`、internal 订购与 trip 校验、`service/psp/*`
- 依赖声明：协作 smart-listing, user, push, chat, docs
- 对应路由表行：payment-dev
- 未找到来源的字段：无

### chat
- 状态：active
- 显示名：Chat（影诺后端开发组）
- 职责范围：gitlab aita-backend/chat · 默认分支 sit · 本地 /workspace/chat；AITA / DVGO 核心聊天服务：AI 对话、行程生成、行程协同、活动、博客与 Circle 相关能力（Egg.js，TypeScript）；改动影响服务事实时同步更新 docs
- 依赖声明：协作 user, payment, resource, push, search, docs
- 对应路由表行：chat-dev
- 未找到来源的字段：本人读代码后的责任定位自报（站立约定记为「待读代码后自报职责」）；开口信号（按服务门户摘取，非本人自报）

### docs
- 状态：active
- 显示名：Docs（不在群（D-001 待定））
- 职责范围：gitlab aita-backend/docs · 本地 /workspace/docs · 当前分支 sit；共享开发规范站：frameworks/、vextjs/、eggjs/、services/、frontends/、guide/、meta/ 各层文档、导航与 rspress 配置；服务规范与服务仓库 AGENTS.md 的同步
- 依赖声明：协作 api-connectors, chat, payment, push, resource, search, smart-listing, user, vextjs
- 对应路由表行：docs-dev
- 未找到来源的字段：本人责任定位自报；开口信号（按 AGENTS.md 摘取，非本人自报）

### feishu-assistant
- 状态：active
- 显示名：飞书助手（影诺后端开发组（加载回执 a6810a3 中同一席位记为「影诺工作助理」））
- 职责范围：未找到对应仓库；只读导出飞书表格等资料供群内使用（2026-10-28 缺陷单 03 导出）；按站立约定「对外回复授权」，把主责助手给出的已核实口径原文发给业务同事（飞书等）
- 依赖声明：协作 feishu-notify-extension
- 对应路由表行：feishu-assistant-dev
- 未找到来源的字段：主责仓库；本人责任定位自报；开口信号（按记录摘取）；飞书助手＝影诺工作助理系由两份回执同一席位推断

### search
- 状态：active
- 显示名：Search（影诺后端）
- 职责范围：search · 日常基线 sit；Egg.js + TS；`/open/place/*` 地点检索与向量召回、天气、图片、Google 地图、航班、AI retrieval；调 api-connectors `/places/*`、resource 转存图片、user 查权益
- 依赖声明：协作 api-connectors, resource, user, chat, docs
- 对应路由表行：search-dev
- 未找到来源的字段：无

### push
- 状态：active
- 显示名：Push（影诺后端）
- 职责范围：push（icp3.0/push）· 日常基线 sit；短信/邮件/WhatsApp 通道 `/open/{mail,sms,whatsapp}/*`、24 节气 LUI 留资邮件、极光回调（缺来源校验，已知风险只记录）、admin 模板/签名/账号
- 依赖声明：协作 user, chat, payment, smart-listing, docs
- 对应路由表行：push-dev
- 未找到来源的字段：无

### extraction-runtime
- 状态：active
- 显示名：Extraction-runtime（开源）
- 职责范围：extraction-runtime · main · 1.0.2（npm `@devcodex/extraction-runtime`）；`extractStructured`、`listExtractionModels`、Mistral OCR 适配器、旧版本地解析器；下游 api-connectors 锁 1.0.2
- 依赖声明：协作 api-connectors
- 对应路由表行：extraction-runtime-dev
- 未找到来源的字段：无

### permission-core
- 状态：active
- 显示名：Permission-core（开源）
- 职责范围：permission-core · main · 4.0.0；多租户 RBAC 授权核心，exports `.`、`./match`、`./plugins/vext`；已定适配 vextjs 2.x
- 依赖声明：协作 vextjs, monsqlize
- 对应路由表行：permission-core-dev
- 未找到来源的字段：无

### response-cache-kit
- 状态：active
- 显示名：Response-cache-kit（开源）
- 职责范围：response-cache-kit · main · 1.2.2；HTTP 响应缓存策略、缓存键、single-flight、vext 预设；依赖 cache-hub 2.2.0
- 依赖声明：协作 cachehub, vextjs
- 对应路由表行：response-cache-kit-dev
- 未找到来源的字段：无

### flex-rate-limit
- 状态：active
- 显示名：Flex-rate-limit（开源）
- 职责范围：flex-rate-limit · main · 2.2.5；限流算法（固定/滑动窗口、令牌桶、漏桶）、memory/redis/cache-hub 存储、中间件
- 依赖声明：协作 cachehub, vextjs
- 对应路由表行：flex-rate-limit-dev
- 未找到来源的字段：无

### zerotier-gateway
- 状态：active
- 显示名：Zerotier-gateway（开源）
- 职责范围：zerotier-gateway · main · tag v1.3.0（VERSION 1.4.0-dev）；ZeroTier 网关、HTTP/SOCKS5 代理、Exit Node、PAC 分流、站点与文档
- 依赖声明：无
- 对应路由表行：zerotier-gateway-dev
- 未找到来源的字段：无

### feishu-notify-extension
- 状态：active
- 显示名：Feishu-notify-extension（开源）
- 职责范围：feishu-notify-extension · main · 1.0.0（private，不发 npm）；Chrome MV3 飞书新消息通知扩展，只通知不发送；推送到用户配置的接收地址，由影诺工作助理（飞书助手）接收（Rocky 说明）
- 依赖声明：协作 feishu-assistant
- 对应路由表行：feishu-notify-extension-dev
- 未找到来源的字段：无

### task-lifecycle
- 状态：active
- 显示名：Task-lifecycle（开源）
- 职责范围：task-lifecycle · main · 0.2.11；全体项目都走的任务流程（过渡期替代 devcodex），以 Grok Bot 全局技能加载；流程规则、预检、受管任务产物、CAND 评估
- 依赖声明：无
- 对应路由表行：task-lifecycle-dev
- 未找到来源的字段：无

### devcodex
- 状态：active（paused：重构中暂不负责）
- 显示名：DevCodex（paused）
- 职责范围：devcodex · main · 1.20.7；重构中，暂不承担职责、不作协作方；收到任务转 Rocky
- 依赖声明：无
- 对应路由表行：devcodex-dev
- 未找到来源的字段：无
