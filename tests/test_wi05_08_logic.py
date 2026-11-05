"""WI-05–08 中不涉及 git 的逻辑（git 用 FakeGit 替身）。真实 git 用例待 SI-11 / SI-01、标签待 SI-03 ②。"""
import hashlib, json, os, unittest
from helpers import ROOT, tmpdir, write, T, FakeGit
import audit, gitops, publish, quickcheck, fullcheck, restore
from common import read_jsonl

MSG = "改分工\n\n文件: skills/division/SKILL.md\n原因: 新 bot\n依据: routing_update ①\n要求人: Rocky\n"
SHA = "c" * 40

class GitGuard(unittest.TestCase):
    def test_refuses_without_flag(self):
        os.environ.pop("BOTSKILLS_GIT_ALLOWED", None)
        with self.assertRaises(gitops.NotAuthorized): gitops.run(["status"], ROOT)
    def test_tag_and_push_need_own_flags(self):
        os.environ["BOTSKILLS_GIT_ALLOWED"] = "1"
        try:
            os.environ.pop("BOTSKILLS_TAG_ALLOWED", None); os.environ.pop("BOTSKILLS_PUSH_ALLOWED", None)
            with self.assertRaisesRegex(gitops.NotAuthorized, "SI-03 ②"): gitops.run(["tag", "-a", "x"], ROOT, "tag")
            with self.assertRaisesRegex(gitops.NotAuthorized, "SI-03 ③"): gitops.run(["push", "origin", "x"], ROOT)
        finally:
            os.environ.pop("BOTSKILLS_GIT_ALLOWED")
    def test_identity_is_argument_list(self):
        self.assertEqual(gitops.identity()[:2], ["-c", "user.name=Rocky Shi"])  # V-03：参数列表，不经 shell 拆分

class Step0(unittest.TestCase):
    def test_message(self):
        self.assertEqual(publish.check_message(MSG), [])
        self.assertEqual(publish.check_message("随手改"), publish.FIELDS)
    def test_parse_and_step0(self):
        raw = f"{'a'*40}\x1fRocky Shi\x1fe\x1f{MSG}\x1e\n{'b'*40}\x1fRocky Shi\x1fe\x1fquick fix\n\x1e"
        ok, bad = publish.step0(publish.parse_log(raw))
        self.assertFalse(ok); self.assertEqual(bad[0]["sha"], "b" * 40)
        m = publish.step0_failure_message(bad, "M\tskills/division/SKILL.md")
        self.assertEqual(m["category"], "发布前复核未通过")  # SI-12 选 B
    def test_author_name(self):
        ok, bad = publish.step0([{"sha": "a", "author": "bot", "email": "", "message": MSG}]); self.assertFalse(ok)
    def test_template_passes(self):
        with open(os.path.join(ROOT, "ops", "commit-template.txt"), encoding="utf-8") as f:
            t = f.read()
        self.assertEqual(publish.check_message(t.replace("<", "x").replace(">", "")), [])
    def test_manifest_and_tag(self):
        d = tmpdir(self); write(os.path.join(d, "division", "SKILL.md"), "x")
        self.assertEqual(publish.manifest(d, ["division"])["files"]["division/SKILL.md"], hashlib.sha256(b"x").hexdigest())
        self.assertEqual(publish.next_tag(["approved-20261031-01", "approved-20261030-05"], "20261031"), "approved-20261031-02")
        self.assertEqual(publish.next_tag([], "20261031"), "approved-20261031-01")
    def test_plan_marks_pending(self):
        p = {s["step"]: s["pending"] for s in publish.plan(".", ["division"], None, "approved-20261031-01")}
        self.assertIn("SI-03 ②", p["⑤"]); self.assertIn("SI-03 ③", p["⑦"]); self.assertIn("SI-03 ①", p["②"])

def setup_platform(test, content=b"x"):
    d = tmpdir(test); plat = os.path.join(d, "plat"); aud = os.path.join(d, "aud")
    write(os.path.join(plat, "division", "SKILL.md"), content.decode()); os.makedirs(os.path.join(plat, "task-lifecycle"))
    audit.set_baseline(aud, "approved-20261031-01", SHA)
    man = json.dumps({"files": {"division/SKILL.md": hashlib.sha256(b"x").hexdigest()}})
    return plat, aud, man

