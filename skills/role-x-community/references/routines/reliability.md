# 只读及草稿任务的可靠执行

目录：内嵌浏览器 · 入口与分派 · 租约及恢复 · 生成与交付 · 平台状态 · 调度换季 · 审查和迁源

## 内嵌浏览器

遵守role-x-community的「Codex 内置 X 标签页」边界，只用当前聊天内置X标签页专用接口；禁止桌面接管/getApp/全局鼠标键盘、切换其他窗口或聊天、外部窗口、独立context、CLI或系统浏览器降级。接口不可用立即记录blocked，不自动降级；在Codex窗口点击本身不是专用接口证据。打开请求queued不证明显示、账号或读取能力。运行态就绪仍需本轮真实tabId/profileId、预期账号、x.com URL及读取范围；profileId未暴露时保留未知，不用临时binding ID填充，也不因同轮公开样本或重连成功宣称定时链已就绪。用户完成登录及验证码，不读取凭证；重唤醒重新核对。

## 入口与分派

所有命令必须显式传 `--runtime-root <当前bot绝对根>`；本机为 `<runtime-root>`。共享包路径只放脚本，绝不能作为runtime-root。下面记作ROOT，示例执行 `node <installed-role>/references/resources/routines-runtime.cjs --runtime-root "<runtime-root>" plan`。

1. 初次切换：init --file data/host-config.json。幂等初始化，不覆盖已有v2状态，不回补cutoverAt之前的旧宿主时段。旧data/slots、旧回执和历史发送unknown完整保留。
2. 每次物理唤醒先plan。<physical-id>与<physical-id>都可分派五个逻辑key；<physical-id>/<physical-id>/<physical-id>保留ID但独立触发PAUSED，逻辑任务依然启用，由<physical-id>已有时点承载，不是停掉日常稿、长帖或周报。
3. 先按本节后文处理排期变化与alerts，再逐项claim <key>；只有acquired=true继续。全bot同时只允许一个有效job租约，busy等待当前任务交回，不并行改游标。plan.deliveries独立处理，不重新生成已登记的稿件。
4. 到期窗口：动态4小时、日常稿8小时，周报/长帖24小时。周报/长帖最多开启一次延迟执行，同次执行的失败续跑保留attempt；到截止仍无产物记missed并通知一次。互动24小时内多个逾期slot合并到最近一次，仅按已有真实cursor到当前读取；cursor未知首次只建新基线，不能重放旧发送。
5. 离线超过8天只存一个missed-gap范围，并记录可枚举近8天过期slot；不无界扫描或批量补旧稿。是否执行下一期与旧missed独立。

## 租约及恢复

claim返回token、attempt、30分钟leaseUntil、plannedAt/deadline和artifactPath。长耗时任务在到期前renew <token>。任务租约过期可以续跑并递增attempt（最多5次），旧token不能提交；所有尝试及旧输出保留。短JSON事务锁只在提交时持有，活PID不抢锁；死PID遗留锁核对后保留死锁证据并重取。若恢复者本身崩溃导致reaper标记未完成，明确返回需核对，不自动删除未知锁。文件不完整/超16MiB/版本异常报错，不能作为空状态重建。

只读或能力阻塞：每个attempt写独立 `outputs/<key>/<slot>.attempt-<N>.blocked.md`，运行block <token> --code <稳定故障码> --artifact <相对路径>。保留旧attempt证据，30分钟冷却后受控续跑；不要覆盖前一次blocked稿当成新结果。已存在正式slot稿但未登记generated时，先读文件核对key/slot/来源并登记，不能盲重生成。

## 生成与交付

生成后写固定 `outputs/<key>/<slot>.md`，再generate <token> --artifact <路径> --file <元数据JSON>，kind为draft/report/no-change。生成账保存hash、时间、覆盖，只有实际完整读取证据可推进各自cursor；partial不推进。no-change仅在读取充分、检查成功后使用，周报不可因零增长就标no-change。

生成与交付分账：delivery-begin <key/slot>先落sending及唯一deliveryId，再在当前聊天实际交付。重唤醒发现sending必须read_thread核对真实已交付消息及deliveryId/稿件哈希，再delivery-ack <key/slot> --delivery-id <ID> --receipt thread:<当前聊天ID>/message:<真实消息ID>。不得先写ack再发送。没有真实消息证据保持sending/unknown、不自动重发；本地重新生成不解决投递不确定性。acknowledged的同一稿不再发送，产物变更会拒绝沿用旧hash。必要的正式送审/维护交接按本批授权执行，不能把发给reviewer当用户已批准发布。

