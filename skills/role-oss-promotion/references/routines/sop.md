# 开源推广周期任务长期源

## 目录

- 范围与输入
- 三项任务
- 恢复、送审与回执
- 跨bot接口
- 逐候选原帖查重
- 分发验收

## 范围与输入

本定义随共享技能版本发布。任务key：release-drafts、reply-drafts、promotion-weekly。依赖conventions、role-oss-promotion、skill-evolution §6.5、GitHub只读连接器及Codex内置浏览器适配；脚本只依赖Node标准库。账号、仓库清单、路径映射、基线、稿件和回执均来自私有数据根，不打进共享包。

来源必须可枚举并报告覆盖：正式Release监控清单与按需项目清单分开；个人公开项目清单缺失不冒称覆盖个人账号全部仓库。在Codex中，X仅使用当前聊天内置浏览器，核验同一tab、当前账号、原帖URL与本轮真实读取；缺少这些证据保持unknown/blocked，禁止外部窗口、Playwright独立context或公开主页替代登录证据。未暴露的持久profile标识如实未知，不伪造；当前局部核实不宣称持久身份、未来唤醒重连或定时读取已验证。其他平台能力逐项记录，不能因Release读取通过便宣称traffic、X和dev.to指标可用。

## 三项任务

- release-drafts：只查正式GitHub Release，排除draft/prerelease，不看npm。首次读取完整正式Release集合建立切换基线，不起草历史版本；分页不完整保持partial，不推进全覆盖水位。后续逐条对照ID/tag/published_at核对，不以tag字典序判新旧。major/minor或用户可见功能最多280字符英文独立稿，解释问题与用法，附Release。只有patch则累积，周五合成单帖或1至2帖；纯内部重构、CI、依赖或文档跳过。DevCodex推广暂停时仅推进基线，排除独立稿及汇总。数据抓取失败不当无新版本。保存稿件及包含的Release键后再提交已处理水位，失败留待处理集合。
- reply-drafts：明确求推荐且与用户自有项目匹配才写稿，普通讨论、晒项目不写推广稿。按下方逐候选契约查双方只读记录、当前同账号原帖完整回复及账号会话证据；全局历史unknown不统一阻断，也不能替代单帖核实。草稿输出原帖ID/URL、作者、对口依据、英文代码块、中文翻译、本人项目披露、建议发布时间（洛杉矶及北京）。三项任务只写稿不发布，排期/ID/目标保持原值。
- promotion-weekly：每期交付中文报告，零增长、低样本及部分缺数据均不静默。采集并保存实际可得的GitHub来源访问、star/fork/watch、npm趋势、X帖指标及dev.to指标；标窗口和来源，缺失不填零，不能把14天重叠窗口相加当周新增。分析上周调整、提出下周指标；方案修改按角色送审，审后落地并在下周验证。无需另建patch汇总或采样调度。

## 恢复、送审与回执

所有任务同数据根单写；每slot保存plannedAt/startedAt/completedAt、attempt、lease、artifact路径与sha256；脚本routine-state.cjs提供短锁原子提交与过期任务租约恢复。短文件锁仅在提交期间持有；若进程崩溃遗留.lock，先核验PID不再运行、当前文件及临时文件，不自动抢锁。恢复保留attempt，过期attempt不可提交。

任务账、稿件账、交付账与发送账分别记录：generated不等于delivered，更不等于sent。交付先记pending再执行实际消息投递；投递后中断必须查询真实聊天消息或回执，再记delivered或verified-not-delivered。无法核验保持unknown，不重交付。脚本永不执行平台发送。

审查材料包括任务key、slot、稿件路径、内容sha256、模板版本及来源清单；保存requestedAt、reviewer聊天/请求ID、档位及结果回执。推广短帖按角色快审，新写法全审；周报首期/结构或来源变更全审、稳定模板按技能节奏快审。只允许必要送审/升级及维护交接，不扩大为任意跨聊天联系。快审15分钟、全审2小时的超时从真实送审时间起算，未送审不得声称超时；超时按技能标记未经审查及时间。稿件改动使旧哈希回执失效。送审不代替用户对精确原文回复“发”，周期运行不发布。

失败分别记fingerprint、consecutiveFailures、lastNotifiedReceipt，首次或变化时通知、持续相同失败去重；恢复后重置并记录恢复通知。no-change仅在检查覆盖充分且成功时静默，周报照常交付缺口与零增长。周报按业务周slot，排队延迟可在本周内补一次且标实际时间，不集中重放历史周；回复任务合并最近检查水位至当前窗口，不批量补旧稿。

## 跨bot接口

本bot不代管X社区的运营、调度、运行修复、账本或规则；查重仅为本职推广读取必要的对方记录。宿主禁止改例行任务时，本bot和维护者均不得以交接绕过；共享源发布与生产调度切引用分别报告。

候选协议promotion-dedup-v1：平台+帖子ID唯一键；owner取oss-promotion或x-community；stage区分candidate/draft/review-pending/delivered/delivery-pending/sent/send-unknown；记录artifactHash、receipt及coverage。历史historyStatus=unknown保持未知，不造空发送表。

