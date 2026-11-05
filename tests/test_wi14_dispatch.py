import json, os, shutil, unittest
from helpers import ROOT, FIX, tmpdir, write, T
import audit, dispatch, validate as V
from common import read_jsonl

DIV = os.path.join(FIX, "shared", "division", "SKILL.md")
OK_QC = lambda: {"exit": 0, "detected": []}
FIRST = T(2026, 10, 4, 21)

def u3(d):
    p = os.path.join(d, "load-log"); return [r for f in sorted(os.listdir(p)) for r in read_jsonl(os.path.join(p, f))] if os.path.isdir(p) else []

def u8(d, *rows):
    write(os.path.join(d, "routine-runs.jsonl"), "".join(json.dumps(r) + "\n" for r in rows))

def run_(t, trig, ok, **kw):
    return dict({"ts_start": t, "ts_end": t, "trigger": trig, "items": {}, "success": ok}, **kw)

class Pre(unittest.TestCase):
    def setUp(self):
        self.d = tmpdir(self); _, self.rows, _ = V.parse_division(DIV); self.roles = os.path.join(FIX, "roles")
    def go(self, at, **kw):
        return dispatch.pre(self.d, self.rows, kw.pop("tt", "example-research"), "t1", kw.pop("roles", self.roles), kw.pop("qc", OK_QC), FIRST, at, **kw)
    def test_normal(self):
        u8(self.d, run_("2026-10-25T21:10:00-04:00", "weekly", True))
        r = self.go(T(2026, 10, 31, 9)); self.assertEqual(r["status"], "dispatch")
        e = u3(self.d)[-1]; self.assertEqual(e["event"], "load"); self.assertEqual(e["loaded"], ["role-bot-a@0.1.0", "role-bot-b@0.1.0"])
    def test_overdue_first_then_again(self):
        u8(self.d, run_("2026-10-18T21:10:00-04:00", "weekly", True))
        r = self.go(T(2026, 10, 31, 9))
        self.assertIn("parallel_rerun", [a["do"] for a in r["actions"]]); self.assertEqual(r["status"], "dispatch")  # 不等待
        self.assertTrue(u3(self.d)[0]["notified_rocky"])
        u8(self.d, run_("2026-10-18T21:10:00-04:00", "weekly", True), run_("2026-10-31T09:00:00-04:00", "overdue_rerun", False))
        r = self.go(T(2026, 10, 31, 10))
        self.assertNotIn("parallel_rerun", [a["do"] for a in r["actions"]])
        self.assertFalse([e for e in u3(self.d) if e["event"] == "routine_overdue"][-1]["notified_rocky"])  # C19
    def test_blocked_by_lock_not_counted(self):
        u8(self.d, run_("2026-10-18T21:10:00-04:00", "weekly", True), run_("2026-10-31T09:00:00-04:00", "overdue_rerun", False, blocked_by_lock=True))
        self.assertIn("parallel_rerun", [a["do"] for a in self.go(T(2026, 10, 31, 10))["actions"]])
    def test_empty_u8_c9(self):
        self.assertNotIn("parallel_rerun", [a["do"] for a in self.go(T(2026, 10, 12, 21))["actions"]])
        self.assertIn("parallel_rerun", [a["do"] for a in self.go(T(2026, 10, 12, 22))["actions"]])
    def test_reset_rerun_r_a(self):
        """额度重置后第一次派发：按超期规则补跑（R-A）。周日 21:00 跳过，周五重置。"""
        u8(self.d, run_("2026-10-18T21:10:00-04:00", "weekly", True))
        r = self.go(T(2026, 10, 30, 11, 30))
        self.assertEqual([a for a in r["actions"] if a["do"] == "parallel_rerun"][0]["trigger"], "overdue_rerun")
    def test_change_detected_dedupe(self):
        u8(self.d, run_("2026-10-30T21:10:00-04:00", "weekly", True))
        qc = lambda: {"exit": 2, "detected": [{"file": "division/SKILL.md", "sha256": "abc", "reason": "r"}]}
        r1 = self.go(T(2026, 10, 31, 9), qc=qc); r2 = self.go(T(2026, 10, 31, 10), qc=qc)
        self.assertEqual(r1["status"], "paused")
        self.assertEqual([a["category"] for a in r1["actions"] if a["do"] == "dm_rocky"], ["检出改动"])
        self.assertFalse([a for a in r2["actions"] if a["do"] == "dm_rocky"])
        self.assertIn("已暂停", r1["actions"][0]["draft"])
        audit.append_u3(self.d, {"task_id": "none", "event": "change_resolved", "file": "division/SKILL.md", "sha256": "abc"}, lambda: T(2026, 10, 31, 11))
        r3 = self.go(T(2026, 10, 31, 12), qc=qc)
        self.assertTrue([a for a in r3["actions"] if a["do"] == "dm_rocky"])  # resolved 后再检出＝新改动
    def test_unmatched(self):
        u8(self.d, run_("2026-10-30T21:10:00-04:00", "weekly", True))
        r = self.go(T(2026, 10, 31, 9), tt="没有这类")
        self.assertEqual(r["status"], "paused")
        o = read_jsonl(os.path.join(self.d, "outcome", "2026-10.jsonl"))[-1]
        self.assertEqual((o["unmatched"], o["result"], o["primary"]), (True, "paused", "none"))
    def test_drill_row_not_dispatched(self):
        u8(self.d, run_("2026-10-30T21:10:00-04:00", "weekly", True))
        self.assertEqual(self.go(T(2026, 10, 31, 9), tt="drill-load")["status"], "paused")
    def test_no_primary(self):
        u8(self.d, run_("2026-10-30T21:10:00-04:00", "weekly", True))
        r = self.go(T(2026, 10, 31, 9), ambiguous=["bot-a", "bot-b"])
        e = u3(self.d)[-1]; self.assertEqual(e["event"], "no_primary"); self.assertTrue(e["notified_rocky"])
        dm = [a for a in r["actions"] if a["do"] == "dm_rocky"][0]
        self.assertEqual(dm["category"], "主责无法确定"); self.assertIn("已暂停", dm["draft"])
    def test_n9_corrupt(self):
        u8(self.d, run_("2026-10-30T21:10:00-04:00", "weekly", True))
        roles = os.path.join(self.d, "roles"); shutil.copytree(self.roles, roles)
        p = os.path.join(roles, "role-bot-a", "SKILL.md")
        with open(p, encoding="utf-8") as f:
            text = f.read()
        write(p, text.replace("version: 0.1.0", "version: bad"))
        r = self.go(T(2026, 10, 31, 9), roles=roles)
        self.assertEqual(r["status"], "paused"); self.assertEqual(u3(self.d)[-1]["event"], "skill_invalid")
        self.assertNotIn("load", [e["event"] for e in u3(self.d)])

class Post(unittest.TestCase):
    def test_post(self):
        d = tmpdir(self)
        dispatch.post(d, "t1", "example-research", "bot-a", "handed_off", "bot-b", T(2026, 10, 31, 9))
        self.assertEqual(read_jsonl(os.path.join(d, "outcome", "2026-10.jsonl"))[0]["handed_to"], "bot-b")

if __name__ == "__main__": unittest.main()
