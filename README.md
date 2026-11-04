# bot-skills（TL-20261030-0006-BA）

Recurring procedures are versioned under each role's references directory. The stable task catalog is `skills/conventions/references/task-catalog.json`; host IDs, account mappings, cursors and receipts stay in private runtime roots. Publish verification checks entrypoint bodies and all attached resource bytes, including scripts and schemas. Run `node --test tests/test_routine_resources.cjs tests/test_routine_state.cjs` for package dependency and private-state isolation checks.

私有仓库，插件形式（0.2.0 起）：技能在 `skills/`，manifest 为 `.cursor-plugin/plugin.json`（Cursor）与根 `plugin.json`（Codex/Grok，含 `extensions.com.openai`），Codex 本地 marketplace 为 `.agents/plugins/marketplace.json`。`ops/`、`tools/`、`tests/` 是管理员工具，不属于技能，安装到宿主时排除。

SI-01 授权后由过程目录 staging/ 移入 /workspace/bot-skills（2026-10-31 北京时间）。

| 路径 | WI | 说明 |
|---|---|---|
| skills/division/SKILL.md | WI-02 | U1 路由表＋责任描述（18 个在用 bot，另有 drill 演练行；名单最初取自三群站立约定「责任定位」） |
| skills/role-<bot>/SKILL.md | WI-02 | U2 专用技能 |
| skills/conventions/SKILL.md | 2026-11-01 | 全体通用约定，每条消息都读 |
| facts/ | 2026-11-01 | 用户本人事实（私有，不安装、不发布，不放他人名单和凭据） |
| skills/skill-evolution/SKILL.md | 2026-10-31 | 规则自我进化流程：用户定下或纠正规则时怎么判断、交给谁、写到哪、怎么发布和回报 |
| tools/validate.py、selfcheck.py | WI-03 | N9、N11.3、N16；元数据块兜底读法默认开启（SI-08 选 A） |
| tools/audit.py、common.py | WI-04 | U3/U4/U8 追加、清理、baseline.json、Drive 回收清单 |
| tools/dispatch.py | WI-14 | P1/P2 pre/post |
| tools/publish.py、gitops.py | WI-05 | ⓪–⑦；git 默认拒绝（AD-12） |
| tools/quickcheck.py | WI-06 | 快检 |
| tools/fullcheck.py | WI-07 | 全检＋远端核对 |
| tools/restore.py | WI-08 | 恢复计划（执行待 SI-11/SI-01、SI-03、SI-10） |
| tools/syncprep.py | WI-09 | 高水位与打包（上传待 SI-05） |
| tools/drill.py、ops/drill-template/ | WI-11 | 读文件模拟演练（正式根待 SI-06） |
| tools/weekly.py | WI-10 | 每周例行编排 |
| ops/weekly-routine.md | WI-12 | 例行提示词文本（建例行待 SI-04） |
| ops/admin-runbook.md | WI-13 | 管理员操作清单 |
| ops/commit-template.txt | WI-01/05 | 7c 提交说明格式（AD-13） |

## Codex 会话角色绑定

Bot-skills owns this repository's rules, adapters, validation and releases. Self-evolution is a repository-free research role with its own persistent working root. Explicit rule decisions and repository issues go directly to Bot-skills; research is requested when needed. A role definition does not move a chat or transfer write ownership: complete the approved host binding and single-writer handoff separately. Keep immutable release resources and engineering records at their original paths.

Codex 桌面端提供独立的会话绑定适配层，详见 [配置与命令](adapters/codex/README.md)。按会话 ID 绑定角色、宿主工作区、bot执行目录和路径映射；可以保持Worker一个项目下的多个聊天，每个会话分别担任开发、审查等角色，不必创建独立项目或移动聊天。适配层使用 Node.js 20+，无需运行 Python 工具。通过适配器的 `package --output <绝对新目录>` 生成仅包含技能和适配器的安装包，排除 facts、管理工具及运行状态。

插件 hooks 只声明在 `extensions.com.openai`，需要安装/刷新本地插件并由用户审核信任后运行。共享技能文件及 Grok Bot 的平台发布方式保持原样。

测试适配层：`node --test tests/test_codex_binding.cjs tests/test_codex_runtime.cjs`。Python 测试主入口在找到 Node 时也运行该套件；未找到 Node 时明确跳过，不能据此认定适配层通过。真实发现测试需显式设置 `BOT_SKILLS_CODEX_CLI` 为桌面实际CLI路径；未设置时跳过该探针。Codex 专用分发只保留同源生成的兼容 manifest，避免两个入口遮蔽 hooks；源码根 manifest 继续供原宿主使用。

## 版本一致性

The root `.publish-manifest.json` remains the versioned receipt for the actually installed distribution. When source adds a role, do not rewrite that older receipt to imply installation; verify the newly generated package's complete inventory and bytes separately. Existing published snapshots remain immutable until their consumers explicitly switch references.

根 `plugin.json`、`.cursor-plugin/plugin.json` 的版本必须精确等于 `CHANGELOG.md` 顶部版本，包含标记为“待发布”的版本。该版本描述当前仓库内容；“待发布”表示尚未完成平台发布核对。布局测试会检查三处是否一致。

## 管理工具运行环境与验证

`tools/` 和完整测试套件使用 Unix 的 `fcntl.flock`；请在 Linux 或 Windows 的 WSL 中运行，Python 需提供 `America/New_York` 时区数据。Windows 原生 Python 当前不支持这些文件锁；纯 Markdown 技能的安装与读取不依赖这套 Python 工具。

Linux / WSL 内测试：`TMPDIR=$PWD/.scratch/tmp python3 -m unittest discover -s tests`（不写 /tmp）。真实 git 用例（tests/test_git_real.py）需 `BOTSKILLS_GIT_ALLOWED=1 BOTSKILLS_TAG_ALLOWED=1`，只在 .scratch/ 一次性仓库里打测试标签（SI-11 选 B）。占位样例在 tests/fixtures/（文件名 SKILL.fixture.md，测试时复制到 .scratch 并还原为 SKILL.md）。

Windows PowerShell 示例（目录及发行版名称按本机调整）：

```powershell
wsl -d Ubuntu-24.04 --cd /mnt/d/Worker/bot-skills --exec python3 -m unittest discover -s tests
wsl -d Ubuntu-24.04 --cd /mnt/d/Worker/bot-skills --exec python3 tools/selfcheck.py skills/division/SKILL.md skills
```

单元测试主要通过注入函数和 FakeGit 验证本地逻辑。真实平台发布、远端核对、恢复执行和 Drive 上传仍需按 `ops/admin-runbook.md` 接入对应宿主工具并单独验收；本地测试通过不代表这些集成已部署或验证。
