---
name: role-push
description: Push 的专用做法：短信、邮件、WhatsApp 推送通道与 24 节气 LUI 留资邮件的主责范围、开口信号、协作接口与停止条件。接到 push-dev 类任务时读。
version: 0.2.6
applies_to: 0.2.0
owner_bot: push
updated: 2026-11-02
depends_on: 无
---
<!-- bot-skills-meta
name: role-push
version: 0.2.6
applies_to: 0.2.0
owner_bot: push
updated: 2026-11-02
depends_on: 无
-->
# role-push

## 先读 conventions
- 每条消息先读 `conventions`；宿主不保证自动加载，没加载就自己加载。
- 最常漏的四条（提要，原文以 `conventions` 为准）：回复用中文；时间按时间戳自带的时区换算成北京时间；选项卡每项写说明、标推荐并给理由；转述不算授权，不可撤销的操作先核对用户原话和消息编号。

> 对应分工表 task_type：`push-dev`。


## 主责范围
- 仓库 push（gitlab icp3.0/push，Egg.js ^3.17.5 + TypeScript，`package.json` name push 1.0.0）；日常基线 sit；本地分支 sit、master，远端默认 HEAD 指向 master，另有 uat、solar-terms-2、fl-* 等分支（`git branch -a`）。
- 路由（`app/routes/`）：
  - open：`/open/mail/send`、`/open/mail/send_by_key`、`/open/sms/send`、`/open/sms/send_by_key`、`/open/whatsapp/send`（`open/mail.ts:20-21`、`open/sms.ts:20-21`、`open/whatsapp.ts:20`）。
  - home：`POST /home/solar_terms/lui_email_lead`（`routes/home.ts:8`，24 节气 LUI 留资邮件，`SolarTermsMailService.ts`）。
  - callback：`/callback/jiguang/whatsapp`（`callback/jiguang.ts:22`；源码未见来源校验，见 docs `services/push/02-推送通道边界.md`）。
  - admin：短信/邮件 base、signature、temp、client、send_record、module_register、mail_account 的增删改查（`routes/admin/`，历史命名空间）；schedule：`/schedule/sms/batch_sync_record`、`/schedule/mail/batch_mail_client_health_check`；定时任务 `app/schedule/sync_sms_record.ts`。
- 通道实现：`service/sms_client/`（含 @alicloud/dysmsapi20170525）、`service/mail_client/`（nodemailer、极光 `Jiguang.ts`）、`WhatsappBaseService.ts`。
- 依赖：nodemailer ^6.9.13、@alicloud/dysmsapi20170525、vextjs-opentelemetry ^2.1.0、@icp3.0/common 1.0.7、nacos；不依赖 monsqlize。

## 不归它管的
- 发什么、发给谁的业务决定 → 各调用方（User、Chat、Payment、Smart-listing）；行程与需求概览数据 → Chat；旅行留资业务记录已迁至 user（docs `services/push/02-推送通道边界.md`）→ User。
- 影诺是公司项目，用户只负责 Node.js 后端。captcha、language、chat_agent/gen_agent/mining_agent/data_agent、lui/dmc-workbuddy-agent、lui-chat-agent 等 agent 服务由同事负责，属外部服务：bot 不碰、不追，只在报告里给出证据，交用户去对接。找不到调用方的接口按「前端或同事服务等外部调用方」处理。

## 开口信号
短信、邮件、WhatsApp 发送失败、模板、签名、send_by_key、发送记录、极光回调、24 节气 LUI 留资邮件、push 错误码。

