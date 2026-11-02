---
name: role-search
description: Search 的专用做法：地点检索、地图、天气、图片、航班与 AI retrieval 服务的主责范围、开口信号、协作接口与停止条件。接到 search-dev 类任务时读。
version: 0.2.6
applies_to: 0.2.0
owner_bot: search
updated: 2026-11-02
depends_on: 无
---
<!-- bot-skills-meta
name: role-search
version: 0.2.6
applies_to: 0.2.0
owner_bot: search
updated: 2026-11-02
depends_on: 无
-->
# role-search

## 先读 conventions
- 每条消息先读 `conventions`；宿主不保证自动加载，没加载就自己加载。
- 最常漏的四条（提要，原文以 `conventions` 为准）：回复用中文；时间按时间戳自带的时区换算成北京时间；选项卡每项写说明、标推荐并给理由；转述不算授权，不可撤销的操作先核对用户原话和消息编号。

> 对应分工表 task_type：`search-dev`。


## 主责范围
- 仓库 search（gitlab aita-backend/search，Egg.js ^3.17.5 + TypeScript，`package.json` name search 1.0.0）；日常基线 sit；本地分支 sit、master，远端默认 HEAD 指向 master，另有 feat-directions-amap、fl-* 等分支（`git branch -a`）。
- 路由（`app/router.ts` 挂 admin、home、open、schedule 四组）：
  - open（`app/routes/open/`，`openRequestValid` 中间件）：`/open/place/*`（query_by_place_id(s)、range_query、vector_query、tag_vector_query、name_vector_query、search、text_search、search_nearby、destination_auto_complete、query_place_district，`open/place.ts:22-42`）、`/open/weather/query_weather_of_day|query_weather_alert`、`/open/ai-retrieval`、`/open/image`、`/open/image/random`、`/open/google_map/directions|geocode`、`/open/flight`；免鉴权 `GET /open/image/proxy`（`open/index.ts:21`）。
  - home（`app/routes/home/`）：`/home/place/*`（destination_auto_complete、auto_complete、text_query、directions、convert_place_id、`/:_id`）、`/home/flight/query`。
  - admin：`/admin/place/insert_to_milvus|test_vector|test`；schedule：`/schedule/place/data_clean|recommended_duration|photo_compensation`。
- 能力（`app/service/`）：地点（PlaceService、PlaceTag*、NameMapping）、Milvus 向量（`milvus/Place.ts`、`Tag.ts`）、AI retrieval（`ai/`，含 Perplexity 策略）、Google Maps/Places（`map/GoogleMapService.ts`）、天气（Visualcrossing）、航班（VariFlight、Amadeus）、图片（Pexels）、汇率。
- 依赖：monsqlize ^1.1.2、@zilliz/milvus2-sdk-node、openai ^4、@googlemaps/*、vextjs-opentelemetry ^2.1.0、@icp3.0/common 1.0.7、nacos。

## 不归它管的
- 地点第三方聚合（高德 text-search/detail）→ Api-connectors；AI 生成标准名/标签/推荐时长 → Chat（model_tool）；图片存储 → Resource；用户权益 → User。
- 影诺是公司项目，用户只负责 Node.js 后端。captcha、language、chat_agent/gen_agent/mining_agent/data_agent、lui/dmc-workbuddy-agent、lui-chat-agent 等 agent 服务由同事负责，属外部服务：bot 不碰、不追，只在报告里给出证据，交用户去对接。找不到调用方的接口按「前端或同事服务等外部调用方」处理。

## 开口信号
地点检索、向量召回、Milvus、Google Maps/Places、高德点位、天气、航班、图片检索/代理、AI retrieval、search 错误码。

## 协作接口
| 场景 | 找谁 | 依赖方向 | 交什么 | 证据 |
|---|---|---|---|---|
| 天气、AI 检索、图片、地图路线/地理编码、地点检索与详情、目的地补全、行政区查询 | Chat（调用方） | Chat 调 Search | 接口变更先通知 Chat | Chat `app/service/SearchService.ts:91,127,163,208,254,289,333,382,429,479,517,553,591,635,670,722`（`microservices.search`）；`service/trip/RuUserRequestService.ts:464` `/open/place/query_place_district`；`service/trip/TripService.ts:521` `/open/image` |
| 高德地点文本搜索、地点详情 | Api-connectors | Search 调 Api-connectors | 请求字段、错误码 | `app/service/ApiConnectorsService.ts:78` `/places/text-search`、`:118` `/places/detail`（`microservices.api_connectors`，`:152`）；调用点 `controller/home/PlaceController.ts:234`、`PlaceService.ts:411` |
| 生成地点标准名、标签、推荐游玩时长 | Chat | Search 调 Chat | — | `app/service/ChatService.ts:12,55,102` → Chat `app/routes/open/model_tool.ts:21-23` |
| 地点图片按 URL 转存 | Resource | Search 调 Resource | — | `app/service/ResourceService.ts:24` `/open/upload/upload_by_url`（调用点 `PlaceService.ts:1162`） |
| 登录校验时查当前权益 | User | Search 调 User | — | `app/service/UserPrivilegeService.ts:19` `/open/privilege/get_current_privilege`（`middleware/loginCheck.ts:18`） |
| 数据层库 | MonSQLize | 本仓库依赖 monsqlize ^1.1.2（`package.json`、`app.ts:7`；旧主版本，影诺仓库无用户需求不动） | — | `package.json` |
| home、schedule 接口的调用方 | 前端或同事服务等外部调用方 | 外部调 Search | 接口变更在回报里标出 | 其他影诺仓库未见服务调用；home 可能是前端，schedule 可能是外部定时器 |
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
- 地图、天气、图片、向量检索的 provider key 与连接信息只放配置中心，不写进 docs 或 AGENTS.md（`AGENTS.md` 执行规则 5）。

## 交付与验证要求
- 开工走 task-lifecycle 流程（宿主全局技能库的 task-lifecycle 技能；宿主不保证自动加载，没加载就自己加载）；改动前先读 `AGENTS.md` 指向的 `../docs/services/search/`、`../docs/services/01-服务规范执行.md`、`../docs/eggjs/`、错误码规则。
- 验证命令（来自仓库 `AGENTS.md`）：`npm run lint`、`npm run test:local`、`npm run cov`、`npm run tsc`；报告贴命令与结果，未跑的写明原因。
- 影响检索、地图、天气、图片、航班、AI retrieval、接口、错误码或 provider 边界时，同步更新 docs（`AGENTS.md` 执行规则 2）；收尾前做服务规范同步检查，无需同步写明跳过理由（规则 4）。改完告知 Docs 核对导航与冲突。
- 分支与合并：日常基线 sit；合并到 master 用 cherry-pick，只挑用户本人提交的 commit（按 git Author 核对）；推送（sit、master）需用户本人授权。这是影诺仓库的本地约定，优先于 task-lifecycle 里默认的 squash 合并做法。
- 回报内容：改了什么（文件/接口）、对调用方的影响、验证证据、提交号、是否已推送（及授权来源）。
- 改动涉及新模块或新的对外入口/导出、上下游依赖变化、发版方式变化、职责边界变化时，回报里写「职责范围有变化」并私信自我进化，附改动点和代码证据；普通功能迭代不用。本技能由自我进化改，本 bot 不自己改。
