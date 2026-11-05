import os, unittest
from pathlib import Path
from helpers import ROOT, FIX, tmpdir, write, T
import validate as V, selfcheck

GOOD = """---
name: role-x
description: d
version: 1.2.0
applies_to: 0.1.0
owner_bot: x
updated: 2026-10-31
depends_on: 无
---
# role-x
- task-a
"""

class Role(unittest.TestCase):
    def mk(self, text, d="role-x"):
        p = os.path.join(tmpdir(self), d, "SKILL.md"); write(p, text); return p
    def test_good(self): self.assertEqual(V.validate_role(self.mk(GOOD))["name"], "role-x")
    def test_missing_field(self):
        with self.assertRaisesRegex(V.Invalid, "owner_bot"): V.validate_role(self.mk(GOOD.replace("owner_bot: x\n", "")))
    def test_name_dir(self):
        with self.assertRaisesRegex(V.Invalid, "目录名"): V.validate_role(self.mk(GOOD, "role-y"))
    def test_bad_version(self):
        with self.assertRaisesRegex(V.Invalid, "version"): V.validate_role(self.mk(GOOD.replace("1.2.0", "1.2")))
    def test_unreadable(self):
        with self.assertRaisesRegex(V.Invalid, "不可读"): V.validate_role("/nonexistent/role-x/SKILL.md")
    def test_no_frontmatter(self):
        with self.assertRaisesRegex(V.Invalid, "缺元数据头"): V.validate_role(self.mk("# x\n"))
    def test_meta_block_on_by_default(self):  # SI-08 选 A
        body = "# role-x\n<!-- bot-skills-meta\nname: role-x\nversion: 1.0.0\napplies_to: 0.1.0\nowner_bot: x\nupdated: 2026-10-31\ndepends_on: 无\n-->\n"
        p = self.mk(body)
        self.assertEqual(V.validate_role(p)["version"], "1.0.0")  # 默认开启
        with self.assertRaises(V.Invalid): V.validate_role(p, use_meta_block=False)
        self.assertEqual(V.validate_role(p, use_meta_block=True)["version"], "1.0.0")  # 开关后，待 SI-08
    def test_meta_block_conflict(self):
        p = self.mk(GOOD + "<!-- bot-skills-meta\nversion: 9.9.9\n-->\n")
        with self.assertRaisesRegex(V.Invalid, "不一致"): V.validate_role(p, use_meta_block=True)

DIV = os.path.join(FIX, "shared", "division", "SKILL.md")

class Division(unittest.TestCase):
    def rows(self, extra_rows="", bots_extra="", text=None):
        t = text or Path(DIV).read_text(encoding="utf-8")
        t = t.replace("| drill-load |", extra_rows + "| drill-load |") + bots_extra
        p = os.path.join(tmpdir(self), "division", "SKILL.md"); write(p, t)
        _, rows, bots = V.parse_division(p); return V.check_routing(rows, bots)
    def test_shipped_division_ok(self): self.assertEqual(self.rows(), [])
    def test_dup(self): self.assertTrue(any("重复" in e for e in self.rows("| example-research | t | bot-a | — | — | active |\n")))
    def test_two_primary(self): self.assertTrue(any("恰好一个" in e for e in self.rows("| z | t | bot-a, bot-b | — | — | active |\n")))
    def test_drill_prefix(self): self.assertTrue(any("drill-" in e for e in self.rows("| dz | t | drill | — | — | drill |\n")))
    def test_c13_drill_not_counted(self):
        e = self.rows("", "\n### bot-c\n- 状态：active\n")
        self.assertTrue(any("bot-c 未出现" in x for x in e))
    def test_retired_primary(self):
        t = Path(DIV).read_text(encoding="utf-8").replace("### bot-b\n- 状态：active", "### bot-b\n- 状态：retired")
        self.assertTrue(any("retired" in e for e in self.rows(text=t)))
    def test_drill_bot_desc(self): self.assertTrue(any("C15" in e for e in self.rows("", "\n### drill\n- 状态：active\n")))
    def test_missing_description(self):
        t = Path(DIV).read_text(encoding="utf-8").replace("description:", "x_description:")
        p = os.path.join(tmpdir(self), "division", "SKILL.md"); write(p, t)
        with self.assertRaisesRegex(V.Invalid, "description"): V.parse_division(p)
    def test_match_skips_drill(self):
        _, rows, _ = V.parse_division(DIV)
        self.assertIsNone(V.match(rows, "drill-load")); self.assertEqual(V.match(rows, "example-research")["primary"], "bot-a")

class SelfCheck(unittest.TestCase):
    def test_shipped_ok(self):
        r = selfcheck.check(DIV, os.path.join(FIX, "roles"), [])
        self.assertTrue(r["ok"], r)
    def test_gap_from_u4(self):
        r = selfcheck.check(DIV, os.path.join(FIX, "roles"), [{"task_id": "t1", "task_type": "新类型", "unmatched": True, "result": "paused"}])
        self.assertEqual(r["gaps"][0]["why"], "unmatched")
    def test_role_mismatch(self):
        d = tmpdir(self)
        import shutil; shutil.copytree(os.path.join(FIX, "roles"), os.path.join(d, "roles"))
        p = os.path.join(d, "roles", "role-bot-a", "SKILL.md")
        write(p, Path(p).read_text(encoding="utf-8").replace("example-research", "other"))
        r = selfcheck.check(DIV, os.path.join(d, "roles"), [])
        self.assertFalse(r["ok"]); self.assertEqual(r["role_mismatch"][0]["bot"], "bot-a")

if __name__ == "__main__": unittest.main()
