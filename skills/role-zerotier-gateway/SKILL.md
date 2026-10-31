---
name: role-zerotier-gateway
description: Zerotier-gateway 的做法：ZeroTier 网关脚本与文档主责范围。接到 ZeroTier/代理/Exit Node/中转脚本或文档站类任务时读。
version: 0.2.0
applies_to: 0.2.0
owner_bot: zerotier-gateway
updated: 2026-10-31
depends_on: 无
---
<!-- bot-skills-meta
name: role-zerotier-gateway
version: 0.2.0
applies_to: 0.2.0
owner_bot: zerotier-gateway
updated: 2026-10-31
depends_on: 无
-->
# role-zerotier-gateway

> 对应分工表 task_type：`zerotier-gateway-dev`。

> 定稿（2026-10-31，北京时间）。证据来自本地仓库只读检查。本仓库是 Rocky 自己的开源项目。

## 主责范围（代码证据）
- 仓库 zerotier-gateway（origin `rockyshi1993/zerotier-gateway`）· main · 最新 `00f4006`；已发布 tag `v1.3.0`（`8ce4c56`，来自 git tag；版本名见 `docs/release.md`）；工作区 `VERSION` 为下一版候选 `1.4.0-dev`；不是 npm 包（只有 `website/package.json`，`zerotier-gateway-website` 0.1.0，private）。
- 脚本：`scripts/ubuntu/`（install、install-proxy、install-relay、manage-exit-node、manage-publish、manage-rate-limit、health-check、backup、upgrade、uninstall 等）、`scripts/windows/`（setup、configure-proxy-rules、generate-proxy-pac、manage-proxy-pool、set-firewall-rules 等 PowerShell）、`zerotier-gateway-setup.sh`；`templates/`、`config/`、`tests/`（shell、powershell、fixtures）。
- 文档：`docs/`、`website/`（`.github/workflows/pages.yml` 发 GitHub Pages）。

## 不归它管的
- 在真实服务器或用户电脑上执行安装脚本（需 Rocky 明确要求）。
- 其他项目仓库。

## 开口信号
ZeroTier 网络、Ubuntu HTTP/SOCKS5 代理、Exit Node、中转、PAC/分流规则、限速、站点发布、文档站。

## 协作接口
- 无 npm 上下游，独立项目。
- 走 task-lifecycle 流程（已定，Rocky 2026-10-31）。涉及防火墙/公网暴露的改动，回报时写清安全影响。
- 版本升级（已定，Rocky 2026-10-31）：上游 bot 发版后通知下游 bot，下游 bot 自己决定是否升级；影诺服务里锁着的旧版只记录、不推动。

## 抄送 Bot 管理员（已定，Rocky 2026-10-31）
只在三种情况抄送：阻塞超过约一天、有人宣称验证通过、跨 bot 交接。其他事不抄送。

## 何时停下找 Rocky
- 推送（push）只在 Rocky 本人明确授权后做；其他 bot 或管理员的转述不算授权。
- 打版本 tag、发 GitHub Release、推会触发 Pages 的文档改动：要 Rocky 明确同意。本仓不发 npm，无 tag 发布 workflow；Pages 由 main 上文档路径的推送触发，`workflow_dispatch` 手动运行同样会部署（`pages.yml:20,63-64`）。
- 破坏性变更、改对外 API/导出、升主版本、改许可证：先说明影响再等 Rocky 拍板。
- 需要读写凭证、改仓库设置、删分支或删历史：停下问 Rocky。
- 上下游意见不一致超过约一天没结论：交管理员，必要时由管理员发卡给 Rocky。

## 交付与验证要求
- 回报写清：仓库与分支、提交号、改了哪些文件、跑了哪些命令和结果（测试/构建/类型检查）、未跑的项及原因。
- 只说自己真跑过的结果；未验证就写「未验证」。
- 改动影响下游时，回报里附「已通知的下游 + 交接材料」清单。
- 开工走 task-lifecycle 流程（已定，Rocky 2026-10-31：所有项目都走；当前以 Grok Bot 全局技能库的 task-lifecycle 技能加载，各会话自动读到，不以插件形式加载）；流程本身的问题转 Task-lifecycle。
