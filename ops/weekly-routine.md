# 每周例行提示词（WI-12）

> SI-04 已授权（Rocky 2026-10-31 14:12 北京时间），须在建仓且首次平台发布完成后由管理员创建；本文件本身不会自动生效。

- 时间：每周日 21:00 美东（A03-D6，第 57 条；2026-11-01 美国夏令时结束后＝北京时间每周一 10:00）。
- 提示词：
  1. 在 `/workspace/bot-skills` 运行 `python3 tools/weekly.py`（由管理员包装：注入 audit_summary、self_check、drill、git_full_check、standing_compare 五项）。
  2. 用量用完：本次跳过，额度重置后第一次派发按超期规则补跑，记 `trigger=overdue_rerun`（A03-D7、R-A）。
  3. 拿不到 `.routine.lock`：只记 `blocked_by_lock` 行后退出。
  4. 写完周报与 U8 后，运行 `tools/syncprep.py` 生成上传清单，用 Drive 工具上传（SI-05 已授权），成功后回写 `commit`。
  5. 私信 Rocky：周报摘要＋文件路径（D4）；超期重跑首次另发一条（D5、C19）。
  6. 联系其他 bot 只限 P5 分工变更时私信受影响 bot（SI-09）；不群发。
  7. 演练用正式演练根 `/workspace/bot-skills-drill`（SI-06 已授权）。
