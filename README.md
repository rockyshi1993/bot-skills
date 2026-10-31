# bot-skills（暂存草稿，TL-20261030-0006-BA A05）

建仓授权（SI-01）前在过程目录 staging/ 起草；授权后原样移入 /workspace/bot-skills。

| 路径 | WI | 说明 |
|---|---|---|
| shared/division/SKILL.md | WI-02 | U1 路由表＋责任描述（占位 bot 名，AD-11） |
| roles/role-<bot>/SKILL.md | WI-02 | U2 专用技能 |
| tools/validate.py、selfcheck.py | WI-03 | N9、N11.3、N16；元数据块读法在 --meta-block 开关后（SI-08） |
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

测试：`TMPDIR=<过程目录>/staging/tmp python3 -m unittest discover -s tests`（不调用 git、不写 /tmp）。
