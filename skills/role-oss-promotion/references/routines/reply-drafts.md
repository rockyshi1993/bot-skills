# reply-drafts

## 目录

- 执行契约

## 执行契约

全局ID：oss-promotion.reply-drafts。执行同目录sop.md三项任务中的对应分支，并遵循其恢复、失败通知、送审与回执契约。状态助手routine-state.cjs，隔离验证routine-state.test.cjs。

起草前使用sop.md的「逐候选原帖查重」及post-ledger.schema.json#/$defs/CandidateProofV1，调用inspectCandidate/readCandidate或只读candidate-check；不以legacy全局unknown一律阻断，也不以查询零结果独立放行。只写稿不发布，不代管X社区，原ID/排期/聊天目标保持。正式源已更新不等于宿主允许修改调度，切引用未执行时必须报告未生效。

私有来源清单、基线、账户和线程排期由宿主适配提供。候选本文件、sop.md和脚本依赖必须一并分发，不能只复制本文件。以安装资源清单核验发布版本。
