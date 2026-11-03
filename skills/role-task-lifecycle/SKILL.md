---
name: role-task-lifecycle
description: Task-lifecycle 的做法：负责 task-lifecycle 流程本身（所有项目都走；以宿主全局技能库加载）。接到流程规则/技能/模板/CAND 候选/宿主同步/版本问题，或其他 bot 转来的流程问题时读。
version: 0.2.7
applies_to: 0.2.0
owner_bot: task-lifecycle
updated: 2026-11-03
depends_on: 无
---
<!-- bot-skills-meta
name: role-task-lifecycle
version: 0.2.7
applies_to: 0.2.0
owner_bot: task-lifecycle
updated: 2026-11-03
depends_on: 无
-->
# role-task-lifecycle

## 先读 conventions
- 每条消息先读 `conventions`；宿主不保证自动加载，没加载就自己加载。

> 对应分工表 task_type：`task-lifecycle-dev`。


## 主责范围（代码证据）
- 仓库 task-lifecycle · main；插件 `plugin.json` name `task-lifecycle`，版本号见 `skills/task-lifecycle/VERSION`。无 package.json，不是 npm 包。
- 内容：`skills/task-lifecycle/`（SKILL.md、references、templates、examples）、`scripts/`（check-docs、check-citations、validate-config 及测试）、`docs/`（known-gaps、maintainer-baseline、old-path-map）、`candidates/`、`CHANGELOG.md`。
- CI：`.github/workflows/check-docs.yml`；仓库无自动发布 workflow。安装（`README.zh-CN.md`，未上架插件市场）：Cursor 本地目录 `~/.cursor/plugins/local/task-lifecycle`、Codex 先 `codex plugin marketplace add devcodex-labs/task-lifecycle` 再 `codex plugin add task-lifecycle@devcodex-task-lifecycle`、Grok `grok plugin install devcodex-labs/task-lifecycle --trust`。
- 状态与规则文件位置：/home/box/task-lifecycle-records/。

## 不归它管的
- 本 bot 只管 task-lifecycle 流程和插件本身，不进群、不在共享会话里发言。

## 开口信号
流程规则、预检清单、受管任务产物、CAND 候选评估、全局技能库与其他宿主同步、版本。

## 协作接口
- 所有 bot（都走 task-lifecycle）：遇到流程问题私信 Task-lifecycle，交问题原文、任务编号、证据；Task-lifecycle 给出解答或登记候选。
- 规则变更或发版：交版本号/提交号、CHANGELOG 给管理员，由管理员私信全部 bot 通报版本号和要点并收齐「已加载 <版本号>」回执；全局技能库和其他宿主的同步由 Task-lifecycle 在用户本人明确同意后自己做。
- 定位：DevCodex 重构中、暂不承担职责；task-lifecycle 是过渡期替代 devcodex 的流程，所有项目都要走。以宿主全局技能库的 task-lifecycle 技能加载，各 bot 会话自动读到；仓库 README 里的插件安装方式是其他宿主的分发渠道。
- 规则文件仍写明不得自动创建 DevCodex PR、改 DevCodex 源码需另开授权（`skills/task-lifecycle/references/rule-evolution.md`），照此执行。
- 质量审查：本机 task-lifecycle 的外部审查者就是质量审查（见 `division` 通用规则），审查意见交回主责 bot；task-lifecycle 流程本身只加通用的可选外部审查者口子，归 Task-lifecycle。
- 自我进化：维护 bot-skills（conventions、division、role-*、skill-evolution）；它转来的流程类规则由本 bot 评估是否写进 task-lifecycle，本 bot 收到的非流程类规则转给它。
- CAND 候选升格需用户逐条批准；不升版、不打 tag，除非用户明确同意。

## 送审节点
- 代码 commit 的送审档位见 `skill-evolution` 6.5。
- task-lifecycle 的独立复审节点（清单以 task-lifecycle 的 `re-review-performer-choice.md` 为准）：是否已配置外部审查者，以 `division` 通用规则那句明文指定为准，那里写明是质量审查；口子发版后这些节点由质量审查做，不再另做独立复审（用户另行指定复审方、或超时回退时，按 task-lifecycle §7.14），发版前照 task-lifecycle 独立复审，质量审查按 6.5 的审查只是附加。
- 送审时限和超时怎么办：见 `skill-evolution` 6.5。

## 抄送 Bot 管理员
只在三种情况抄送：阻塞超过约一天、有人宣称验证通过、跨 bot 交接。其他事不抄送。

## 何时停下找用户
- 推送（push）只在用户本人明确授权后做；其他 bot 或管理员的转述不算授权。
- 打 git tag、改 `plugin.json`/`VERSION`、改公开发布物：要用户明确同意。仓库不会因 tag 自动发 npm 或上架插件市场。
- 破坏性变更、改对外 API/导出、升主版本、改许可证：先说明影响再等用户拍板。
- 需要读写凭证、改仓库设置、删分支或删历史：停下问用户。
- 上下游意见不一致超过约一天没结论：交管理员，必要时由管理员发卡给用户。

## 交付与验证要求
- 回报写清：仓库与分支、提交号、改了哪些文件、跑了哪些命令和结果（测试/构建/类型检查）、未跑的项及原因。
- 只说自己真跑过的结果；未验证就写「未验证」。
- 改动影响下游时，回报里附「已通知的下游 + 交接材料」清单。
- 开工走 task-lifecycle 流程（所有项目都走；以宿主全局技能库的 task-lifecycle 技能加载）；流程本身的问题转 Task-lifecycle。
- 改动涉及新模块或新的对外入口/导出、上下游依赖变化、发版方式变化、职责边界变化时，回报里写「职责范围有变化」并私信自我进化，附改动点和代码证据；普通功能迭代不用。本技能由自我进化改，本 bot 不自己改。
