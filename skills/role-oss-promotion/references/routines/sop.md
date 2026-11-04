# 开源推广周期任务长期源候选

## 目录

- 范围与输入
- 三项任务
- 恢复、送审与回执
- 跨bot接口
- 分发验收

## 范围与输入

本定义随共享技能版本发布。任务key：release-drafts、reply-drafts、promotion-weekly。依赖conventions、role-oss-promotion、skill-evolution §6.5、GitHub只读连接器及Codex内置浏览器适配；脚本只依赖Node标准库。账号、仓库清单、路径映射、基线、稿件和回执均来自私有数据根，不打进共享包。

来源必须可枚举并报告覆盖：正式Release监控清单与按需项目清单分开；个人公开项目清单缺失不冒称覆盖个人账号全部仓库。X仅使用Codex内置浏览器，验证同一tab/profile、登录身份、帖子读取与唤醒重连；缺任一项保存blocked，禁止外部窗口、Playwright独立context或公开主页替代登录证据。其他平台能力逐项记录，不能因Release读取通过便宣称traffic、X和dev.to指标可用。

## 三项任务

- release-drafts：只查正式GitHub Release，排除draft/prerelease，不看npm。首次读取完整正式Release集合建立切换基线，不起草历史版本；分页不完整保持partial，不推进全覆盖水位。后续逐条对照ID/tag/published_at核对，不以tag字典序判新旧。major/minor或用户可见功能最多280字符英文独立稿，解释问题与用法，附Release。只有patch则累积，周五合成单帖或1至2帖；纯内部重构、CI、依赖或文档跳过。DevCodex推广暂停时仅推进基线，排除独立稿及汇总。数据抓取失败不当无新版本。保存稿件及包含的Release键后再提交已处理水位，失败留待处理集合。
- reply-drafts：明确求推荐且与用户自有项目匹配才写稿，普通讨论、晒项目归X社区。先查双方指定只读记录并核对平台已有回复；未知历史不当空表，不能验证就只留线索。草稿输出原帖ID/URL、作者、对口依据、英文代码块、中文翻译、本人项目披露、建议发布时间（洛杉矶及北京）。
- promotion-weekly：每期交付中文报告，零增长、低样本及部分缺数据均不静默。采集并保存实际可得的GitHub来源访问、star/fork/watch、npm趋势、X帖指标及dev.to指标；标窗口和来源，缺失不填零，不能把14天重叠窗口相加当周新增。分析上周调整、提出下周指标；方案修改按角色送审，审后落地并在下周验证。无需另建patch汇总或采样调度。

## 恢复、送审与回执

所有任务同数据根单写；每slot保存plannedAt/startedAt/completedAt、attempt、lease、artifact路径与sha256；脚本routine-state.cjs提供短锁原子提交与过期任务租约恢复。短文件锁仅在提交期间持有；若进程崩溃遗留.lock，先核验PID不再运行、当前文件及临时文件，不自动抢锁。恢复保留attempt，过期attempt不可提交。

任务账、稿件账、交付账与发送账分别记录：generated不等于delivered，更不等于sent。交付先记pending再执行实际消息投递；投递后中断必须查询真实聊天消息或回执，再记delivered或verified-not-delivered。无法核验保持unknown，不重交付。脚本永不执行平台发送。

审查材料包括任务key、slot、稿件路径、内容sha256、模板版本及来源清单；保存requestedAt、reviewer聊天/请求ID、档位及结果回执。推广短帖按角色快审，新写法全审；周报首期/结构或来源变更全审、稳定模板按技能节奏快审。只允许必要送审/升级及维护交接，不扩大为任意跨聊天联系。快审15分钟、全审2小时的超时从真实送审时间起算，未送审不得声称超时；超时按技能标记未经审查及时间。稿件改动使旧哈希回执失效。送审不代替用户对精确原文回复“发”，周期运行不发布。

失败分别记fingerprint、consecutiveFailures、lastNotifiedReceipt，首次或变化时通知、持续相同失败去重；恢复后重置并记录恢复通知。no-change仅在检查覆盖充分且成功时静默，周报照常交付缺口与零增长。周报按业务周slot，排队延迟可在本周内补一次且标实际时间，不集中重放历史周；回复任务合并最近检查水位至当前窗口，不批量补旧稿。

## 跨bot接口

候选协议promotion-dedup-v1：平台+帖子ID唯一键；owner取oss-promotion或x-community；stage区分candidate/draft/review-pending/delivered/delivery-pending/sent/send-unknown；记录artifactHash、receipt及coverage。历史historyStatus=unknown保持未知，不造空发送表。

双方只读对方的私有records/post-ledger.json，实际路径在各自适配中指定。记录身份为platform+postId+owner，冲突判定跨owner比较platform+postId；draft兼容映射generated，sent表示published，与delivered独立。历史发送覆盖保留null，含义是未知而非从未发送。记录缺失/版本不符/覆盖不明返回unknown；出现对方owner条目返回conflict，不继续起草或发送。共同接口须由管理员协调双方确认，未对齐时只允许候选线索；单方本地校验不构成跨bot互斥验收。任何未来发送前必须再次查重及核验用户逐稿授权，结果不明先回读平台。

## 分发验收

查重消费者返回unknown/seen/clear/conflict；缺文件、解析失败、版本不符、historyStatus非verified或coverage.complete非true都不允许继续处理，只留线索。覆盖声明须有真实采集依据，不能由历史null推成完整。same-owner candidate为seen可复用；同帖其他owner或非candidate状态均conflict。generated与draft兼容；published是sent的业务解释，不是v1账本可写stage。coverage位于账本顶层，artifactHash/receipt位于entry，允许尚无回执时为null。clear仅说明核验覆盖内未见记录，绝不提供跨bot原子抢占或发布权限。

维护者将SOP、脚本和测试放在角色skills子树附属资源，由SKILL入口引用；本地只保留适配及私有状态。每个文件SHA256、依赖和任务key写交接manifest；发布包读回相同哈希再切调度入口，保留原ID。候选期不声称新源已发布或已加载。切换时不删除现有基线/历史来源。
