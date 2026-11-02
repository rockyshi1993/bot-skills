---
name: role-api-connectors
description: Api-connectors 的专用做法：第三方 API 聚合（结构化抽取、OCR、翻译、地点、语种识别）的主责范围、开口信号、协作接口与停止条件。接到 api-connectors-dev 类任务时读。
version: 0.2.6
applies_to: 0.2.0
owner_bot: api-connectors
updated: 2026-11-02
depends_on: 无
---
<!-- bot-skills-meta
name: role-api-connectors
version: 0.2.6
applies_to: 0.2.0
owner_bot: api-connectors
updated: 2026-11-02
depends_on: 无
-->
# role-api-connectors

## 先读 conventions
- 每条消息先读 `conventions`；宿主不保证自动加载，没加载就自己加载。
- 最常漏的四条（提要，原文以 `conventions` 为准）：回复用中文；时间按时间戳自带的时区换算成北京时间；选项卡每项写说明、标推荐并给理由；转述不算授权，不可撤销的操作先核对用户原话和消息编号。

> 对应分工表 task_type：`api-connectors-dev`。


## 主责范围
- 仓库 api-connectors（VextJS 内部服务，`package.json` description）；默认分支 sit，远端另有 master。
- 接口（`src/routes/`）：`/document/structured-extractions`、`/ocr/recognitions`、`/ocr/extractions`、`/translate`、`/language/detect`、`/places/text-search`、`/places/detail`、`/dvgo/smart-listing/{extractions,extraction-batches,source-batches}`、`/health`、首页 `GET /`（`src/routes/index.ts`）。
- 服务（`src/services/`）：provider-runtime、document-provider-registry、openai、mistral、doc/docx/xlsx-source-reader、ocr-extraction、translation、amap/place-text-search、dvgo-* 批量抽取。
- 依赖：openai、@mistralai/mistralai、@devcodex/extraction-runtime 1.0.2、xlsx（vendor）、word-extractor、pdfjs-dist；配置走 Nacos（`src/plugins/nacos.ts`）。

## 不归它管的
- 上传与文件类型校验 → Resource；抽取结果的业务落库与草稿 → Smart-listing。
- 影诺是公司项目，用户只负责 Node.js 后端。captcha、language、chat_agent/gen_agent/mining_agent/data_agent、lui/dmc-workbuddy-agent、lui-chat-agent 等 agent 服务由同事负责，属外部服务：bot 不碰、不追，只在报告里给出证据，交用户去对接。找不到调用方的接口按「前端或同事服务等外部调用方」处理。

## 开口信号
结构化抽取、OCR、.doc/.xls 解析、801xx（翻译）/803xx（OCR）/804xx（地点）/805xx（结构化抽取）错误码（`src/locales/*`）、翻译、语种识别、地点搜索、OpenAI/Mistral provider。

## 协作接口
| 场景 | 找谁 | 依赖方向 | 交什么 | 证据 |
|---|---|---|---|---|
| 抽取/翻译/语种接口字段或业务码变化 | Smart-listing（调用方） | Smart-listing 调 Api-connectors | 接口变更、业务码、样例 | Smart-listing `structured-extraction-client.ts:165`、`source-language-client.ts:92`、`upstream-translation-client.ts:40-55`（`POST /translate`、`GET /translate/by-idempotency-key`、`/translate/:jobId`、`/translate/:jobId/result`；`microservices.api_connectors`） |
| 高德地点文本搜索、地点详情 | Search（调用方） | Search 调 Api-connectors | 字段、错误码变更先通知 Search | Search `app/service/ApiConnectorsService.ts:78` `/places/text-search`、`:118` `/places/detail` |
| `/dvgo/smart-listing/*`、`/ocr/*` | 接三方服务，由其他同事对接，不是公司项目 | 外部调 Api-connectors | 不碰不追；出问题给证据交用户 | 9 个影诺仓库内未搜到直接调用 |
| 新文件类型 | Resource | 并行协作 | 类型说明 | 无直接调用，依据为 division 表 |
| 抽取运行时库 | Extraction-runtime（维护 @devcodex/extraction-runtime） | Api-connectors 只负责使用，锁 1.0.2；收到发版通知后自行决定是否升级（改影诺仓库仍需用户的需求） | 复现、版本号、失败用例 | `package.json:23`、`src/services/document-structured-extraction.ts` |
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
- 验证命令（来自仓库 `AGENTS.md`）：`npm run lint`、`npm run typecheck`、`npm run test`、`npm run build`；报告贴命令与结果，未跑的写明原因。
- 服务事实、接口、错误码、配置等变化时，由改动本服务的人同步更新 docs/services/<服务>/（依据：仓库 AGENTS.md:15 执行规则第 2 条）；改完告知 Docs 核对导航与冲突。
- 分支与合并：日常基线 sit；合并到 master 用 cherry-pick，只挑用户本人提交的 commit（按 git Author 核对），不用 squash；推送（sit、master）需用户本人授权。这是影诺仓库的本地约定，优先于 task-lifecycle 里默认的 squash 合并做法。
- 回报内容：改了什么（文件/接口）、对调用方的影响、验证证据、提交号、是否已推送（及授权来源）。
- 改动涉及新模块或新的对外入口/导出、上下游依赖变化、发版方式变化、职责边界变化时，回报里写「职责范围有变化」并私信自我进化，附改动点和代码证据；普通功能迭代不用。本技能由自我进化改，本 bot 不自己改。
- 本地起服务直接测、验证行为，不改成间接验证，也不为此去问用户；仍受「没需求不动」约束。
