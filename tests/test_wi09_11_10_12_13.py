import json, os, tarfile, threading, unittest, fcntl
from helpers import ROOT, tmpdir, write, T
import audit, syncprep, drill, weekly
from common import read_jsonl

def rec(ts, i): return {"ts": ts, "task_id": f"t{i}", "event": "drill", "notified_rocky": False}

class Sync(unittest.TestCase):
    def test_same_ts_lines(self):
        rows = [rec("2026-10-31T09:00:00-04:00", i) for i in range(3)]
        hw = syncprep.new_hw(rows[:2], None); self.assertEqual(hw["lines_at_ts"], 2)
        self.assertEqual([r["task_id"] for r in syncprep.new_lines(rows, hw)], ["t2"])
    def test_u8_null_ts_end_skipped(self):
        rows = [{"ts_end": None}, {"ts_end": "2026-10-31T09:00:00-04:00"}]
        self.assertEqual(len(syncprep.new_lines(rows, None, "ts_end")), 1)
    def test_fail_twice_then_catch_up(self):
        d = tmpdir(self); out = os.path.join(d, "out")
        audit.append_u3(d, {"task_id": "w1", "event": "drill"}, lambda: T(2026, 10, 11, 21))
        p1 = syncprep.prepare(d, "2026-10-11", out); self.assertTrue(syncprep.commit(d, p1, {x["drive_path"]: "id" for x in p1["upload"] + p1["update"]}))
        for day in (18, 25):  # 两次失败：不回写
            audit.append_u3(d, {"task_id": f"w{day}", "event": "drill"}, lambda day=day: T(2026, 10, day, 21))
            p = syncprep.prepare(d, f"2026-10-{day}", out); self.assertFalse(syncprep.commit(d, p, {}))
        audit.append_u3(d, {"task_id": "w31", "event": "drill"}, lambda: T(2026, 10, 31, 9))
        p = syncprep.prepare(d, "2026-11-01", out)
        raw = [x for x in p["upload"] if x["drive_path"].startswith("raw/")][0]
        self.assertEqual(raw["drive_path"], "raw/2026-10-31-2026-11-01.tar.gz")
        with tarfile.open(raw["local"]) as tf:
            ids = [json.loads(l)["task_id"] for m in tf.getmembers() for l in tf.extractfile(m).read().decode().splitlines()]
        self.assertEqual(ids, ["w18", "w25", "w31"])
    def test_non_line_files_by_sha(self):
        d = tmpdir(self); out = os.path.join(d, "o")
        write(os.path.join(d, "proposals", "p.md"), "- 状态：proposed\n"); write(os.path.join(d, "weekly", "2026-W44.md"), "r")
        p = syncprep.prepare(d, "2026-10-31", out)
        self.assertEqual(sorted(x["drive_path"] for x in p["upload"] if x["drive_path"] != "drive-ids.json"), ["proposals/p.md", "weekly/2026-W44.md"])
        syncprep.commit(d, p, {"proposals/p.md": "P", "weekly/2026-W44.md": "W", "drive-ids.json": "I"})
        p2 = syncprep.prepare(d, "2026-11-07", out)
        self.assertEqual(p2["upload"], [])  # 未变不补传
        self.assertEqual([x["drive_path"] for x in p2["update"]], ["drive-ids.json"])  # drive-ids 每次原地更新
        write(os.path.join(d, "proposals", "p.md"), "- 状态：accepted\n")
        p = syncprep.prepare(d, "2026-11-07", out)
        self.assertIn({"drive_path": "proposals/p.md", "local": os.path.join(d, "proposals", "p.md"), "how": "update_file_content"}, p["update"])

class Drill(unittest.TestCase):
    def test_simulation(self):
        d = tmpdir(self)
        r = drill.run(os.path.join(d, "drill"), os.path.join(d, "aud"))
        self.assertEqual(r["result"], "done", r); self.assertTrue(r["steps"]["corrupt_caught"])
    def test_formal_root_gated(self):
        self.assertEqual(drill.run(drill.FORMAL_ROOT, tmpdir(self))["result"], "skipped")
        self.assertFalse(os.path.exists(drill.FORMAL_ROOT))

