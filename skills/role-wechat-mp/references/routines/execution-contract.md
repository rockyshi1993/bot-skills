# 公众号四项任务共用执行契约

## 目录

- 输入与账号
- 数据窗口与覆盖
- 运行状态与恢复
- 稿件与审查
- 扫码与平台回执
- 交付与持久化

## 输入与账号

本文件中的account、data、records、outputs、reports和所有 ../ 相对运行路径均按显式私有runtimeRoot解析，绝不相对已安装SOP目录。脚本使用发布包references/scripts/routine-state.cjs的绝对位置，账本参数为私有runtimeRoot下的绝对路径；不得推断为共享包写入路径。

全部公众号平台动作只走 wechat-workbench 扩展，不以其他浏览器、自由脚本或直接HTTP绕过。先读当前发布技能和真实工具契约；workbench_status只说明当次组件状态。resolve_account准确匹配本机指定公众号，open_account后verify_account；记录实际accountId、原始ID、采集时间与证据来源。期望原始ID未知时先记录身份取证，不猜填；已有期望ID时必须一致，变化则停止平台动作。

读操作必须使用当前有效readLeaseId；导航、页面变化、失效后重新核验；结束/异常用finally release_account。租约不持久化复用。读租约不授权写操作；写接口尚无实际契约时记录blocked-capability并继续本地准备。扩展历史读成功不证明当次runtime可用。

## 数据窗口与覆盖

日报：前一个完整北京时间自然日[昨日00:00,今日00:00)，并附前7个完整自然日[今日-7日00:00,今日00:00)。周报：周一运行时前7个完整北京时间自然日，同样半开区间；延迟恢复仍使用原计划日期窗口，不能悄然滚动窗口。

每次记录windowStart/windowEnd/timezone、平台统计时区、截止时间、数据延迟说明、账号和来源；逐页保存page/cursor、实际文章ID、返回数、下一页及终止证据。只有读到明确终页并覆盖窗口才记coverage=complete，否则partial/unknown并列缺口。重复文章按账号原始ID+文章ID去重，统计所有实际文章，不限定7篇或假定28/35篇；平台与本地manifest不一致按平台证据标注差异。缺字段为unknown，不能填零；分母为零写不适用。平台无有界读取/分页能力时明确限制，不以首页冒充完整七日数据。

编辑与可比快照完整口径见[editorial.md](editorial.md)。原09:00日报采集D+1/D+7（北京时间发表日期加1/7天09:00），分别记录发表、计划/实际采集、统计截止/覆盖和延迟；采集年龄不证明数据覆盖。自然日发生数与发表组累计快照分开，实际序位/有效年龄/读者任务分组，未知覆盖不进同龄结论，晚到分列。分享与阅读只取同窗口双字段完备文章，显示有效/缺失数，不混分子分母、不倒推旧快照。

## 运行状态与恢复

状态工具 scripts/routine-state.cjs 仅写私有本机记录，非平台执行器。运行前用claim领取 taskKey+periodKey；periodKey为计划北京时间日期，周报为窗口终止日期。记录plannedAt、startedAt、completedAt、deliveredAt和attempt。全局短文件锁保护账本更新，同一运行只有一个有效ownerToken；其他任务可以在前一任务等待扫码时运行，各自输入/结果分账。不要长期占用聊天等待扫码或审查。

阶段：running → waiting-review/waiting-scan/blocked/uncertain/completed → delivered。waiting和blocked允许下一次显式恢复，过期running允许重新领取但不代表可重试平台动作。恢复先核对已有本地稿件、交付回执与真实平台状态；结果不明记uncertain，禁止自动重试写入。completed允许恢复交付；delivered同一期拒绝重领。交付结果不明时先核对聊天回执，不能自动重复发送。

平台写入另记accountOriginalId+issueDate+operation+artifactHash为幂等键，记录attemptId、requestAt、平台draftId/scheduleId、回读证据与结果。调用前必须先落pending记录；中断或超时转uncertain，下次先通过扩展查询平台。没有可查询/可验证幂等接口时停止该写步骤。不得用本机claim冒充平台exactly-once保证。

## 稿件与审查

指定稿索引留data/specified-manuscripts.json：每项sourcePath、内容sha256、issueDate、status（available/reserved/used）、reservedBy、usedAt及关联manifest。源文件不存在写missing；使用前核对版本。领取后先reserved，不能因已读就used；只有对应后台草稿已回读验证、版本一致时记used。只完成本地稿件保留reserved并记录本地完成，失败重用同版本，不重复创建期次。

manifest记录期次、四篇顺序、每份正文/媒体sha256、整体artifactHash、templateVersion、sourceVersion、选题卡/来源证据和声明/标签/合集状态。单独配音制作、上传和审核已取消，不作为存稿/定时前置；原生听读未核验则记录未知，不伪造音频已验。送审包使用该不可变版本；审查请求记录reviewId、requestedAt、档位、材料哈希、结果及receiptPath。改正文、媒体、数据或结构使原回执失效，重新送审。

文章按role-wechat-mp送质量审查；周复盘首期/结构或来源变化全审，稳定结构按skill-evolution §6.5执行；日报按交付自查。允许必要送审和升级跨聊天，最终用户交付仍在当前聊天。通道未验证记not-submitted，不能冒充超时；实际送审后快审15分钟/全审2小时的超时处理严格引用共享技能，记录“未经审查（送审时间 hh:mm）”，不得将实施批准当作文章auto发布免审。

## 扫码与平台回执

阶段分开：本地准备→待审→后台存稿→待扫码→定时回读→晚间核对。扫码必须是扩展返回的当次真实挑战，记录challengeId、过期时间、关联账号/稿件版本；绝不复用截图猜测有效。等待时保存检查点并结束当前执行，不阻塞09:00日报。恢复先检查挑战/登录/平台状态，过期需扩展给新挑战；每天只请求必要的一次有效确认，不重复设定时。没有二维码图像接口时说明缺口。

20:00由平台定时发布，不新增bot即时群发任务。20:30只读核对，失败/不确定不补发。

## 交付与持久化

日报与周报有真实数据时，即使零增长、数值不变或样本少也按期交付；缺部分字段交付带coverage的有限报告。完全不可读时每期仍保存blocked报告，以taskKey+账号+错误码+阶段形成故障指纹；同一持续故障仅首次通知，恢复或出现新用户动作时再通知。首个失败、连续失败次数及恢复重置写运行证据，不吞掉已成功的正常周期报告。晚间每日成功核对仍交付文章链接。

交付记录artifactHash、用户聊天ID、实际消息回执；无可取得消息ID时记delivery-unverified，不虚构delivered。计划/开始/完成/交付均独立记录，不保证排队时准点，不凭推测改排期。旧Grok实际启停未知，跨宿主切换须先核对旧源无在途写入，避免双跑。

长期源由本角色附属资源提供，运行态、账号、素材和回执留私有持久根。