双方只读指定的私有records/post-ledger.json，实际路径由本机映射提供。记录身份为platform+postId+owner，冲突判定跨owner比较platform+postId；draft与generated均视为已占用，sent与delivered分账。旧v1接口及历史unknown/null语义保持。新逐候选入口先识别合法已知冲突，不能让全局unknown或平台未见回复覆盖本地sent、send-unknown、对方candidate/draft/review-pending/delivered等占用。单方本地校验不构成跨bot原子互斥，任何未来另获授权的发送仍需当次重新核验。

## 逐候选原帖查重

以下CandidateProofV1及candidate-check是当前Codex的X适配。Grok等其他宿主保留原生入口及legacy v1调用，不要求Codex工具或provider，也不跨宿主复用Codex账号回执；本轮不声明其他宿主的新局部脚本能力已验证。已知冲突和逐候选真实证据的业务边界仍须遵守。

1. 当前实现仅核X原帖，主键platform=x、原帖postId及当前account；其他平台必须有其专用证据，不以X证据放行。先筛明确求推荐、自有项目及需求匹配，三者任一明确不满足便跳过；不把普通讨论或不完整文本加工为合格求推荐。
2. 读取双方当前只读账本快照，保留sourceRef、owner、读取结果、候选归属和检查时间。缺文件、解析失败、版本不明、归属或对方草稿不明均unknown；当前v1仅支持platform=x及规范非零十进制原帖键，twitter等别名、未知平台或不明键不能当作确定无关，保留unknown并继续扫描后续合法冲突。全局historyStatus=unknown、coverage=null/false本身不阻断单帖核查，也绝不被改为verified/complete。
3. 候选证据还须包括Codex内置浏览器同一tab/当前账号会话与原帖URL、完整原帖回复读取、账号会话查询。原帖所有回复须实际展开；截断、隐藏、未展开或失败保持unknown。会话查询须为 `from:<account> conversation_id:<postId>`，零结果只作辅助，不能单独证明无回复。发现自己已回或双方已知占用优先conflict，不生成新稿。
4. 证据格式见post-ledger.schema.json#/$defs/CandidateProofV1。每个片段绑定platform/postId/account、sourceRef及observedAt（epoch毫秒）；当前检查以15分钟为证据时效，过期、未来时间或明显失配须重新读取。identity还需provider=codex-embedded、verified、tabId和原帖url；thread及conversation的tabId须与identity一致。不要伪造平台身份、profile或来源回执。
5. ledgerChecks必须各有一份oss-promotion和x-community检查及独立sourceRef，readStatus=ok、ownershipKnown=true、result为本帖absent或本方candidate；ledgerDigest是对应原始账本JSON.parse后JSON.stringify所得字符串的SHA256，绑定实际读入快照，不能指向旧快照或把别人的草稿改成本方candidate。两个参数指向同一文件（含符号/硬链接）不算双方记录。eligibility保留明确求推荐与自有项目匹配的实际项目ID、projectRef及原帖sourceRef。示例和隔离fixture不是真实来源证据。
6. 使用 `inspectCandidate(proof, ownLedger, peerLedger, now)` 或只读readCandidate；CLI为 `node <published-role>/references/routines/routine-state.cjs candidate-check <absolute-proof-json> <absolute-own-ledger-json> <absolute-peer-ledger-json>`。单文件最多16MiB，失败或过大返回unknown。proof按上述schema片段构建，原始账本仍用旧v1；执行者必须先实际读取sourceRef，脚本仅核结构/一致性，不验证外部证据真实性、不访问平台、不写账本。CLI退出0仅表示决策计算完成，必须读取status/canDraft；unknown或conflict不是业务成功。
7. 新入口仅在完整局部证据下返回clear；本方已知candidate为seen，只复用同一候选不再建第二份。unknown只留线索，ineligible跳过，conflict不得写稿。返回canDraft不等于已写稿，canPublish始终false。不得用旧dedup的全局clear独立放行，也不得用其全局unknown统一阻断新入口。局部核查没有改写global coverage，没有证明不存在已删除或未索引的历史回复，更不提供原子跨bot抢占。

## 分发验收

旧dedup/readPeer接口仍返回unknown/seen/clear/conflict并保持全局完整性门槛，保留旧协议及其他宿主入口兼容；Codex的新起草决策使用逐候选入口和CandidateProofV1，不修改X社区脚本。published不是v1可写stage。coverage仍位于账本顶层，artifactHash/receipt位于entry；局部证明不重定义这些字段。分发验证须覆盖全局未知但单帖完整、查询零结果但原帖不完整、已回/占用冲突、截断/隐藏/失败、错账号/原帖/时间/快照、同候选复用及旧接口兼容。

维护者将SOP、脚本和测试放在角色skills子树附属资源，由SKILL入口引用；本地只保留适配及私有状态。每个文件SHA256、依赖和任务key写交接manifest；发布包读回相同哈希再切调度入口，保留原ID。候选期不声称新源已发布或已加载。切换时不删除现有基线/历史来源。
