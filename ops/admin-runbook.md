# 管理员操作清单（WI-13）

每一步列：输入 → 动作 → 回写 → 挂起项。未授权的步骤不得执行。

## 1. 发布（P4/P5/P6，发布序列 ⓪–⑦）
| 步 | 输入 | 动作 | 回写 | 挂起 |
|---|---|---|---|---|
| ⓪ | 旧基线标签（首发无） | `gitops.log_range` + `publish.step0`；不过即停止，私信草稿 `step0_failure_message` | 发布记录 | git：SI-01；私信类别：SI-12 |
| ① | 改好的技能文件 | 按 `ops/commit-template.txt` 提交 C1 | — | SI-01 |
| ② | C1 内容（`skills/<名>/SKILL.md`） | 先 `grok plugin validate .`；再 UpdateSkill 发布 division / role-*（内容取自 `skills/`，D-P1） | — | SI-03 ① |
| ③ | 平台目录 | `publish.py manifest` → `.publish-manifest.json`；`git add` | — | SI-03 ① 后 |
| ④ | 清单 | 提交 C2（Rocky Shi 身份，`gitops.identity()`） | — | SI-01；邮箱 SI-02 |
| ⑤ | C2 | `git tag -a approved-YYYYMMDD-NN` | — | SI-03 ② |
| ⑥ | 标签＋C2 | `audit.py set-baseline` | baseline.json、U3 baseline_set | 无 |
| ⑦ | 标签 | `git push origin main <tag>` | — | SI-02、SI-03 ③ |

## 1b. 插件版本与宿主（0.2.0 起）
- 每次改技能：同步提高 `.cursor-plugin/plugin.json` 与根 `plugin.json` 的 `version`（两者须一致，`tests/test_plugin_layout.py` 核对），写 `CHANGELOG.md`。
- 宿主安装与更新（grok CLI、Codex；Cursor IDE 暂不装，D-P3/D-P4）属受保护动作，须 Rocky 单独授权；安装时排除 `ops/`、`tools/`、`tests/`（D-P6）。
- `tools/publish.py plan()` 仍输出旧 ⓪–⑦（改造后置）；序列以本清单第 1、1b 节为准。
- 平台副本与插件同源：平台技能由 `skills/` 发布，不在 Grok Bot 平台再装插件，避免同名两份（D-P1/D-P2）。

## 2. 恢复（检出后，D3）
- `restore.plan` 生成命令；不跑 ⓪；⑦ 推送对象待 SI-10。失败：保持暂停，发「恢复失败」私信（`restore.failure_message`），保留 worktree。
- 恢复后下一次快检通过 → 记 U3 `change_resolved`，解除暂停，只进周报。

## 3. 派发（P1/P2）
- `dispatch.pre` → 按返回动作执行（并行重跑、私信、暂停、派发）→ 收尾 `dispatch.post` 写 U4。
- 私信 Rocky 用管理员自己的私信渠道；私信其他 bot 待 SI-09。

## 4. 同步（P7 之后）
- `syncprep.prepare` → 按清单 create_file / update_file_content / UploadFile（SI-05）→ 全部成功后 `syncprep.commit`。
- 回收：`audit.py trash-list` → Drive trash_file（SI-05）。已知限制见第 6 节。

## 5. 紧急通道（P3）
- 开始记 U3 `skip_emergency`；结束记 `emergency_backfill`；私信 Rocky（场景、跳过步骤、补记行）。加载技能时快检照常。

## 6. 已知限制（终点报告「待 Rocky 知悉」）
- 补传包跨多周时，Drive 上部分行可能保留超过 97 天（V-07）。
- 同步连续失败超过约 13 周，box 清理会删掉未上 Drive 的行；换机后会重复补传一次（无害）。
- 共用身份下 ⓪ 只能靠提交说明判断，防不了蓄意伪造（V2、D4）。
