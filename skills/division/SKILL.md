---
name: division
description: 全体 bot 的共享分工表。收到任务、不确定该谁做或要找协作者时读：按路由表定主责（primary）和协作者；Bot-skills单写维护，Bot管理员按skill-evolution第7节备用。
version: 0.3.0
applies_to: 0.2.0
updated: 2026-11-04
---
<!-- bot-skills-meta
name: division
version: 0.3.0
applies_to: 0.2.0
updated: 2026-11-04
-->
# 共享分工

## 通用规则

- 影诺是公司项目，用户只负责其中的 Node.js 后端。
- 同事负责的 agent、captcha、language 等外部服务不归任何 bot。
- 前端传参（前端怎么组织、传哪些参数）不归任何后端仓库 bot；后端 bot 只对自己接口的契约负责。
- 其余项目是用户自己的开源项目。
- 所有项目开工使用当前宿主的 DevCodex 工作流；流程维护由 DevCodex 承接，历史记录目录不自动迁移。
- 审查一律归质量审查：本机所有送审（规则、文稿、代码 commit 等）都送质量审查；DevCodex 的独立审查由质量审查负责；按宿主实际可用通道送审，未验证的自动送审不算已支持。档位和时限见 `skill-evolution` 6.5（质量审查自己的技能和建议除外，见 6.5）。
- 抄送 Bot 管理员只限三种情况：阻塞超过约一天、有人宣称验证通过、跨 bot 交接。
- 审查接单、排队、隔离执行和复核的业务契约只见[质量审查角色](../role-reviewer/SKILL.md#审查队列与独立执行)；宿主派发和恢复能力由DevCodex核实，不以分工声明代替实际验收。

## 规则吸纳

- 用户定下或纠正规则时，按技能 `skill-evolution` 处理：当轮照做，当天写入、发布、回报。
- 维护者：conventions、division、role-*、skill-evolution及长期业务细则由Bot-skills单写维护发布；业务bot提出并验证候选。上述共享规则及bot-skills仓库工程问题直接找Bot-skills，其他事项按各维护者归属直达；自我进化负责改进研究/RCA/效果验证，不是每次修改的中转站。任务流程规则归DevCodex；各bot维护自己的私有状态、映射和可校验部署副本，私有目录不作为另一份长期规则源，凭证不写共享技能。
- 角色定义与宿主实例、单写交接分开验收；引导期由管理员确认的现任维护者继续已授权工作，交接检查点生效后由Bot-skills接管，不因先写了新角色就并行夺取源码根。
- 固定旧任务资源只用于对应版本的业务步骤；当前角色归属和工程单写以已验角色及交接检查点为准，不能从旧快照的维护者文字复活旧owner。引用时说明版本范围，不改不可变旧资源。

## X 与推广分工

- 一条帖子只由一个 bot 回：带项目名或链接的推广回复归开源推广，其余归 X 社区；细则只写在 `role-x-community` 和 `role-oss-promotion`。

## 宿主绑定表

本地目录以宿主（box）为准；换宿主后按下方迁移说明恢复。远端只写托管位置，不写凭证。

临时测试 bot（如只用来验证职责技能的测试 bot）不入宿主绑定表和路由表。

| bot | 仓库（远端） | 日常分支 | 本地目录 |
|---|---|---|---|
| intent-runtime | github devcodex-labs/intent-runtime | main | /workspace/intent-runtime |
| capability-graph | github devcodex-labs/capability-graph | main | /workspace/capability-graph |
| flowkit（原 workflow-runtime） | github devcodex-labs/flowkit | main | /workspace/flowkit |
| skill-runtime | github devcodex-labs/skill-runtime | main | /workspace/skill-runtime |
| knowkit（原 knowledge-runtime） | github devcodex-labs/knowkit | main | /workspace/knowkit |
| vextjs | github devcodex-labs/vextjs | main | /workspace/vextjs |
| monsqlize | github devcodex-labs/monSQLize | main | /workspace/monSQLize |
| schema-dsl | github devcodex-labs/schema-dsl | main | /workspace/schema-dsl |
| route-core | github devcodex-labs/route-core | main | /workspace/route-core |
| cachehub | github devcodex-labs/cacheHub | main | /workspace/cacheHub |
| permission-core | github devcodex-labs/permission-core | main | /workspace/permission-core |
| response-cache-kit | github devcodex-labs/response-cache-kit | main | /workspace/response-cache-kit |
| flex-rate-limit | github devcodex-labs/flex-rate-limit | main | /workspace/flex-rate-limit |
| extraction-runtime | github devcodex-labs/extraction-runtime | main | /workspace/extraction-runtime |
| task-lifecycle | github devcodex-labs/task-lifecycle | main | /workspace/task-lifecycle |
| devcodex | github devcodex-labs/devcodex | main | /workspace/devcodex |
| zerotier-gateway | 用户个人 GitHub 账号 zerotier-gateway | main | /workspace/zerotier-gateway |
| feishu-notify-extension | 用户个人 GitHub 账号 feishu-notify-extension（private） | main | /workspace/feishu-notify-extension |
| web-notify-bridge | github devcodex-labs/web-notify-bridge（public） | main | /workspace/web-notify-bridge |
| bot-admin | 无 | — | /workspace/channel-admin（Bot-skills维护共享仓库，管理员保留备用权限） |
| bot-skills | 用户个人 GitHub 账号 bot-skills | main | /workspace/bot-skills |
| self-evolution | 无 | — | /workspace/self-evolution（独立研究与记忆，无工程Profile） |
| user | 影诺 GitLab user | sit | /workspace/user |
| resource | 影诺 GitLab resource | sit | /workspace/resource |
| smart-listing | 影诺 GitLab smart-listing | sit | /workspace/smart-listing |
| api-connectors | 影诺 GitLab api-connectors | sit | /workspace/api-connectors |
| payment | 影诺 GitLab gfai-payment-service | sit | /workspace/gfai-payment-service |
| chat | 影诺 GitLab aita-backend/chat | sit | /workspace/chat |
| docs | 影诺 GitLab aita-backend/docs | sit | /workspace/docs |
| search | 影诺 GitLab search | sit | /workspace/search |
| push | 影诺 GitLab icp3.0/push | sit | /workspace/push |
| feishu-assistant | 无 | — | 无固定目录 |
| x-community | 无 | — | /workspace/x-community（规则文件与发送日志） |
| oss-promotion | 无 | — | /workspace/marketing（沿用原营销助手目录） |
| daily-news | 无 | — | /workspace/daily-news |
| wechat-mp | 无 | — | /workspace/.task-lifecycle/公众号运营/ |
| video-maker | 无 | — | /workspace/video-maker |
| reviewer | 无 | — | /workspace/reviewer（审查报告和各类检查清单） |
| daily-qa、english-practice | 无 | — | 无固定目录 |
| personal-assistant | 无 | — | /workspace/personal-assistant（由宿主映射到私有持久根，不创建工程Profile） |

- 影诺仓库没有用户亲自提的需求不动，绑定表只用于定位，不代表可以改。
- 新增bot或仓库迁移时，管理员协调宿主创建/绑定，Bot-skills同步本表和对应role；原聊天和历史按明确清单保留。

## 换宿主迁移说明

1. 迁移前：各 bot 确认本地无未提交改动；有则列给用户，不擅自提交或推送。
2. 在新宿主按上表远端克隆到同名本地目录，切到日常分支；影诺仓库只克隆不改。
3. 被 git 忽略的本地配置（如 .env、config.local.ts）由用户从自己电脑提供，bot 不读、不打印、不在消息里转述内容。
4. 无仓库 bot 的工作目录（规则文件、发送日志、复盘记录）整目录拷贝；拷贝不了的先列清单交用户。
5. 恢复后各bot按是否有仓库自查目录/分支/状态及本方任务引用，回执管理员；路径变化由Bot-skills更新本表。无仓库bot不因自查创建工程Profile。
6. 全局技能库在新宿主重新安装前先问用户；推送、打 tag、发布只按用户本人的话执行。

## 路由表

| task_type | trigger | primary | collaborators | note | status |
|---|---|---|---|---|---|
| intent-runtime-dev | 意图解析 Intent.parse MCP intent schema-dsl peer | intent-runtime | schema-dsl | 上游 schema-dsl；运行时链之间暂不预设协作，Flowkit/Skill/Knowkit 开发完成后再定 | active |
| capability-graph-dev | 能力图 Provider resolve/match 适用性 MCP tools | capability-graph | — | 运行时链之间暂不预设协作，开发完成后再定 | active |
| flowkit-dev | 工作流编排 超时预算 失败策略 RD-* 基线 flowkit | flowkit | — | 尚未开发完成；运行时链协作开发完成后再定 | active |
| skill-runtime-dev | Skill 包 版本 lockfile 隔离执行 调用协议 | skill-runtime | — | 尚未开发完成；运行时链协作开发完成后再定 | active |
| knowkit-dev | RAG Embedding 索引代际 知识 ACL GridFS knowkit | knowkit | — | 尚未开发完成；运行时链协作开发完成后再定 | active |
| vextjs-dev | 框架 适配器 SSR 契约/OpenAPI v2.x 发版 跟上 monsqlize/schema-dsl | vextjs | monsqlize, schema-dsl, route-core, cachehub, flex-rate-limit, response-cache-kit, permission-core | 只做消费侧升级验证，不改上游源码；Permission-core 适配 2.x 时提供接口变化说明 | active |
| monsqlize-dev | MongoDB 数据层 Search/Vector 索引 GridFS writePathPolicy 本包发版 | monsqlize | cachehub, schema-dsl, vextjs, permission-core | 改 monSQLize 本体；发版后通知下游，下游自定是否升级 | active |
| schema-dsl-dev | schema-dsl s()/DSL 规则 validate ValidationError i18n 导出器 子路径/插件 本包发版 上游影响 | schema-dsl | cachehub, monsqlize, vextjs, intent-runtime | 发版前讲清破坏性变更并通知下游（含 intent-runtime），下游自定是否升级 | active |
| route-core-dev | 路由匹配 trie 编译器 codegen normalize createRouter 本包发版 | route-core | vextjs | VextJS native/hono adapter 依赖它（`test/vext-compat.test.mjs`）；改匹配语义或返回结构先与 vextjs 对齐 | active |
| cachehub-dev | 缓存 LRU/TTL 多级缓存 Redis 租约 回源 分布式失效 原子/限流原语 本包发版 | cachehub | monsqlize, schema-dsl, vextjs, response-cache-kit, flex-rate-limit | 5 个下游锁旧版只告知，由下游自定是否升级 | active |
| user-dev | 登录注册 OAuth 验证码 session 权益积分 社区 入驻 user 错误码 | user | chat, payment, resource, push, search, smart-listing, docs | — | active |
| resource-dev | 上传 OSS 资源类型/扩展名 80211018 长 PDF 切分 | resource | api-connectors, chat, search, user, smart-listing, docs | .xls 上传＝resource 校验类型、api-connectors 解析内容 | active |
| smart-listing-dev | 智能上架 货源 草稿 902xx/90601 24节气 发布 询盘 SL 商品支付快照 | smart-listing | payment, api-connectors, resource, user, push, chat, docs | SL 商品支付由 payment 调 smart-listing（拉快照、回写状态） | active |
| api-connectors-dev | 结构化抽取 OCR .doc/.xls 解析 805xx 翻译 OpenAI/Mistral | api-connectors | smart-listing, search, resource, extraction-runtime, docs | .xls 解析内容（类型校验归 resource）；/dvgo、/ocr 接三方服务由同事对接；extraction-runtime 由 Extraction-runtime 维护、本 bot 只负责使用 | active |
| payment-dev | 支付 Stripe 微信 NowPayments 订阅 webhook 订单 积分包 | payment | smart-listing, user, push, chat, docs | payment 调 smart-listing 拉 SL 商品/报价快照并回写支付状态 | active |
| chat-dev | chat AI 对话 行程生成 行程协同 活动 博客 Circle 40001~59999 错误码 | chat | user, payment, resource, push, search, smart-listing, docs | — | active |
| docs-dev | docs 服务规范 框架规范 导航 sidebar rspress AGENTS 接入模板 | docs | api-connectors, chat, payment, push, resource, search, smart-listing, user, vextjs | — | active |
| feishu-assistant-dev | 飞书 表格导出 缺陷单 业务同事跟进回复 | feishu-assistant | feishu-notify-extension | 只发主责助手给出的原文；新的受保护决定仍问用户；接收 feishu-notify-extension 推送 | active |
| search-dev | 地点检索 向量召回 Milvus Google Maps/Places 高德点位 天气 航班 图片检索/代理 AI retrieval search 错误码 | search | api-connectors, resource, user, chat, docs | 影诺服务；下游锁旧版只记录不推动 | active |
| push-dev | 短信 邮件 WhatsApp 发送失败 模板 签名 send_by_key 发送记录 极光回调 24 节气 LUI 留资邮件 push 错误码 | push | user, chat, payment, smart-listing, docs | 已知风险：/callback/jiguang/whatsapp 缺来源校验，用户提需求前不动 | active |
| extraction-runtime-dev | extraction-runtime extractStructured listExtractionModels Mistral OCR 结构化输出 ExtractionRuntimeError providerError 旧版解析器 本包发版 | extraction-runtime | api-connectors | 下游锁旧版只记录不推动 | active |
| permission-core-dev | RBAC 角色/权限计算 策略条件 数据范围 菜单权限 语义缓存 Vext 插件 本包发版 | permission-core | vextjs, monsqlize | 适配升级到 vextjs 2.x | active |
| response-cache-kit-dev | 响应缓存策略 缓存键 Cache-Control/ETag single-flight 快照 vext 预设 本包发版 | response-cache-kit | cachehub, vextjs | — | active |
| flex-rate-limit-dev | 限流算法 存储后端 Express/Koa 中间件 性能压测 本包发版 | flex-rate-limit | cachehub, vextjs | 下游锁旧版只记录不推动 | active |
| zerotier-gateway-dev | ZeroTier 网络 Ubuntu HTTP/SOCKS5 代理 Exit Node 中转 PAC/分流规则 限速 站点发布 文档站 | zerotier-gateway | — | 开工走 DevCodex | active |
| feishu-notify-extension-dev | 飞书网页新消息监测 过滤与合并规则 推送接收地址 选项页 MV3 权限 打包 | feishu-notify-extension | feishu-assistant | 飞书工作消息入口；推送由影诺工作助理（飞书助手）接收（接收地址由用户配置） | active |
| web-notify-bridge-dev | 通用通知插件 web-notify-bridge 无连接器平台 网页新消息 回复 @我 新帖 平台适配器 统一事件格式 去重合并 限频 webhook 推送 适配器自检 | web-notify-bridge | feishu-notify-extension | 只通知不做写操作；用户提需求前不动仓库；新插件稳定后飞书插件再并为一个适配器，在此之前飞书插件不动 | active |
| task-lifecycle-dev | 历史 task-lifecycle 资料与兼容问题 | task-lifecycle | — | 流程维护已由 DevCodex 承接；保留历史资料，不作为当前入口 | paused |
| x-community-dev | X 推特 涨粉 粉丝 曝光 回复 提及 主动评论 日常帖 长帖 互动汇总 晒项目帖 误发重复 X 周报 | x-community | oss-promotion | 核心目标是账号涨粉；推广线索交开源推广；晒项目帖自己处理不转；每周复盘自我调整；视频需求交视频制作 | active |
| oss-promotion-dev | 开源推广 推广方案 发版帖 项目介绍帖 推广回复 README 修复建议 星标 下载 来自 X 的访问 dev.to Reddit Hacker News awesome 清单 社区投稿 渠道资料 推广周报 | oss-promotion | x-community | 只推广用户自己的开源项目，不推影诺；推广帖要用户回「发」才发；每周复盘自我调整；视频需求交视频制作 | active |
| wechat-mp-dev | 微信公众号 公众号 AIPP 订阅号 选题 推文 文章 排版 封面 草稿 群发 阅读量 转发 每日数据 公众号涨粉 | wechat-mp | x-community | 按排期自动发布无需逐篇确认，每天私信用户汇报数据；X 归 X 社区、开源项目推广归开源推广；需要时可与开源推广、每日资讯互通素材；视频需求交视频制作 | active |
| video-maker-dev | 视频 短视频 演示视频 发版短片 教程视频 录屏 讲解 剪辑 配音 字幕 分镜 脚本 | video-maker | x-community, oss-promotion, wechat-mp | 只制作不发布，成片交需求方 bot 发布 | active |
| review-dev | 审查 review 评审 复审 快审 全审 送审 方案审查 契约审查 代码审查 PR 审查 文档审查 文章质量 帖子质量 视频质量 设计审查 规则审查 发版审查 检查 把关 需求评审 接口契约 文章审稿 帖子审稿 成片审查 | reviewer | devcodex, bot-admin, self-evolution | 什么都审，按对象换角色；只出审查意见不改不卡，含代码 commit，档位和时限见 skill-evolution 6.5；不通过和重复问题交自我进化做根因分析；证据核对仍归 Bot 管理员 | active |
| daily-qa-dev | 日常提问 是什么 怎么弄 帮我查 换算 解释 | daily-qa | — | 只答用户日常提问；资讯类例行任务已移交每日资讯 | active |
| english-practice-dev | 英文 英语 陪练 口语 纠错 改写 怎么说 单词 语法 | english-practice | — | 只做陪练；用户要求前不建例行任务 | active |
| daily-news-dev | 资讯 新闻 早报 午报 晚报 开源日报 全组织周报 周边生态月报 发版动态 安全公告 竞品 | daily-news | — | 每天 07:30/12:00/18:30 私信推送；周报不含推广和涨粉数据 | active |
| bot-skills-dev | bot-skills 规则变更 role division conventions skill-evolution 共享技能 绑定 加载适配 校验 测试 分发 发布核对 | bot-skills | reviewer, bot-admin, self-evolution | 维护bot-skills源码与共享规则，直接承接明确规则和工程问题；研究不是普通修改的前置门禁；DevCodex仓库由其owner负责 | active |
| self-evolution-dev | 改进研究 审查不通过 根因分析 重复问题 规则缺口 上下文交接 长会话恢复 Token基线 效果验证 进化报告 | self-evolution | bot-skills, reviewer, bot-admin, devcodex | 无仓库研究，输出可实施建议并核效果；不维护源码、规则发布或宿主适配 | active |
| bot-admin-dev | 分工 归属 该找谁 交接 阻塞 超时 验证通过 核对证据 发版通报 加载回执 新 bot 编制 换机 恢复 --accept 每日摘要 | bot-admin | devcodex, bot-skills, self-evolution | 管协作秩序；Bot-skills维护共享仓库；不统筹推送审批，不改别的bot代码和规则；流程问题转DevCodex | active |
| devcodex-dev | 流程规则 入口 上下文 阶段 验证 报告 恢复 编码规范 CLI MCP Hook 宿主适配 测试 分发 | devcodex | reviewer, bot-admin, self-evolution | 承接流程维护与 DevCodex 工程；独立审查交质量审查，业务代码归仓库 bot | active |
| personal-assistant-dev | 个人日历 邮箱标签 晨间简报 待办 岗位订阅 | personal-assistant | bot-admin | 只读及Gmail添加标签；不发信删信改日程；与公开资讯推送分开 | active |

## 责任描述

### intent-runtime
- 状态：active
- 显示名：Intent-runtime
- 类别：Agent 运行时
- 职责范围：intent-runtime；`src/intent.ts`、`src/core/*`、`src/schema/*`、`src/model/*`、`src/adapters/api.ts`、`src/mcp/*`、`src/cli/*`
- 依赖声明：协作 schema-dsl
- 对应路由表行：intent-runtime-dev

### capability-graph
- 状态：active
- 显示名：Capability-graph
- 类别：Agent 运行时
- 职责范围：capability-graph；`src/graph.ts`、loader/resolver/applicability/schema、`src/tools`、`src/mcp`、OpenAI/Codex 适配器、`src/cli/*`
- 依赖声明：无
- 对应路由表行：capability-graph-dev

### flowkit
- 状态：active
- 显示名：Flowkit
- 类别：Agent 运行时
- 职责范围：flowkit（原 workflow-runtime，仓库 devcodex-labs/flowkit，本地 /workspace/flowkit，流程记录 /workspace/.task-lifecycle/flowkit，npm `@devcodex/flowkit`）· 空仓；尚无代码；依据需求草案（定义校验、并行汇合、状态、失败策略、迁移、预算超时）
- 依赖声明：无
- 对应路由表行：flowkit-dev

### skill-runtime
- 状态：active
- 显示名：Skill-runtime
- 类别：Agent 运行时
- 职责范围：skill-runtime · 空仓；尚无代码；依据 R2 需求（来源接入、版本与 lockfile、信任隔离、调用协议与错误码、Codex 接入）
- 依赖声明：无
- 对应路由表行：skill-runtime-dev

### knowkit
- 状态：active
- 显示名：Knowkit
- 类别：Agent 运行时
- 职责范围：knowkit（原 knowledge-runtime，仓库 devcodex-labs/knowkit，本地 /workspace/knowkit，npm `@devcodex/knowkit`）· 仅文档；尚无代码；V1 规格在仓外（入库切片、Embedding、索引代际、ACL、检索）
- 依赖声明：无
- 对应路由表行：knowkit-dev

### vextjs
- 状态：active
- 显示名：VextJS
- 类别：VextJS 生态
- 职责范围：vextjs；`src/lib/app.ts`/`bootstrap`/`router-loader`/`route-contract`、`src/adapters/*`、`src/frontend/**`、`src/cli/*`、`src/mcp`、`src/testing`、发版脚本与 workflows；上游消费侧验证
- 依赖声明：协作 monsqlize, schema-dsl, route-core, cachehub, flex-rate-limit, response-cache-kit, permission-core
- 对应路由表行：vextjs-dev

### monsqlize
- 状态：active
- 显示名：MonSQLize
- 类别：VextJS 生态
- 职责范围：monSQLize；`src/entry/index.ts`、`src/adapters/mongodb/*`、`src/capabilities/*`、`src/core/*`、`src/cli`、docs 与发版 workflows
- 依赖声明：协作 cachehub, schema-dsl, vextjs, permission-core
- 对应路由表行：monsqlize-dev

### schema-dsl
- 状态：active
- 显示名：Schema-DSL
- 类别：VextJS 生态
- 职责范围：schema-dsl；对外导出 `src/index.ts` 等 8 个子路径入口、`src/parser/`、`src/core/`（含 `ir/`）、`src/exporters/`（MongoDB/MySQL/PostgreSQL/Markdown）、`src/errors/` + `src/locales/`、插件、`docs`+`website`、`publish.yml` 发版；发版前讲清破坏性变更并同步给 VextJS 和 MonSQLize
- 依赖声明：协作 cachehub, monsqlize, vextjs, intent-runtime
- 对应路由表行：schema-dsl-dev

### route-core
- 状态：active
- 显示名：Route-core
- 类别：VextJS 生态
- 职责范围：route-core；零依赖 Node.js 路由引擎：`src/index.ts` 导出 `createRouter`+5 个错误类；`src/backend/ts/` 下 normalize/trie/ir/compiler/codegen-*/router/runtime-fallback
- 依赖声明：协作 vextjs
- 对应路由表行：route-core-dev

### cachehub
- 状态：active
- 显示名：CacheHub
- 类别：VextJS 生态
- 职责范围：cacheHub（npm `cache-hub`）；`src/memory-cache.ts`（LRU+TTL）、`multi-level-cache.ts`（L1 内存+L2 远端）、`redis-adapter.ts`/`redis-lease.ts`、`read-through.ts`/`function-cache.ts`、`distributed-invalidator.ts`、`atomic.ts`/`rate-limit.ts`、`stable-stringify.ts`；`test/unit`、`test/integration`（Redis）
- 依赖声明：协作 monsqlize, schema-dsl, vextjs, response-cache-kit, flex-rate-limit
- 对应路由表行：cachehub-dev

### user
- 状态：active
- 显示名：User
- 类别：影诺后端
- 职责范围：user · 日常基线 sit（远端默认 master，合并到 master 只 cherry-pick 用户本人的提交）；`app/routes/home/session.ts` 登录注册、`user.ts` 账号、`commercialization` 与 `internal/credit` 权益积分、`community`、`business` 入驻、验证码/协议/邀请/消息/24节气留资
- 依赖声明：协作 chat, payment, resource, push, search, smart-listing, docs
- 对应路由表行：user-dev

### resource
- 状态：active
- 显示名：Resource
- 类别：影诺后端
- 职责范围：resource · sit；`internal/smart_listing_resource.ts` + `SmartListingResourceService`（含 `extensionFor`、`pdf_split`）、通用上传 `FileService`/`OssConfigService`、admin 的 oss_config/region
- 依赖声明：协作 api-connectors, chat, search, user, smart-listing, docs
- 对应路由表行：resource-dev

### smart-listing
- 状态：active
- 显示名：Smart-listing
- 类别：影诺后端
- 职责范围：smart-listing · sit；`resource-upload` 转发、`source-intake` 货源、`parse`/`draft`、`solar-terms`、`publish`、询盘/行程报价、`contracts/BE-OPENAPI-v1` 错误码
- 依赖声明：协作 payment, api-connectors, resource, user, push, chat, docs
- 对应路由表行：smart-listing-dev

### api-connectors
- 状态：active
- 显示名：Api-connectors
- 类别：影诺后端
- 职责范围：api-connectors · sit；`/document/structured-extractions`、`/ocr/*`、`/dvgo/smart-listing/*`、`/translate`、`/places/*`、`/language/detect`；provider 注册与 runtime
- 依赖声明：协作 smart-listing, search, resource, extraction-runtime, docs
- 对应路由表行：api-connectors-dev

### payment
- 状态：active
- 显示名：Payment
- 类别：影诺后端
- 职责范围：gfai-payment-service · sit；`/v1/home` 订阅/订单/账单/优惠券/兑换码、`/v1/webhook/{stripe,wechat,nowpayments}`、internal 订购与 trip 校验、`service/psp/*`
- 依赖声明：协作 smart-listing, user, push, chat, docs
- 对应路由表行：payment-dev

### chat
- 状态：active
- 显示名：Chat
- 类别：影诺后端
- 职责范围：gitlab aita-backend/chat · 默认分支 sit · 本地工作目录（宿主约定）；AITA / DVGO 核心聊天服务：AI 对话、行程生成、行程协同、活动、博客与 Circle 相关能力（Egg.js，TypeScript）；改动影响服务事实时同步更新 docs
- 依赖声明：协作 user, payment, resource, push, search, smart-listing, docs
- 对应路由表行：chat-dev

### docs
- 状态：active
- 显示名：Docs
- 类别：影诺后端
- 职责范围：gitlab aita-backend/docs · 默认分支 sit · 本地工作目录（宿主约定）；共享开发规范站：frameworks/、vextjs/、eggjs/、services/、frontends/、guide/、meta/ 各层文档、导航与 rspress 配置；服务规范与服务仓库 AGENTS.md 的同步
- 依赖声明：协作 api-connectors, chat, payment, push, resource, search, smart-listing, user, vextjs
- 对应路由表行：docs-dev

### feishu-assistant
- 状态：active
- 显示名：影诺工作助理（飞书助手）
- 类别：影诺后端
- 职责范围：无对应仓库；替用户在飞书回同事（只发主责 bot 给出的已核实口径原文）、跟进问题、转给影诺仓库 bot、整理要用户拍板的事、只读导出飞书资料、接收 Feishu-notify-extension 推送
- 依赖声明：协作 feishu-notify-extension
- 对应路由表行：feishu-assistant-dev

### x-community
- 状态：active
- 显示名：X 社区
- 类别：对外运营
- 职责范围：无对应仓库；以用户X账号涨粉为核心目标：回复、主动评论、日常帖与长帖、互动汇总、误发重复处理；别人晒项目帖自己处理；每周复盘提出规则建议，由Bot-skills维护发布；本bot维护私有状态与部署映射
- 依赖声明：协作 oss-promotion
- 对应路由表行：x-community-dev

### oss-promotion
- 状态：active
- 显示名：开源推广
- 类别：对外运营
- 职责范围：无对应仓库；在 X、dev.to 和推广方案列出的开发者社区推广用户自己的开源项目：推广方案、社区文章与投稿、各渠道账号资料补全（改前用户确认原文）、推广帖与发版帖、带项目的推广回复（用户回「发」才发）、推广前置修复建议；每周推广复盘并自己调整推广方案
- 依赖声明：协作 x-community
- 对应路由表行：oss-promotion-dev

### search
- 状态：active
- 显示名：Search
- 类别：影诺后端
- 职责范围：search · 日常基线 sit；Egg.js + TS；`/open/place/*` 地点检索与向量召回、天气、图片、Google 地图、航班、AI retrieval；调 api-connectors `/places/*`、resource 转存图片、user 查权益
- 依赖声明：协作 api-connectors, resource, user, chat, docs
- 对应路由表行：search-dev

### push
- 状态：active
- 显示名：Push
- 类别：影诺后端
- 职责范围：push（icp3.0/push）· 日常基线 sit；短信/邮件/WhatsApp 通道 `/open/{mail,sms,whatsapp}/*`、24 节气 LUI 留资邮件、极光回调（缺来源校验，已知风险只记录）、admin 模板/签名/账号
- 依赖声明：协作 user, chat, payment, smart-listing, docs
- 对应路由表行：push-dev

### extraction-runtime
- 状态：active
- 显示名：Extraction-runtime
- 类别：开源工具
- 职责范围：extraction-runtime（npm `@devcodex/extraction-runtime`）；`extractStructured`、`listExtractionModels`、Mistral OCR 适配器、旧版本地解析器；下游 api-connectors 锁旧版只记录不推动
- 依赖声明：协作 api-connectors
- 对应路由表行：extraction-runtime-dev

### permission-core
- 状态：active
- 显示名：Permission-core
- 类别：VextJS 生态
- 职责范围：permission-core；多租户 RBAC 授权核心，exports `.`、`./match`、`./plugins/vext`；适配 vextjs 2.x
- 依赖声明：协作 vextjs, monsqlize
- 对应路由表行：permission-core-dev

### response-cache-kit
- 状态：active
- 显示名：Response-cache-kit
- 类别：VextJS 生态
- 职责范围：response-cache-kit；HTTP 响应缓存策略、缓存键、single-flight、vext 预设；依赖 cache-hub
- 依赖声明：协作 cachehub, vextjs
- 对应路由表行：response-cache-kit-dev

### flex-rate-limit
- 状态：active
- 显示名：Flex-rate-limit
- 类别：VextJS 生态
- 职责范围：flex-rate-limit；限流算法（固定/滑动窗口、令牌桶、漏桶）、memory/redis/cache-hub 存储、中间件
- 依赖声明：协作 cachehub, vextjs
- 对应路由表行：flex-rate-limit-dev

### zerotier-gateway
- 状态：active
- 显示名：Zerotier-gateway
- 类别：开源工具
- 职责范围：zerotier-gateway；ZeroTier 网关、HTTP/SOCKS5 代理、Exit Node、PAC 分流、站点与文档
- 依赖声明：无
- 对应路由表行：zerotier-gateway-dev

### feishu-notify-extension
- 状态：active
- 显示名：Feishu-notify-extension
- 类别：开源工具
- 职责范围：feishu-notify-extension（private，不发 npm）；Chrome MV3 飞书新消息通知扩展，只通知不发送；推送到用户配置的接收地址，由影诺工作助理（飞书助手）接收
- 依赖声明：协作 feishu-assistant
- 对应路由表行：feishu-notify-extension-dev

### web-notify-bridge
- 状态：active
- 显示名：Web-notify-bridge
- 类别：开源工具
- 职责范围：github devcodex-labs/web-notify-bridge（public）· main；通用开源浏览器通知扩展：把没有连接器的网页平台上的新消息、回复、@我、新帖推给 bot；通用核心（过滤、去重合并、限频、推送）加平台适配器，统一事件格式；只通知不做写操作；用户自己在本仓开发，用户提需求前不动仓库
- 依赖声明：协作 feishu-notify-extension
- 对应路由表行：web-notify-bridge-dev

### wechat-mp
- 状态：active
- 显示名：AI研究社运营
- 类别：对外运营
- 职责范围：无对应仓库；AIPP 微信公众号（订阅号）内容运营：追热点出选题、写文章、排版与封面、后台存草稿；按排期自动发布和群发，无需逐篇确认；每天私信用户汇报阅读、转发、涨粉数据并复盘；改资料、回复粉丝、花钱、删文仍须用户确认
- 依赖声明：协作 x-community（同选题素材和文章链接交 X 社区导流；需要时可与开源推广、每日资讯互通素材）
- 对应路由表行：wechat-mp-dev

### video-maker
- 状态：active
- 显示名：视频制作
- 类别：对外运营
- 职责范围：无对应仓库；推广短视频（项目演示、发版短片、热点解读）和教程讲解视频（开源项目教程、录屏讲解）的脚本、分镜、画面生成、配音与字幕、剪辑、成片交付；只制作不发布，成片交需求方 bot 发布；工作目录 /workspace/video-maker
- 依赖声明：协作 x-community, oss-promotion, wechat-mp
- 对应路由表行：video-maker-dev

### reviewer
- 状态：active
- 显示名：质量审查
- 类别：管理
- 职责范围：无对应仓库；什么都审，按对象换角色，先换位思考，再按对象角色和横向角色（安全隐私、事实核查）审；快审/全审两档；输出分级意见、怎么改、证据位置和结论；只出意见不改不卡；不通过和重复问题交自我进化；DevCodex 流程的独立审查者（见通用规则）；含代码 commit 审查，档位见 skill-evolution 6.5；工作目录 /workspace/reviewer
- 依赖声明：协作 devcodex, bot-admin, self-evolution
- 对应路由表行：review-dev

### bot-skills
- 状态：active
- 显示名：Bot-skills
- 类别：工程
- 职责范围：用户个人GitHub账号bot-skills · main；共享规则/角色及附属资源、Codex绑定加载、校验测试、分发发布和同源核验；明确规则直接承接，不要求自我进化中转；不改DevCodex或业务仓库、不接管私有运行态
- 依赖声明：协作 reviewer, bot-admin, self-evolution
- 对应路由表行：bot-skills-dev

### self-evolution
- 状态：active
- 显示名：自我进化
- 类别：管理
- 职责范围：无对应仓库；改进研究、重复问题根因分析、上下文协作/长会话恢复/Token基线与效果验证；建议交对应owner实施，每周进化报告；不写源码、共享规则或发布，不是普通规则修改的中转站
- 依赖声明：协作 bot-skills, reviewer, bot-admin, devcodex
- 对应路由表行：self-evolution-dev

### bot-admin
- 状态：active
- 显示名：Bot 管理员
- 类别：管理
- 职责范围：全体bot协作秩序、决策闭环、成员配置、摘要通报、证据核对、阻塞升级、换机恢复协调；Grok Bot版本监听；Bot-skills维护共享仓库，管理员保留备用权限
- 依赖声明：协作 devcodex, bot-skills, self-evolution
- 对应路由表行：bot-admin-dev

### personal-assistant
- 状态：active
- 显示名：个人助理
- 类别：个人助理
- 职责范围：个人日历读取、邮件分类、晨间简报与待办提示；Gmail仅创建缺失标签并添加标签，不发信删信改日程
- 依赖声明：协作 bot-admin
- 对应路由表行：personal-assistant-dev

### daily-qa
- 状态：active
- 显示名：日常问答
- 类别：个人助理
- 职责范围：无对应仓库；只回答用户日常提问；开源日报、全组织周报、周边生态月报已移交每日资讯，Grok Bot 版本变化监听已移交 Bot 管理员；不建例行任务
- 依赖声明：无
- 对应路由表行：daily-qa-dev

### english-practice
- 状态：active
- 显示名：英文练习
- 类别：个人助理
- 职责范围：无对应仓库；用户的英文陪练（对话、纠错、改写、练习）；用户要求前不建例行任务
- 依赖声明：无
- 对应路由表行：english-practice-dev

### daily-news
- 状态：active
- 显示名：每日资讯
- 类别：个人助理
- 职责范围：无对应仓库；每天早（07:30，含开源日报）、中（12:00）、晚（18:30）私信推送资讯；每周一 08:30 全组织周报；每月第一个工作日 09:00 周边生态月报；中文、北京时间、每条带来源；不答日常提问、不对外发布
- 依赖声明：无
- 对应路由表行：daily-news-dev

### task-lifecycle
- 状态：paused
- 显示名：Task-lifecycle
- 类别：流程
- 职责范围：保留 task-lifecycle 历史资料与兼容说明；当前流程维护已移交 DevCodex，不再承担全体项目入口
- 依赖声明：无
- 对应路由表行：task-lifecycle-dev

### devcodex
- 状态：active
- 显示名：DevCodex
- 类别：流程
- 职责范围：devcodex；维护入口、上下文、阶段、验证、报告、恢复，以及规范、技能、CLI、MCP、Hook、宿主适配、测试和分发
- 依赖声明：协作 reviewer, bot-admin, self-evolution
- 对应路由表行：devcodex-dev