DONE = {k: (lambda: ("done", {})) for k in ["audit_summary", "self_check", "drill", "git_full_check", "standing_compare"]}

class Weekly(unittest.TestCase):
    def test_success_and_drive_sync_excluded(self):
        d = tmpdir(self); r = weekly.run(d, DONE, at=T(2026, 11, 1, 21), last_sync="failed")
        self.assertTrue(r["row"]["success"]); self.assertEqual(r["row"]["items"]["drive_sync"], "failed")
        self.assertIn("连续同步失败次数：1", open(r["report"], encoding="utf-8").read())
        self.assertEqual(r["actions"][-1]["category"], "周报")
    def test_failed_item_continues(self):
        d = tmpdir(self); steps = dict(DONE, self_check=lambda: 1 / 0)
        r = weekly.run(d, steps, at=T(2026, 11, 1, 21))
        self.assertFalse(r["row"]["success"]); self.assertEqual(r["row"]["items"]["git_full_check"], "done")
    def test_drill_skipped_is_not_success(self):
        d = tmpdir(self); r = weekly.run(d, dict(DONE, drill=lambda: ("skipped", "SI-06")), at=T(2026, 11, 1, 21))
        self.assertFalse(r["row"]["success"])  # 契约 S30：skipped 不是 done（见 SI-13）
        self.assertIn("演练：skipped", open(r["report"], encoding="utf-8").read())
    def test_after_transition(self):
        d = tmpdir(self); r = weekly.run(d, dict(DONE, standing_compare=None), at=T(2026, 11, 1, 21), transition=False)
        self.assertTrue(r["row"]["success"]); self.assertEqual(r["row"]["items"]["standing_compare"], "skipped")
    def test_lock_blocked(self):
        d = tmpdir(self); lp = os.path.join(d, ".routine.lock")
        fd = os.open(lp, os.O_RDWR | os.O_CREAT); fcntl.flock(fd, fcntl.LOCK_EX)
        try:
            r = weekly.run(d, DONE, trigger="overdue_rerun", at=T(2026, 11, 1, 21))
        finally:
            fcntl.flock(fd, fcntl.LOCK_UN); os.close(fd)
        self.assertTrue(r["blocked"]); row = read_jsonl(os.path.join(d, "routine-runs.jsonl"))[0]
        self.assertEqual((row["result"], row["blocked_by_lock"], row["trigger"]), ("skipped", True, "overdue_rerun"))
    def test_gap_note(self):
        d = tmpdir(self)
        audit.append_u8(d, {"ts_start": "2026-10-18T21:00:00-04:00", "ts_end": "2026-10-18T21:10:00-04:00", "trigger": "weekly", "items": {}, "success": True})
        r = weekly.run(d, DONE, at=T(2026, 11, 1, 21)); self.assertIn("用量耗尽跳过", r["actions"][-1]["draft"])
    def test_pending_proposals(self):
        d = tmpdir(self); write(os.path.join(d, "proposals", "x.md"), "- 状态：deferred\n")
        r = weekly.run(d, DONE, at=T(2026, 11, 1, 21)); self.assertIn("x.md", open(r["report"], encoding="utf-8").read())

class OpsDocs(unittest.TestCase):
    """WI-12/13 人工对读的机器辅助：关键引用都在。"""
    def test_routine_text(self):
        t = open(os.path.join(ROOT, "ops", "weekly-routine.md"), encoding="utf-8").read()
        for k in ("21:00", "tools/weekly.py", "SI-04", "overdue_rerun", "blocked_by_lock", "SI-05", "SI-09"): self.assertIn(k, t)
    def test_runbook_pending_items(self):
        t = open(os.path.join(ROOT, "ops", "admin-runbook.md"), encoding="utf-8").read()
        for k in ("SI-01", "SI-02", "SI-03 ①", "SI-03 ②", "SI-03 ③", "SI-05", "SI-09", "SI-10", "SI-12", "恢复失败", "skip_emergency"): self.assertIn(k, t)

if __name__ == "__main__": unittest.main()