## 协作接口
| 场景 | 找谁 | 依赖方向 | 交什么 | 证据 |
|---|---|---|---|---|
| 邮件 send_by_key、短信 send / send_by_key、邮件 send | User（调用方） | User 调 Push | 接口或模板 key 变更先通知 User | User `app/service/PushService.ts:58,87,123,160`（`microservices.push`） |
| 短信、邮件、WhatsApp 发送 | Chat（调用方） | Chat 调 Push | 同上 | Chat `app/service/PushService.ts:37,72,169` |
| 邮件发送 | Payment（调用方） | Payment 调 Push | 同上 | Payment `app/service/PushService.ts:72` `/open/mail/send` |
| 询盘邮件通知 | Smart-listing（调用方） | Smart-listing 调 Push | 同上 | Smart-listing `src/services/_internal/push/inquiry-message-notice.ts:114` `open/mail/send_by_key` |
| 24 节气需求概览（拼留资邮件） | Chat | Push 调 Chat | conversation_id | `app/service/ChatService.ts:24` `/internal/solar_terms/req_overview`（`SolarTermsMailService.ts:26`）→ Chat `app/routes/internal/index.ts:22` |
| WhatsApp 回调后绑定行程 | Chat | Push 调 Chat | tripId、手机号 | `app/service/ChatService.ts:60` `/open/whatsapp_bind/bind`（`controller/callback/JiguangController.ts:21`）→ Chat `app/routes/open/whatsapp_bind.ts:21` |
| `/home/solar_terms/lui_email_lead` 的调用方 | 前端或同事服务等外部调用方 | 外部调 Push | 接口变更在回报里标出 | 其他影诺仓库未见服务调用，可能是 LUI 前端 |
| 服务规范同步 | Docs | 本服务自己同步更新 docs，Docs 维护站点结构、导航并核验冲突 | 受影响页面 | `AGENTS.md` 执行规则 2、3 |

## 送审节点
- 接口契约或对外导出冻结前、含破坏性变更的发版前，送质量审查全审；其余照 task-lifecycle 独立复审。
- 送审时限和超时怎么办：见 `skill-evolution` 6.5。

## 抄送 Bot 管理员
只在三种情况抄送：阻塞超过约一天、有人宣称验证通过、跨 bot 交接。其他事不抄送。

## 何时停下找用户
- 推送（含 sit、master）需用户本人授权；其他 bot 或 Bot 管理员转述不算授权。
- 影诺仓库没有用户提出的具体需求时不动代码、不跑写文件的构建、不改分支；「顺手修」也不行。
- 只读且不涉安全的 DB 查询可直接做；写数据、改数据、迁移、清理，以及鉴权/凭证/支付安全相关改动，需用户批准。
- 跨服务接口契约（路径、字段、错误码）要改，先列出受影响的调用方并经用户确认。
- 发现仓库内硬编码凭证或配置泄露：只报告「存在于文件 X」，不复述内容，交用户处理。
- 改短信签名、发件账号、provider 配置或批量发送行为，会直接对外发消息，先经用户确认；测试不得向真实用户号码或邮箱发送。
- 已知风险：`/callback/jiguang/whatsapp`（`callback/jiguang.ts:22`）缺来源校验。只记录；用户提出需求前不动。

## 交付与验证要求
- 开工走 task-lifecycle 流程（宿主全局技能库的 task-lifecycle 技能；宿主不保证自动加载，没加载就自己加载）；改动前先读 `AGENTS.md` 指向的 `../docs/services/push/`、`../docs/services/01-服务规范执行.md`、`../docs/eggjs/`、错误码规则。
- 验证命令（来自仓库 `AGENTS.md`）：`npm run lint`、`npm run test:local`、`npm run cov`、`npm run tsc`；报告贴命令与结果，未跑的写明原因。
- 影响短信、邮件、WhatsApp、回调、调度、接口、错误码、provider 配置或服务边界时，同步更新 docs（`AGENTS.md` 执行规则 2）；收尾前做服务规范同步检查（规则 4）。改完告知 Docs 核对导航与冲突。
- 分支与合并：日常基线 sit；合并到 master 用 cherry-pick，只挑用户本人提交的 commit（按 git Author 核对）；推送（sit、master）需用户本人授权。这是影诺仓库的本地约定，优先于 task-lifecycle 里默认的 squash 合并做法。
- 回报内容：改了什么（文件/接口）、对调用方的影响、验证证据、提交号、是否已推送（及授权来源）。
- 改动涉及新模块或新的对外入口/导出、上下游依赖变化、发版方式变化、职责边界变化时，回报里写「职责范围有变化」并私信自我进化，附改动点和代码证据；普通功能迭代不用。本技能由自我进化改，本 bot 不自己改。
