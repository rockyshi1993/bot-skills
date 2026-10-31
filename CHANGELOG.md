# Changelog

## 0.2.2 — 2026-10-31（北京时间）
- 修 F11：18 个 `skills/role-*/SKILL.md` 的 frontmatter 里 `name` 写了两遍，删去第二个，只留一个且等于目录名；其余元数据（version/applies_to/owner_bot/updated/depends_on）与 `bot-skills-meta` 块不动（`tools/validate.py` 从 frontmatter 和元数据块合并读取）。技能正文未改。
- `tools/common.py` 的 frontmatter 解析遇到重复键直接报错。
- 新增 `tests/test_frontmatter_strict.py`：严格 YAML 解析（装了 PyYAML 时）、无重复键、name 等于目录名。
- 依据：Rocky 2026-10-31 t227u「先修再补技能」。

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