## 平台状态

growth-weekly在没有新鲜实际读取证据时，generate会返回blocked且不生成完成/免交付账；有数据时只能kind=report，零增长或低样本也不允许no-change。其他任务no-change要求完整覆盖及新鲜实际读取。alert-ack校验已有告警ID、当前fingerprint和同线程非空消息ID；这只是结构校验，调用方仍须先read_thread核验真实通知及对应告警，禁止凭格式正确捏造回执。

data/runtime-v2.json是版本2统一状态唯一写者，所有更新经过短锁+临时文件fsync+rename；不直接手改该文件。状态含每slot attempts/lease/生成/交付、各key cursor、带北京时间日期的snapshots、signals指纹/回执和schedule读回。data/host-config.json保存账号及ID等私有适配，不进入共享源。

每次实际内嵌读取后用platform-observe --file <本轮证据JSON>登记provider=codex-embedded、tabId/profileId、account、url、loginVerified/readVerified、observedAt（epoch ms）、toolReceipt；真实metrics可选，带followers/following/posts且为非负整数。同一北京时间日期最多追加一次快照，保留跨周序列；不为凑指标重读、不新增第六项调度。缺字段、未登录、旧样本或其他浏览器不能登记已验证。

alerts独立于普通acquired=false分支。时区异常、missed、首次/变化阻塞和能力恢复均有指纹；通知必须有真实消息后alert-ack <id> --fingerprint <值> --receipt <真实当前聊天消息引用>，未交付不能假记已通知。持续同一已通知故障静默，恢复记录单独告知一次。故障信息不夹带私信内容和凭证。

跨bot查重：只读data/host-config.json指定peerLedger及本机records/post-ledger.json；用post-dedup.cjs按platform=x、postId、owner核对。historyStatus=unknown/null不当空发送表，接口缺失/未对齐只留线索；不写对方记录，也不宣称只读文件实现了跨进程发布互斥。generated/draft、delivered、sent分别表示生成、用户交付、实际平台发布，不能互换。

## 调度换季

跨bot读取优先调用readPeerResult，保存decision及reason到本bot本轮blocked/线索产物；坏JSON、超限、权限或其他读取失败稳定返回unknown，不转空记录。兼容readPeer返回字符串，可传diagnostics数组收集原因；未传时unknown输出PEER_LEDGER_UNVERIFIED工具警告，调用方仍须保存本轮记录。未知覆盖不能生成已完成查重结论。

目前未取得原生IANA调度直接支持的有效证据，使用两项宿主本地RRULE，China Standard Time/Asia/Shanghai前置。<physical-id>每日两次动态，<physical-id>每日12个互动时点兼派日常稿、周二长帖和北京时间周一09点周报。普通周98次物理候选承载114逻辑时段；三项合并独立ID保留PAUSED。没有全天轮询。

每次plan都基于各触发器的下一次实际洛杉矶业务时点算offset，scheduleNeedsUpdate=true时，先读当前两ID，保留目标/其余字段，经automation_update更新两项RRULE并逐项读回；最后用schedule-ack --file <实际读回JSON>登记key、hostZone和两条key/id/rrule/status/targetThreadId/configurationHash。只有读回全部一致才算换季完成；中断时下一plan仍要求修复，可幂等重做，严禁直接写TOML。无需再问同一已批准维护事项。

动态晚间与互动末班分别投影，切换发生在各自最后一个旧偏移时段后、下一个新偏移时段前；不能固定在北京时间零点换季。若切换窗口宿主离线，醒来先重算排期，按受控延迟/missed处理，不能保证休眠时准点。当前实际时区若变化先报错，不按新系统时区静默改动业务语义。

## 审查和迁源

长帖/新写法和规则修改依角色送审，记录稿件/规则hash、请求时间、审查档位和回执，修改稿使旧回执失效。尚无具体稿件时不虚构送审或超时。共享源发布核验后由本角色切正式引用；本机本轮只提供无账号/线程/游标的SOP、脚本、schema候选，保留原逻辑key，发布前仍用本机已验收入口。
