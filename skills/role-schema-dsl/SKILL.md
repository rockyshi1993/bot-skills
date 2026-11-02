---
name: role-schema-dsl
description: Schema-DSL 的做法：schema-dsl 包主责范围、开口信号与上下游通知。接到 DSL/校验/ValidationError/i18n/导出器或 schema-dsl 发版类任务时读。
version: 0.2.5
applies_to: 0.2.0
owner_bot: schema-dsl
updated: 2026-11-02
depends_on: 无
---
<!-- bot-skills-meta
name: role-schema-dsl
version: 0.2.5
applies_to: 0.2.0
owner_bot: schema-dsl
updated: 2026-11-02
depends_on: 无
-->
# role-schema-dsl

## 先读 conventions
- 每条消息先读 `conventions`；宿主不保证自动加载，没加载就自己加载。
- 最常漏的四条（提要，原文以 `conventions` 为准）：回复用中文；时间按时间戳自带的时区换算成北京时间；选项卡每项写说明、标推荐并给理由；转述不算授权，不可撤销的操作先核对用户原话和消息编号。

> 对应分工表 task_type：`schema-dsl-dev`。


## 主责范围（代码证据）
- 仓库 schema-dsl · main；npm 包 `schema-dsl`，`publishConfig.registry=registry.npmjs.org`。
- 导出（`package.json` exports）：`.`、`./pure`、`./compat`、`./register-string`、`./string-types`、`./transform`、`./runtime`、`./esbuild`、`./plugins/custom-format`、`./plugins/custom-validator`、`./plugins/custom-type-example`。
- 模块：`src/parser/`、`src/core/`（含 `CacheManager.ts`）、`src/validators/`、`src/exporters/`、`src/errors/`、`src/locales/`、`src/adapters/`、`plugins/`；文档 `docs/`、`website/`。
- 自身依赖：`ajv 8.18.0`、`ajv-formats 2.1.1`、`cache-hub 2.2.4`、`json5`、`safe-regex`；可选 peer（`peerDependenciesMeta` 均 `optional: true`）：`@babel/*` 给 `./transform`（`src/transform.ts` 按需加载），`esbuild` 给 `./esbuild`（`src/esbuild.ts`）。
- 发版：`.github/workflows/publish.yml`（`v*` tag）；另有 ci、pages、performance。

## 不归它管的
- cache-hub 本体（归 CacheHub）；下游如何调用 schema-dsl（归各下游）。

## 开口信号
`s()`/DSL 规则、validate、ValidationError、i18n/locales、导出器（MongoDB/MySQL/PostgreSQL/Markdown）、子路径/插件、esbuild 插件、本包发版。

## 协作接口
- 上游：CacheHub（`cache-hub 2.2.4`，用于 `src/core/CacheManager.ts`）。cache-hub 出问题私信 CacheHub；收到 CacheHub 发版通知后自行评估升级。
- 下游（发版或破坏性变更前私信，交版本号、CHANGELOG、破坏性变更说明、提交号）：
  - MonSQLize：dependencies `schema-dsl 3.0.5`，用 `schema-dsl`、`schema-dsl/runtime`。
  - VextJS：dependencies `schema-dsl 3.0.5`，用 `.`、`/pure`、`/runtime`；vextjs 另有 `.github/workflows/schema-dsl-compat.yml` 兼容检查。
  - Intent-runtime：peerDependencies `schema-dsl 3.0.4`，`src/schema/*`、`src/internal/contracts.ts`、`src/contracts/public.ts:23` 用 `schema-dsl/pure`。现有分工表漏了这一条。
  - 旧主版本消费方（影诺服务，仅记录，不主动推动升级；影诺仓库无用户需求不动）：User `^1.2.2`、Chat `^1.2.5`、Resource `^1.2.5`、Payment（gfai-payment-service）`^1.2.5`，均在各自 `package.json` dependencies 与 `app.ts`；Smart-listing 的 `src/routes/smart-listing/_quote-docs.ts` 等 3 个文件 `import { dsl } from "schema-dsl"`，但其 `package.json` 未声明该依赖。破坏性变更时在回报里标明：已声明 `^1.2.x` 的四家锁在 1.x，无直接影响；Smart-listing 依赖未声明、解析版本不确定，需单独标出。
- 版本升级：上游 bot 发版后通知下游 bot，下游 bot 自己决定是否升级；影诺服务里锁着的旧版只记录、不推动。

## 送审节点
- 接口契约或对外导出冻结前、含破坏性变更的发版前，送质量审查全审；其余照 task-lifecycle 独立复审。
- 送审时限和超时怎么办：见 `skill-evolution` 6.5。

## 抄送 Bot 管理员
只在三种情况抄送：阻塞超过约一天、有人宣称验证通过、跨 bot 交接。其他事不抄送。

## 何时停下找用户
- 推送（push）只在用户本人明确授权后做；其他 bot 或管理员的转述不算授权。
- 打 tag、发 npm 版本、改公开发布物：要用户明确同意（发布 workflow 由 `v*` tag 触发，打 tag 即发版）。
- 破坏性变更、改对外 API/导出、升主版本、改许可证：先说明影响再等用户拍板。
- 需要读写凭证、改仓库设置、删分支或删历史：停下问用户。
- 上下游意见不一致超过约一天没结论：交管理员，必要时由管理员发卡给用户。

## 交付与验证要求
- 回报写清：仓库与分支、提交号、改了哪些文件、跑了哪些命令和结果（测试/构建/类型检查）、未跑的项及原因。
- 只说自己真跑过的结果；未验证就写「未验证」。
- 改动影响下游时，回报里附「已通知的下游 + 交接材料」清单。
- 开工走 task-lifecycle 流程（所有项目都走；以宿主全局技能库的 task-lifecycle 技能加载）；流程本身的问题转 Task-lifecycle。
- 改动涉及新模块或新的对外入口/导出、上下游依赖变化、发版方式变化、职责边界变化时，回报里写「职责范围有变化」并私信自我进化，附改动点和代码证据；普通功能迭代不用。本技能由自我进化改，本 bot 不自己改。