class Quick(unittest.TestCase):
    def test_pass(self):
        plat, aud, man = setup_platform(self)
        g = FakeGit({"approved-20261031-01": SHA}, {"approved-20261031-01:.publish-manifest.json": man})
        self.assertEqual(quickcheck.run(aud, plat, ["division"], g)["exit"], 0)
    def test_detect_platform_change(self):
        plat, aud, man = setup_platform(self, b"y")
        g = FakeGit({"approved-20261031-01": SHA}, {"approved-20261031-01:.publish-manifest.json": man})
        r = quickcheck.run(aud, plat, ["division"], g); self.assertEqual(r["exit"], 2)
    def test_tag_moved(self):
        plat, aud, man = setup_platform(self)
        g = FakeGit({"approved-20261031-01": "d" * 40}, {"approved-20261031-01:.publish-manifest.json": man})
        self.assertEqual(quickcheck.run(aud, plat, ["division"], g)["exit"], 2)
    def test_no_baseline(self):
        d = tmpdir(self); r = quickcheck.run(d, d, ["division"], FakeGit())
        self.assertEqual(r["exit"], 2); self.assertEqual(r["detected"][0]["sha256"], "deleted")  # 契约 U3：sha256 用文件值或 deleted
    def test_worktree_dirty_transitions_only(self):
        plat, aud, man = setup_platform(self)
        g = FakeGit({"approved-20261031-01": SHA}, {"approved-20261031-01:.publish-manifest.json": man})
        ev = lambda: [r for f in os.listdir(os.path.join(aud, "load-log")) for r in read_jsonl(os.path.join(aud, "load-log", f)) if r["event"] == "worktree_dirty"]
        quickcheck.run(aud, plat, ["division"], g); self.assertEqual(ev(), [])  # 首次 clean＝默认，不记
        g.status = " M x"; quickcheck.run(aud, plat, ["division"], g); quickcheck.run(aud, plat, ["division"], g)
        g.status = ""; quickcheck.run(aud, plat, ["division"], g)
        self.assertEqual([e["state"] for e in ev()], ["dirty", "clean"])
        self.assertEqual(quickcheck.run(aud, plat, ["division"], g)["exit"], 0)  # dirty 不算检出（K-1）

class Full(unittest.TestCase):
    def test_ls_remote_annotated_and_lightweight(self):
        t = f"{'1'*40}\trefs/tags/approved-20261031-01\n{'2'*40}\trefs/tags/approved-20261031-01^{{}}\n{'3'*40}\trefs/tags/approved-20261030-01\n"
        self.assertEqual(fullcheck.parse_ls_remote(t), {"approved-20261031-01": "2" * 40, "approved-20261030-01": "3" * 40})
    def test_verdicts(self):
        b = {"tag": "approved-20261031-01", "sha": "2" * 40}
        ok = f"{'1'*40}\trefs/tags/approved-20261031-01\n{'2'*40}\trefs/tags/approved-20261031-01^{{}}\n"
        self.assertEqual(fullcheck.remote_verdict(b, ok)["verdict"], "pass")
        self.assertEqual(fullcheck.remote_verdict(b, "")["verdict"], "mismatch")
        self.assertEqual(fullcheck.remote_verdict(None, "")["verdict"], "skip")
        self.assertEqual(fullcheck.remote_verdict(b, None)["verdict"], "unreachable")
        newer = ok + f"{'9'*40}\trefs/tags/approved-20261101-01\n"
        self.assertEqual(fullcheck.remote_verdict(b, newer)["verdict"], "mismatch")
    def test_scope(self):
        inside, outside = fullcheck.scope(["division", "role-a", "drill-x", "task-lifecycle", "custom"], {"custom/SKILL.md": "x"})
        self.assertEqual(inside, ["custom", "division", "drill-x", "role-a"]); self.assertEqual(outside, ["task-lifecycle"])
    def test_run(self):
        plat, aud, man = setup_platform(self)
        ls = f"{SHA}\trefs/tags/approved-20261031-01\n"
        g = FakeGit({"approved-20261031-01": SHA}, {"approved-20261031-01:.publish-manifest.json": man}, ls=ls)
        r = fullcheck.run(aud, plat, g)
        self.assertFalse(r["detected"]); self.assertEqual(r["out_of_scope"], ["task-lifecycle"])
        g.ls = None; r = fullcheck.run(aud, plat, g)
        self.assertEqual(r["remote"]["verdict"], "unreachable"); self.assertFalse(r["detected"])
        os.remove(os.path.join(plat, "division", "SKILL.md")); os.rmdir(os.path.join(plat, "division"))
        self.assertTrue(fullcheck.run(aud, plat, g)["detected"])

class Restore(unittest.TestCase):
    def test_plan(self):
        s = restore.plan(".", "approved-20261030-01", "approved-20261031-01", ["division"], ".scratch", "T")
        self.assertIn("worktree add --detach", s[0]["cmd"]); self.assertIn("恢复自 approved-20261030-01", s[3]["cmd"])
        self.assertTrue(s[-2]["cmd"].endswith("push origin approved-20261031-01")); self.assertNotIn(" main ", s[-2]["cmd"]); self.assertIn("SI-10", s[-2]["pending"])  # SI-10 选 A
        self.assertFalse(any("⓪" in x["cmd"] for x in s))  # 恢复不跑 ⓪
        self.assertIn("push origin approved-20261031-01", restore.plan(".", "a", "approved-20261031-01", [], ".s", "T", "A")[-2]["cmd"])
    def test_failure_message(self):
        self.assertEqual(restore.failure_message("a", "②", "e")["category"], "恢复失败")

if __name__ == "__main__": unittest.main()
