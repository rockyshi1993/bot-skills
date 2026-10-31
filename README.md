# bot-skills（TL-20261030-0006-BA）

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

测试：`TMPDIR=$PWD/.scratch/tmp python3 -m unittest discover -s tests`（不写 /tmp）。真实 git 用例（tests/test_git_real.py）需 `BOTSKILLS_GIT_ALLOWED=1 BOTSKILLS_TAG_ALLOWED=1`，只在 .scratch/ 一次性仓库里打测试标签（SI-11 选 B）。占位样例在 tests/fixtures/（文件名 SKILL.fixture.md，测试时复制到 .scratch 并还原为 SKILL.md）。
