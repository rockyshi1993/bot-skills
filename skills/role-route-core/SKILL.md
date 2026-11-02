---
name: role-route-core
description: Route-core 的做法：route-core 路由引擎主责范围、开口信号与下游 VextJS 对齐。接到路由匹配/trie/编译器/codegen 或 route-core 发版类任务时读。
version: 0.2.5
applies_to: 0.2.0
owner_bot: route-core
updated: 2026-11-02
depends_on: 无
---
<!-- bot-skills-meta
name: role-route-core
version: 0.2.5
applies_to: 0.2.0
owner_bot: route-core
updated: 2026-11-02
depends_on: 无
-->
# role-route-core

## 先读 conventions
- 每条消息先读 `conventions`；宿主不保证自动加载，没加载就自己加载。
- 最常漏的四条（提要，原文以 `conventions` 为准）：回复用中文；时间按时间戳自带的时区换算成北京时间；选项卡每项写说明、标推荐并给理由；转述不算授权，不可撤销的操作先核对用户原话和消息编号。

> 对应分工表 task_type：`route-core-dev`。


## 主责范围（代码证据）
- 仓库 route-core · main；npm 包 `route-core`，exports 仅 `.`。
- 零运行时依赖（`package.json` 无 dependencies；devDependencies `find-my-way` 用于基准对比、`typescript`）。
- 模块：`src/index.ts`、`create-router.ts`、`errors.ts`、`constants.ts`、`types.ts`、`src/backend/`、`src/internal/`；测试 `test/router.test.mjs`、`hot-router.test.mjs`、`package-entry.test.mjs`、`vext-compat.test.mjs`；`benchmark/`。
- 发版：`publish.yml`（`v*` tag）。

## 不归它管的
- VextJS 适配器如何调用路由（`vextjs/src/adapters/native/*`、`hono/adapter.ts` 归 VextJS）。

## 开口信号
路由匹配语义、参数/通配、trie、编译器/codegen、热更新路由、性能基准、本包发版。

## 协作接口
- 上游：无。
- 下游：VextJS（dependencies `route-core 0.0.8`，`src/adapters/native/*`、`src/adapters/hono/adapter.ts` 等 4 处 import）。改匹配语义或返回结构前先私信 VextJS 对齐，交接口变更说明和 `test/vext-compat.test.mjs` 结果；发版前通知 VextJS。
- VextJS 发现路由问题时私信 Route-core。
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
