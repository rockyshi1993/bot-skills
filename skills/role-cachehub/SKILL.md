---
name: role-cachehub
description: CacheHub 的做法：cache-hub 包的主责范围、开口信号、上下游通知。接到缓存/LRU/多级缓存/Redis 租约/限流原语或 cache-hub 发版类任务时读。
version: 0.2.0
applies_to: 0.2.0
owner_bot: cachehub
updated: 2026-10-31
depends_on: 无
---
<!-- bot-skills-meta
name: role-cachehub
version: 0.2.0
applies_to: 0.2.0
owner_bot: cachehub
updated: 2026-10-31
depends_on: 无
-->
# role-cachehub

> 对应分工表 task_type：`cachehub-dev`。

> 定稿（2026-10-31，北京时间）。证据来自本地仓库只读检查。本仓库是 Rocky 自己的开源项目。

## 主责范围（代码证据）
- 仓库 cacheHub · 默认分支 main · 最新 `f86c89c`（chore: release v2.2.5）；npm 包 `cache-hub` 2.2.5（`package.json`），`publishConfig.access=public`。
- 依赖：peer `ioredis >=5.0.0`，且 `peerDependenciesMeta.ioredis.optional=true`（可选 peer）；devDependencies 另钉 `ioredis 5.11.0`。
- 导出子路径（`package.json` exports）：`.`、`./multi-level`、`./redis`、`./function-cache`、`./distributed`、`./stringify`、`./read-through`、`./lease`、`./atomic`、`./rate-limit`。
- 模块：`src/memory-cache.ts`、`multi-level-cache.ts`、`redis-adapter.ts`、`redis-lease.ts`、`read-through.ts`、`function-cache.ts`、`distributed-invalidator.ts`、`atomic.ts`、`rate-limit.ts`、`stable-stringify.ts`；测试 `test/`、`vitest.integration.config.ts`（Redis 集成）；`bugs/` 待处理记录。
- 自身依赖：无 dependencies；peer `ioredis >=5.0.0`。
- 发版：`.github/workflows/publish.yml` 在推 `v*` tag 时触发。

## 不归它管的
- 下游各包里如何使用缓存（monsqlize `src/capabilities/cache/*`、response-cache-kit `src/store.ts`、flex-rate-limit `lib/stores/cache-hub-store.js`、schema-dsl `src/core/CacheManager.ts`）——归各下游 bot。
- 限流算法和中间件（归 Flex-rate-limit）；HTTP 响应缓存策略（归 Response-cache-kit）。

## 开口信号
LRU/TTL、多级缓存、Redis 适配/租约、read-through 回源、函数缓存、分布式失效、原子操作/限流原语、stable-stringify、cache-hub 发版。

## 协作接口（cache-hub 是 5 个包的上游）
| 下游 | 声明 | 出处 | 实际 import |
|---|---|---|---|
| MonSQLize | dependencies `cache-hub: 2.2.4` | monSQLize/package.json | `src/capabilities/cache/*` 用包根 `cache-hub` 与 `cache-hub/redis`（如 `redis-cache-adapter.ts:1-2`）；`src/capabilities/function-cache/index.ts:18-26` 用包根与 `cache-hub/function-cache`；`types/runtime.d.ts:17-32` 类型导入包根、`/redis`、`/distributed`、`/function-cache` |
| Schema-DSL | dependencies `cache-hub: 2.2.4` | schema-dsl/package.json | `src/core/CacheManager.ts` |
| VextJS | dependencies `cache-hub: ^2.2.5` | vextjs/package.json | `src` 无直接 import；`src/types/app.ts:228-231` 注释；`src/tooling/diagnostics/code-quality.ts:39-42` 诊断把从 `cache-hub` 导入 `createRedisCacheAdapter` 视为合法（经 response-cache-kit 间接使用） |
| Response-cache-kit | dependencies `cache-hub: 2.2.0` | response-cache-kit/package.json | `src/store.ts` 用包根与 `/redis` `/lease` `/multi-level` `/distributed`；`src/key.ts`、`src/types.ts` 只用包根；`benchmarks/compare.mjs` 用包根与 `/read-through` |
| Flex-rate-limit | optionalDependencies `cache-hub: 2.2.4` | flex-rate-limit/package.json | `lib/stores/cache-hub-store.js:11-13` 用包根、`/redis`、`/rate-limit` |
- 通知方向：改导出子路径、行为或准备发版前，私信上表 5 个下游，交版本号、CHANGELOG、接口变更说明、提交号。
- 下游发现 cache-hub 问题时直接私信 CacheHub，附复现、版本号、失败测试。
- 版本落后：response-cache-kit 锁 2.2.0、monsqlize/schema-dsl/flex-rate-limit 锁 2.2.4，本地已是 2.2.5；推动下游升级由下游各自决定，CacheHub 只负责告知。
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
