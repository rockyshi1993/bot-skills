---
name: role-permission-core
description: Permission-core 的做法：多租户 RBAC 授权核心主责范围、开口信号与上游依赖。接到权限/RBAC/策略/菜单/Vext 插件或本包发版类任务时读。
version: 0.2.0
applies_to: 0.2.0
owner_bot: permission-core
updated: 2026-10-31
depends_on: 无
---
<!-- bot-skills-meta
name: role-permission-core
version: 0.2.0
applies_to: 0.2.0
owner_bot: permission-core
updated: 2026-10-31
depends_on: 无
-->
# role-permission-core

> 对应分工表 task_type：`permission-core-dev`。

> 定稿（2026-10-31，北京时间）。证据来自本地仓库只读检查。本仓库是 Rocky 自己的开源项目。

## 主责范围（代码证据）
- 仓库 permission-core · main · 最新 `12766c7`（fix: support VextJS 1.0.1）；npm 包 `permission-core` 4.0.0；exports `.`、`./match`、`./plugins/vext`。
- 模块：`src/rbac/`、`src/policy/`、`src/check/`、`src/scope/`、`src/menu/`、`src/data/`、`src/persistence/`、`src/cache/`、`src/core/`、`src/plugins/vext/`（plugin、manifest、request、transparent-db 等）。
- 自身依赖：`mongodb 6.21.0`；必需 peer `monsqlize 3.3.0`；可选 peer `vextjs ^1.0.1`（`peerDependenciesMeta.vextjs.optional=true`，只覆盖 `./plugins/vext`，devDependencies 钉 `1.0.1`）；无 optionalDependencies。
- 发版：`publish.yml`（`v*` tag）；另有 ci、pages。

## 不归它管的
- MonSQLize、VextJS 本体。

## 开口信号
RBAC、角色/权限计算、策略条件、数据范围、菜单权限、语义缓存、Vext 插件、本包发版。

## 协作接口
- 上游 MonSQLize：peer `monsqlize 3.3.0`，`src/types/*`、`src/cache/semantic-cache.ts` 等 28 处 import；本地 monsqlize 已 3.5.1。问题私信 MonSQLize；收到其发版通知后验证。
- 上游 VextJS：peer `vextjs ^1.0.1`，`src/plugins/vext/*` 8 处 import；本地 vextjs 已 2.1.0，不在 peer 范围内。
- 已定方向（Rocky 2026-10-31）：适配升级到 vextjs 2.x，由 Permission-core 主责，VextJS 协作提供 1.x→2.x 的接口变化说明并复核插件用法；开工仍走 task-lifecycle 流程，推送、打 tag、发版仍需 Rocky 本人授权。本草案不改代码。
- 下游：除本仓 `website/package.json`（`"permission-core": "file:.."`）外，本地未见依赖本包的仓库；外部使用者待确认。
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
