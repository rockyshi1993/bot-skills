---
name: role-response-cache-kit
description: Response-cache-kit 的做法：HTTP 响应缓存工具包主责范围、开口信号与上下游。接到响应缓存/缓存头/single-flight/vext 预设或本包发版类任务时读。
version: 0.2.0
applies_to: 0.2.0
owner_bot: response-cache-kit
updated: 2026-10-31
depends_on: 无
---
<!-- bot-skills-meta
name: role-response-cache-kit
version: 0.2.0
applies_to: 0.2.0
owner_bot: response-cache-kit
updated: 2026-10-31
depends_on: 无
-->
# role-response-cache-kit

> 对应分工表 task_type：`response-cache-kit-dev`。

> 定稿（2026-10-31，北京时间）。证据来自本地仓库只读检查。本仓库是 Rocky 自己的开源项目。

## 主责范围（代码证据）
- 仓库 response-cache-kit · main · 最新 `95e3b1f`（release v1.2.2）；npm 包 `response-cache-kit` 1.2.2，exports 仅 `.`。
- 模块：`src/response-cache.ts`、`policy.ts`、`key.ts`、`cache-headers.ts`、`headers.ts`、`single-flight.ts`、`snapshot.ts`、`store.ts`、`adapter.ts`、`presets/vext.ts`；`benchmarks/`。
- 自身依赖：`cache-hub 2.2.0`（本地 cache-hub 已 2.2.5）。
- 发版：`publish.yml`（`v*` tag）。

## 不归它管的
- cache-hub 存储原语（归 CacheHub）；VextJS 内的接入配置（`vextjs/src/types/app.ts` 归 VextJS）。

## 开口信号
响应缓存策略、缓存键、Cache-Control/ETag 头、single-flight、快照、vext 预设、本包发版。

## 协作接口
- 上游：CacheHub（`src/store.ts` 用包根与 `/redis`、`/lease`、`/multi-level`、`/distributed`；`src/key.ts`、`src/types.ts` 只用包根；`benchmarks/compare.mjs` 用包根与 `/read-through`）。问题私信 CacheHub；是否从 2.2.0 升级由本 bot 评估。
- 下游：VextJS（dependencies `response-cache-kit 1.2.2`，5 处 import）。发版/改 API 前私信 VextJS，交版本号、CHANGELOG。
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
