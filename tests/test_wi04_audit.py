import json, os, subprocess, sys, unittest
from helpers import ROOT, tmpdir, write, T
import audit
from common import read_jsonl

class Append(unittest.TestCase):
    def test_u3_required(self):
        d = tmpdir(self)
        with self.assertRaises(ValueError): audit.append_u3(d, {"task_id": "t", "event": "load"})
        with self.assertRaises(ValueError): audit.append_u3(d, {"task_id": "", "event": "drill"})
        with self.assertRaises(ValueError): audit.append_u3(d, {"task_id": "t", "event": "change_detected", "file": "f", "sha256": "s"})
        r = audit.append_u3(d, {"task_id": "t", "event": "load", "primary": "a", "loaded": ["role-a@1.0.0"]}, lambda: T(2026, 10, 31, 9))
        self.assertFalse(r["notified_rocky"]); self.assertTrue(os.path.exists(os.path.join(d, "load-log", "2026-10.jsonl")))
    def test_u4_rules(self):
        d = tmpdir(self)
        with self.assertRaises(ValueError): audit.append_u4(d, {"task_id": "t", "task_type": "x", "primary": "a", "result": "handed_off"})
        with self.assertRaises(ValueError): audit.append_u4(d, {"task_id": "t", "task_type": "x", "primary": "a", "result": "paused", "unmatched": True})
        audit.append_u4(d, {"task_id": "t", "task_type": "x", "primary": "none", "result": "paused", "unmatched": True})
    def test_monotonic_ts_on_clock_skew(self):
        d = tmpdir(self)
        audit.append_u3(d, {"task_id": "t", "event": "drill"}, lambda: T(2026, 10, 31, 10))
        r = audit.append_u3(d, {"task_id": "t", "event": "drill"}, lambda: T(2026, 10, 31, 9))
        self.assertEqual(r["ts"], "2026-10-31T10:00:00-04:00")

CHILD = """
import sys; sys.path.insert(0, %r)
import audit
for i in range(1000):
    audit.append_u3(%r, {"task_id": "p%%s-%%d" %% (sys.argv[1], i), "event": "drill"})
"""

class Concurrency(unittest.TestCase):
    def test_two_processes_1000_lines(self):
        d = tmpdir(self); code = CHILD % (os.path.join(ROOT, "tools"), d)
        ps = [subprocess.Popen([sys.executable, "-c", code, str(k)]) for k in (1, 2)]
        for p in ps: self.assertEqual(p.wait(), 0)
        rows = [r for f in os.listdir(os.path.join(d, "load-log")) for r in read_jsonl(os.path.join(d, "load-log", f))]
        self.assertEqual(len(rows), 2000); self.assertEqual(len({r["task_id"] for r in rows}), 2000)
    def test_u8_append_survives_cleanup_replace(self):
        """清理用临时文件＋原子改名；追加者持锁后核对 inode，不写进旧文件。"""
        d = tmpdir(self)
        code = ("import sys; sys.path.insert(0, %r)\nimport audit\nfor i in range(1000):\n"
                "    audit.append_u8(%r, {'ts_start': '2026-10-30T21:00:00-04:00', 'ts_end': '2026-10-30T21:00:00-04:00',"
                " 'trigger': 'weekly', 'items': {}, 'success': False, 'n': i})") % (os.path.join(ROOT, "tools"), d)
        audit.append_u8(d, {"ts_start": "2026-10-30T21:00:00-04:00", "ts_end": "2026-10-30T21:00:00-04:00", "trigger": "weekly", "items": {}, "success": False, "n": -1})
        p = subprocess.Popen([sys.executable, "-c", code])
        while p.poll() is None:
            audit.cleanup(d, T(2026, 10, 31))
        self.assertEqual(p.returncode, 0)
        self.assertEqual(len(read_jsonl(os.path.join(d, "routine-runs.jsonl"))), 1001)

class Cleanup(unittest.TestCase):
    def test_rows_and_u8_and_proposals(self):
        d = tmpdir(self)
        old = os.path.join(d, "load-log", "2026-07.jsonl")
        write(old, json.dumps({"ts": "2026-07-01T00:00:00-04:00", "task_id": "a", "event": "drill", "notified_rocky": False}) + "\n"
              + json.dumps({"ts": "2026-08-05T23:00:00-04:00", "task_id": "b", "event": "drill", "notified_rocky": False}) + "\n")
        cur = os.path.join(d, "load-log", "2026-10.jsonl")
        write(cur, json.dumps({"ts": "2026-10-01T00:00:00-04:00", "task_id": "c", "event": "drill", "notified_rocky": False}) + "\n")
        u8 = [{"ts_start": "2026-06-01T21:00:00-04:00", "ts_end": "2026-06-01T21:10:00-04:00", "trigger": "weekly", "items": {}, "success": True},
              {"ts_start": "2026-06-08T21:00:00-04:00", "ts_end": "2026-06-08T21:10:00-04:00", "trigger": "weekly", "items": {}, "success": False}]
        write(os.path.join(d, "routine-runs.jsonl"), "".join(json.dumps(r) + "\n" for r in u8))
        for name, st, date in [("a", "accepted", "2026-07-01"), ("b", "rejected", "2026-09-01"), ("c", "deferred", "2026-01-01"), ("e", "proposed", "2026-01-01")]:
            write(os.path.join(d, "proposals", f"{name}.md"), f"- 状态：{st}\n- 状态变更日期：{date}\n")
        r = audit.cleanup(d, T(2026, 10, 31, 12))
        self.assertEqual([x["task_id"] for x in read_jsonl(old)], ["b"])  # 08-05 未满 90 天
        self.assertEqual(len(read_jsonl(cur)), 1)
        left = read_jsonl(os.path.join(d, "routine-runs.jsonl"))
        self.assertEqual(len(left), 1); self.assertTrue(left[0]["success"])  # 最近成功保留（C5）
        self.assertEqual(r["proposals"], ["a.md"])  # deferred/proposed 不清理（第 47 条）

class Baseline(unittest.TestCase):
    def test_set_and_read(self):
        d = tmpdir(self)
        with self.assertRaises(ValueError): audit.set_baseline(d, "approved-20261031", "a" * 40)
        audit.set_baseline(d, "approved-20261031-01", "a" * 40)
        self.assertEqual(audit.read_baseline(d)["tag"], "approved-20261031-01")
        ev = read_jsonl(os.path.join(d, "load-log", os.listdir(os.path.join(d, "load-log"))[0]))
        self.assertEqual(ev[-1]["event"], "baseline_set")

class Trash(unittest.TestCase):
    def test_raw_by_latest_line_date(self):
        ids = {"files": {"raw/2026-07-30-2026-08-02.tar.gz": "1", "raw/2026-08-10-2026-08-10.tar.gz": "2", "proposals/a.md": "3", "weekly/x.md": "4"}}
        out = audit.trash_list(ids, T(2026, 10, 31), ["a.md"])
        self.assertEqual(sorted(x["id"] for x in out), ["1", "3"])

if __name__ == "__main__": unittest.main()
