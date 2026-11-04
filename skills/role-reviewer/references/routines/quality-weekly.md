# 审查质量周回看

## 目录

- 目标与时间
- 输入与指标
- 周期领取与恢复
- 独立复看与交付
- 本机状态和部署
- 验收

## 目标与时间

逻辑key：reviewer.quality-weekly。由固定reviewer聊天每周五17:30（Asia/Shanghai）启动，回看周期为上周五17:30至本周五17:30，左闭右开。17:30为开始处理时间，不承诺同刻完成独立审查和交付。生成中文短周报，只交当前聊天用户；正常零样本周也交付，不额外创建全体规则周审。

每轮先读当前conventions、role-reviewer与skill-evolution 6.5，以及本说明及宿主私有绑定。首次生效日由本机config给出；此前历史不自动补发。启动晚于计划仍按原截止统计并注明延迟，不把延迟采集时间当计划时间。每次最多处理本期及最早一个待恢复期；更长缺口分批列出，不集中刷历史周报。

## 输入与指标

多单排队与执行隔离遵循[角色队列契约](../../SKILL.md#审查队列与独立执行)。本周实际有队列证据时附等待时长、在办/待作者数量、执行失败恢复及版本错用情况；没有完整记录时标覆盖不足，不凭目录数推断吞吐或自动恢复成功，不为本周回看另建调度。

输入仅限reviewer自己的reviews、反馈证据、复核报告和结构化opinions记录。先有界列目录/文件大小，按周期挑选实际读证材料；不可凭文件数推算意见数。旧审查尚未分类时标覆盖不足；空opinions表不等于历史无审查，也不等于零采纳。

每条意见记录id、原审查reviewRef、raisedAt和带时间的events，id不能重复。event.kind为adoption/opinion/effect，value分别为accepted/declined/pending/unknown、active/withdrawn/overturned、observed/not-observed/unknown。采纳、不采纳、撤回、推翻和效果结论须带真实evidence引用；pending或unknown可无反馈证据。事件时刻必须带偏移且不得早于提出时刻；统计只使用截止前事件，未来反馈不能倒灌旧周。

采纳率=仍有效且已有采纳证据数 ÷ 仍有效且已明确采纳或不采纳数。撤回/被推翻不进入该分母；待定、未知、撤回、被推翻、可观察效果分别列数。分母为0时写“未知/不可计算”，不能写0%或100%。有证据的全部不采纳、分母非0时可为0%。另列总意见数、有效反馈分母、未分类覆盖和样本限制，不以“已改稿”推断采纳或效果。

同一意见后续效果需跟踪，但旧周期意见的新反馈作为跟踪项单列，不混进本期新提出意见的采纳率；截止后的新反馈留以后报告。先冻结本期输入及来源哈希，再生成报告。

## 周期领取与恢复

先通过私有绑定定位runtime.py和Python，调用`--root <当前reviewer根> status`；status只读，列本期、最多20条现有run和生效后最初12周期缺口，超过界限先分批，不无界读历史。周键为固定逻辑key加本期周五17:30截止。未到首期不领取，不用测试时间冒领。

使用claim获取owner、attempt和15分钟lease。同周期SQLite事务保证单一领取；仍在执行的其他owner返回busy，过期可恢复并换owner，旧owner不能继续写。自己的长任务可带原owner再次claim续租；独立审查等待后先重新检查或续租，不用过期owner写入。首次缺期只允许生效后且近12周明确指定的期，不回放此前旧宿主历史。

状态为claimed→generated→delivery-pending→delivered，另有blocked。生成文件落在本根outputs/quality-weekly后，使用generated记录真实路径和SHA256；断在生成后复用该产物，材料变化重新生成并重新绑定独立审查。blocked保留原因和旧证据，后续核对后恢复，不能把锁存在或文件存在当完成。

delivery-pending意味着交付可能发生：必须先read_thread核对本聊天实际输出中的周期、产物链接和完整哈希，找到真实消息后补delivered；找不到或读取覆盖不足保持不确定并停止重交付，不能自动重发。可在当前正在进行的一次调用中继续其既定交付；重启后的pending不可如此推定。prepared/generated从未进入交付尝试时可继续该次交付。

## 独立复看与交付

自己的规则建议和本任务定义由管理员独立复看，管理员不可用时交DevCodex；不得给自己独立通过。周报若涉及通用定期报告审查，按当前skill-evolution 6.5经上述独立方处理，不能发给自己。peerThreadId及消息地址来自私有绑定，不写进共享定义。

待交付报告的独立证据为review-receipt（真实requestRef、responseRef、peerThreadId、grade、verdict=pass、artifactSha256）或共享规则允许的review-timeout（真实requestRef、sentAt、grade、continuationReason、peerThreadId、artifactSha256）。grade=quick/full；对应时限引用当前skill-evolution 6.5。只有实际送审才开始计时；渠道失败不算超时，材料或规则变化应重新判断。结构校验不验证消息真实性，执行bot必须实际读取回执；不得凭空填ID。超时继续的周报按共享要求标“未经审查（送审时间hh:mm）”，不能称通过。

正式输出前先将有效独立证据存本地并标delivery-pending。输出末尾附逻辑key、本期截止和完整产物SHA256作为恢复定位标记；不公开owner令牌或私有数据库。下一次调用查到实际聊天消息，才用chat-message证据（threadId、messageId、artifactSha256）标delivered。数据库中保留审查与交付历史，不以最后一条状态覆盖过去证据。

日报式无变化监测可静默，但此任务正常无样本也输出短周报。同一持续故障只去重通知，每次仍记本地blocked；首次故障、恢复或需用户操作时说明。规则建议待独立复看，不自动改其他bot产物或共享规则。只允许必要送审、维护交接及返回来源；不向外部平台发消息。

## 本机状态和部署

私有运行态相对本机数据根为data/quality-weekly/config.json、opinions.json和runs.sqlite3；稿件为outputs/quality-weekly，回执可另放records/quality-weekly。SQLite连接必须关闭，写入用事务；备份时用SQLite backup API生成一致快照，配置、意见事件、回执及产物一同列清单，保留未知历史。独立跨机备份目标由管理员协调，不能把同盘快照叫异地备份。

runtime.py使用Python标准库，无第三方依赖，不是DevCodex CLI/MCP或共享流程控制面入口。路径、解释器、线程、automationId和firstDueAt都来自私有绑定；传入根必须是本bot当前绑定根。SOP/脚本/测试交共享维护者吸纳后，验证资源路径、依赖及SHA256再切调度引用；本地候选先保留，不把未发布路径写成已生效。

建议共享落点为skills/role-reviewer/references/routines/quality-weekly.md，辅助资源可放同角色references/routines/quality-weekly/。当前候选不是已发布正式规则；管理员复看状态与本机隔离测试分别记录。

## 验收

隔离验证覆盖未知分母、撤回/推翻排除、截止后的反馈、无证据结论拒绝、首期时间边界、并发领取、过期恢复与旧owner拒绝、生成后恢复、材料哈希变化、自己审自己拒绝、未满超时、交付未知不重发、真实交付证据结构和synthetic拒绝。测试只用临时根，不消费真实周键或发消息。

首次真实唤醒、独立审查及用户可见交付仍要单独取证；创建ACTIVE任务不代表这些已经通过。主管只复看本候选，不因此开始最终全体任务复审。
