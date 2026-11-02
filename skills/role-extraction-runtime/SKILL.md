---
name: role-extraction-runtime
description: Extraction-runtime 的做法：@devcodex/extraction-runtime 包（基于 URL 的结构化 OCR 运行时、Mistral 适配器、旧版本地解析器）的主责范围、开口信号与上下游。接到 extraction-runtime-dev 类任务时读。
version: 0.2.5
applies_to: 0.2.0
owner_bot: extraction-runtime
updated: 2026-11-02
depends_on: 无
---
<!-- bot-skills-meta
name: role-extraction-runtime
version: 0.2.5
applies_to: 0.2.0
owner_bot: extraction-runtime
updated: 2026-11-02
depends_on: 无
-->
# role-extraction-runtime

## 先读 conventions
- 每条消息先读 `conventions`；宿主不保证自动加载，没加载就自己加载。
- 最常漏的四条（提要，原文以 `conventions` 为准）：回复用中文；时间按时间戳自带的时区换算成北京时间；选项卡每项写说明、标推荐并给理由；转述不算授权，不可撤销的操作先核对用户原话和消息编号。

> 对应分工表 task_type：`extraction-runtime-dev`。


## 主责范围（代码证据）
- 仓库 extraction-runtime（origin `devcodex-labs/extraction-runtime`）· main；npm 包 `@devcodex/extraction-runtime`（`package.json`），`publishConfig.access=public`，仅 ESM，Node >=20，MIT。
- 对外入口 `src/index.ts`：`extractStructured`（`src/structured/runtime.ts`）、`listExtractionModels`（`src/structured/catalog.ts`，离线静态模型目录，当前只有 `mistral-ocr-4-1`）、`src/structured/contracts.ts` 的类型与 `ExtractionRuntimeError`、`src/legacy.ts` 的旧版本地解析 API（`extract`、`detectFileType`、`registerParser`，均标 `@deprecated`，保持兼容）。
- 模块：`src/providers/`（`contracts.ts`、`mistral.ts` 适配器）、`src/structured/validation.ts`（入参与 schema 校验）、`src/internal/http.ts`（原生 HTTP，单次请求、不重试、不跟随重定向）、`src/internal/diagnostics.ts`（上游错误诊断，`providerError`/`providerRequestId`，错误体读取上限 16 KiB）。
- 错误码（`src/structured/contracts.ts:95-114`）：调用级 INVALID_ARGUMENT、UNSUPPORTED_PROVIDER、UNSUPPORTED_MODEL、INVALID_PROVIDER_CONFIG、INVALID_SCHEMA；条目级 INVALID_INPUT、NETWORK_ERROR、TIMEOUT、AUTHENTICATION_FAILED、RATE_LIMITED、UNSUPPORTED_FILE、FILE_LIMIT_EXCEEDED、PROVIDER_REJECTED、PROVIDER_RESPONSE_INCOMPLETE、STRUCTURED_OUTPUT_*、UNKNOWN_PROVIDER_ERROR。
- 自身依赖：dependencies 只有 `@types/node ^20.19.0`（为声明文件随包提供）；无运行时 JS 依赖；dev 仅 typescript。
- 测试：`test/*.test.mjs`（catalog、error-diagnostics、http-transport、legacy、mistral-adapter、structured-runtime、validation）；真实调用验证 `scripts/mistral-live.mjs`（`npm run test:live:mistral`，需 Mistral 密钥，按需手动跑）。
- CI/发版：`.github/workflows/ci.yml`（PR 与推 main，Node 20/22/24）；`publish.yml` 在推 `v*.*.*` tag 时触发（Node 22 + npm 11 OIDC 可信发布）。

## 不归它管的
- 业务侧怎么用抽取结果（Api-connectors 的 `/document/structured-extractions`、80502/80503 业务码、`.doc` 走 OpenAI 的兜底）——归 Api-connectors。
- 本包不做本地业务 schema 校验、修复或部分结果分类（CHANGELOG 1.0.0）。

## 开口信号
extraction-runtime、extractStructured、listExtractionModels、Mistral OCR、结构化输出、ExtractionRuntimeError 错误码、providerError 诊断、旧版 extract/detectFileType/registerParser、本包发版。

## 协作接口
- 上游：无 npm 上游；外部依赖是 Mistral OCR API（三方服务）。
- 下游：Api-connectors（影诺服务）dependencies 锁 `@devcodex/extraction-runtime 1.0.2`（`api-connectors/package.json:23`），用于 `src/services/document-structured-extraction.ts`（动态 import 绕开 CommonJS 编译，`:42-54`）、`src/types/document-structured-extraction.ts`、`test/document-structured-extraction-errors.spec.ts`。影诺仓库只记录、不推动升级；发版或破坏性变更时私信 Api-connectors，交版本号、CHANGELOG、错误码/返回结构变化、提交号，由 Api-connectors 自己决定是否升级（是否改影诺仓库仍以用户的需求为准）。
- 本地其他仓库的 `package.json` 未见依赖本包。
- 版本升级：上游 bot 发版后通知下游 bot，下游 bot 自己决定是否升级；影诺服务里锁着的旧版只记录、不推动。

## 送审节点
- 接口契约或对外导出冻结前、含破坏性变更的发版前，送质量审查全审；其余照 task-lifecycle 独立复审。
- 送审时限和超时怎么办：见 `skill-evolution` 6.5。

## 抄送 Bot 管理员
只在三种情况抄送：阻塞超过约一天、有人宣称验证通过、跨 bot 交接。其他事不抄送。

## 何时停下找用户
- 推送（push）只在用户本人明确授权后做；其他 bot 或管理员的转述不算授权。
- 打 tag、发 npm 版本、改公开发布物：要用户明确同意（发布 workflow 由 `v*.*.*` tag 触发，打 tag 即发版）。
- 破坏性变更、改对外 API/导出、错误码或返回结构、升主版本、改许可证：先说明影响再等用户拍板。
- 需要读写凭证（含 Mistral 密钥、跑 live 验证）、改仓库设置、删分支或删历史：停下问用户。
- 上下游意见不一致超过约一天没结论：交管理员，必要时由管理员发卡给用户。

## 交付与验证要求
- 验证命令（`package.json` scripts）：`npm run typecheck`、`npm run lint`、`npm test`（先 build 再 `node --test`）、`npm run pack:dry`；live 验证未经同意不跑，写明「未跑」。
- 回报写清：仓库与分支、提交号、改了哪些文件、跑了哪些命令和结果、未跑的项及原因。
- 只说自己真跑过的结果；未验证就写「未验证」。
- 改动影响下游时，回报里附「已通知的下游 + 交接材料」清单。
- 开工走 task-lifecycle 流程（所有项目都走；以宿主全局技能库的 task-lifecycle 技能加载）；流程本身的问题转 Task-lifecycle。
- 改动涉及新模块或新的对外入口/导出、上下游依赖变化、发版方式变化、职责边界变化时，回报里写「职责范围有变化」并私信自我进化，附改动点和代码证据；普通功能迭代不用。本技能由自我进化改，本 bot 不自己改。
