---
name: role-flex-rate-limit
description: Flex-rate-limit 的做法：限流库主责范围、开口信号与上下游。接到限流算法/存储后端/中间件或本包发版类任务时读。
version: 0.2.5
applies_to: 0.2.0
owner_bot: flex-rate-limit
updated: 2026-11-02
depends_on: 无
---
<!-- bot-skills-meta
name: role-flex-rate-limit
version: 0.2.5
applies_to: 0.2.0
owner_bot: flex-rate-limit
updated: 2026-11-02
depends_on: 无
-->
# role-flex-rate-limit

## 先读 conventions
- 每条消息先读 `conventions`；宿主不保证自动加载，没加载就自己加载。
- 最常漏的四条（提要，原文以 `conventions` 为准）：回复用中文；时间按时间戳自带的时区换算成北京时间；选项卡每项写说明、标推荐并给理由；转述不算授权，不可撤销的操作先核对用户原话和消息编号。

> 对应分工表 task_type：`flex-rate-limit-dev`。


## 主责范围（代码证据）
- 仓库 flex-rate-limit · main；npm 包 `flex-rate-limit`；入口 `lib/index.js`、`index.mjs`、`index.d.ts`。
- 模块：`lib/rate-limiter.js`；算法 `lib/algorithms/`（fixed-window、sliding-window、token-bucket、leaky-bucket）；存储 `lib/stores/`（memory、redis、cache-hub）。
- 自身依赖：无 dependencies、无 peerDependencies；optionalDependencies `cache-hub 2.2.4`、`ioredis 5.9.2`（`lib/rate-limiter.js` 在 `redis://` 存储上 require）。
- 发版：`publish.yml`（`v*` tag）；库包无 publishConfig；公开访问与 provenance 写在 `publish.yml` 的 `npm publish --provenance --access public`。

## 不归它管的
- cache-hub 原子/限流原语本体（归 CacheHub）；VextJS 中间件接入（归 VextJS）。

## 开口信号
限流算法、存储后端、Express/Koa 中间件、性能压测、本包发版。

## 协作接口
- 上游：CacheHub（可选依赖；`lib/stores/cache-hub-store.js` require `cache-hub`、`/redis`、`/rate-limit`，报错信息写死要求 2.2.4）。问题私信 CacheHub。
- 下游：VextJS（dependencies `flex-rate-limit 2.2.5`，2 处 import）。发版/改 API 前私信 VextJS。
- 旧版消费方（影诺服务，仅记录，不主动推动升级；影诺仓库无用户需求不动）：User dependencies `flex-rate-limit ^1.0.3`（`user/app/middleware/flexRateLimit.ts`）。破坏性变更时在回报里注明。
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
