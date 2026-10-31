# Changelog

## 0.2.1 — 2026-10-31（北京时间）
- `tests/fixtures` 下 3 个样例 `SKILL.md`（role-bot-a、role-bot-b、shared/division）改名为 `SKILL.fixture.md`（git mv），避免 grok/Codex 安装时把它们当技能扫到（shared/division 与真技能 `division` 重名）。
- `tests/helpers.py` 运行时把样例复制到 `.scratch` 并还原为 `SKILL.md`，测试语义不变。
- 新增测试：`skills/` 之外不得存在任何 `SKILL.md`。技能内容未改。
- 依据：Rocky 2026-10-31 t221u「采纳建议」。

## 0.2.0 — 2026-10-31（北京时间）
- 改为插件结构：技能迁到 `skills/`（`division` 与 18 个 `role-*`，git mv 保留历史）。
- 新增 `.cursor-plugin/plugin.json`（Cursor）、根 `plugin.json`（含 `extensions.com.openai`，Codex/Grok）、`.agents/plugins/marketplace.json`（Codex 本地 marketplace）。
- `ops/`、`tools/`、`tests/` 留在根目录，不属于技能；安装到宿主时应排除。
- 测试路径改为 `skills/`。技能内容未改。
- 依据：TL-20261030-0006-BA 变更方案-插件化-v1（D-P1..D-P10 按推荐）。

## 0.1.0 — 2026-10-31
- 19 个技能首发到 Grok Bot 平台（approved-20261031-01）。
