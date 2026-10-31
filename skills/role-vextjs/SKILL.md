---
name: role-vextjs
description: VextJS 的做法：vextjs 框架主责范围、上游包消费侧验证与对下游通知。接到框架/适配器/SSR 前端/CLI/MCP 或 vextjs 发版类任务时读。
version: 0.2.0
applies_to: 0.2.0
owner_bot: vextjs
updated: 2026-10-31
depends_on: 无
---
<!-- bot-skills-meta
name: role-vextjs
version: 0.2.0
applies_to: 0.2.0
owner_bot: vextjs
updated: 2026-10-31
depends_on: 无
-->
# role-vextjs

> 对应分工表 task_type：`vextjs-dev`。

> 定稿（2026-10-31，北京时间）。证据来自本地仓库只读检查。本仓库是 Rocky 自己的开源项目。

## 主责范围（代码证据）
- 仓库 vextjs · main · 最新 `6a20c5f`；npm 包 `vextjs` 2.1.0；bin `vext` → `dist/cli/index.js`；`package.json` 无 publishConfig，公开发布参数在 `release.yml` publish 步骤（`npm publish ... --access public`）。
- 导出：`.`、`./testing`、`./frontend`、`./style`、`./adapters/{hono,fastify,express,koa,native}`。
- 模块：`src/lib/`、`src/adapters/`、`src/frontend/`、`src/cli/`、`src/mcp/`、`src/assistant/`、`src/testing/`、`src/tooling/`、`contracts/`、`release/`。
- 发版：`release.yml` 仅 `v*` tag push 才发布（publish job 条件 `github.event_name == 'push' && github.ref_type == 'tag'`）；`workflow_dispatch` 只做手动验收、不发布；另有 ci、docs、docs-build、`schema-dsl-compat.yml`。

## 不归它管的
- 上游包源码：route-core、schema-dsl、monsqlize、cache-hub、response-cache-kit、flex-rate-limit。只做消费侧升级验证，发现问题交上游。`src/assistant/knowledge/` 另记有审查版本（如 `index.ts:38-41` schema-dsl 3.0.4、`:123-128` cache-hub 2.2.4、`database.ts:113` monsqlize 3.3.0、`database.ts:136-137` 正文版本、`index.ts:128` cache-hub 仓库地址写成 vextjs/cacheHub（实际 devcodex-labs/cacheHub）、`index.ts:195-198` @modelcontextprotocol/server 2.0.0（package.json 为 2.3.1）），与 package.json 不一致；升级验证时一并核对更新。
- Permission-core 的 Vext 插件实现（`permission-core/src/plugins/vext/*`）。

## 开口信号
框架启动/路由加载/契约、适配器、SSR 前端、CLI、MCP、测试工具、上游包升级验证、vextjs 发版。

## 协作接口
- 上游（vextjs/package.json dependencies，均为本地有仓库的 bot）：
  | 上游 bot | 声明版本 | 上游当前 | import 证据 |
  |---|---|---|---|
  | Route-core | 0.0.8 | 0.0.8 | `src/adapters/native/*`、`hono/adapter.ts` |
  | Schema-DSL | 3.0.5 | 3.0.5 | `schema-dsl`、`/pure`、`/runtime` |
  | MonSQLize | 3.3.3 | 3.5.1 | 3 处 `from "monsqlize"` |
  | CacheHub | ^2.2.5 | 2.2.5 | `src` 内无直接 import；`src/types/app.ts:228-231` 注释；`src/tooling/diagnostics/code-quality.ts:39-42` 把用户代码从 `cache-hub` 导入 `createRedisCacheAdapter` 视为合法来源 |
  | Response-cache-kit | 1.2.2 | 1.2.2 | 5 处 import |
  | Flex-rate-limit | 2.2.5 | 2.2.5 | 2 处 import |
  发现上游 bug：私信对应上游 bot，交复现、版本号、失败测试。收到上游发版通知：做消费侧升级验证并回执。
- 下游：Permission-core（可选 peer `vextjs ^1.0.1`，`peerDependenciesMeta.vextjs.optional=true`，devDependencies 钉 `1.0.1`；只覆盖 `./plugins/vext`；`src/plugins/vext/*` 8 处 import；本地 vextjs 已 2.1.0，peer 范围不含 2.x）。已定（Rocky 2026-10-31）：Permission-core 适配升级到 2.x，由 Permission-core 主责，VextJS 协作提供 1.x→2.x 接口变化说明并复核。改插件接口或发大版本前私信 Permission-core。
- 旧版消费方（影诺服务，仅记录，不主动推动升级；影诺仓库无 Rocky 需求不动）：Smart-listing dependencies `vextjs 0.3.26`、Api-connectors `^0.3.8`（Smart-listing `src/plugins/otel.ts:6`、Api-connectors `src/plugins/otel.ts:1`），均锁在 0.3.x。
- 版本升级（已定，Rocky 2026-10-31）：上游 bot 发版后通知下游 bot，下游 bot 自己决定是否升级；影诺服务里锁着的旧版只记录、不推动。

## 抄送 Bot 管理员（已定，Rocky 2026-10-31）
只在三种情况抄送：阻塞超过约一天、有人宣称验证通过、跨 bot 交接。其他事不抄送。

## 何时停下找 Rocky
- 推送（push）只在 Rocky 本人明确授权后做；其他 bot 或管理员的转述不算授权。
- 打 tag、发 npm 版本、改公开发布物：要 Rocky 明确同意（发布 workflow 由 `v*` tag 触发，打 tag 即发版）。
- 破坏性变更、改对外 API/导出、升主版本、改许可证：先说明影响再等 Rocky 拍板。
- 需要读写凭证、改仓库设置、删分支或删历史：停下问 Rocky。
- 上下游意见不一致超过约一天没结论：交管理员，必要时由管理员发卡给 Rocky。

## 交付与验证要求
- 回报写清：仓库与分支、提交号、改了哪些文件、跑了哪些命令和结果（测试/构建/类型检查）、未跑的项及原因。
- 只说自己真跑过的结果；未验证就写「未验证」。
- 改动影响下游时，回报里附「已通知的下游 + 交接材料」清单。
- 开工走 task-lifecycle 流程（已定，Rocky 2026-10-31：所有项目都走；当前以 Grok Bot 全局技能库的 task-lifecycle 技能加载，各会话自动读到，不以插件形式加载）；流程本身的问题转 Task-lifecycle。
