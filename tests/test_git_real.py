"""SI-11 选 B：真实 git 用例，在工作仓库被忽略的 .scratch/ 下的一次性仓库里运行（不建过程目录测试仓库）。
只在 BOTSKILLS_GIT_ALLOWED=1 时运行；测试标签另需 BOTSKILLS_TAG_ALLOWED=1（SI-03 ②，仅限 .scratch/ 内测试仓库）。
不推送到任何真实远端：远端用 .scratch/ 里的 bare 仓库，在 bare 一侧 git fetch 构造（V-13）。"""
import json, os, shutil, subprocess, tempfile, unittest
from helpers import ROOT, tmpdir, write
import gitops, publish, quickcheck, fullcheck, restore, audit

GIT = os.environ.get("BOTSKILLS_GIT_ALLOWED") == "1"
TAG = os.environ.get("BOTSKILLS_TAG_ALLOWED") == "1"
MSG = "初始\n\n文件: division/SKILL.md\n原因: 测试\n依据: 测试\n要求人: Rocky\n"

def sh(args, cwd):
    return subprocess.run(["git"] + args, cwd=cwd, check=True, capture_output=True, text=True).stdout

def new_repo(t):
    d = tmpdir(t); r = os.path.join(d, "repo"); os.makedirs(r)
    gitops.run(["init", "-q", "-b", "main"], r)
    write(os.path.join(r, "division", "SKILL.md"), "v1\n")
    gitops.run(["add", "-A"], r); gitops.run(["commit", "-q", "-m", MSG], r, "write")
    return d, r

@unittest.skipUnless(GIT, "需 BOTSKILLS_GIT_ALLOWED=1（SI-01/SI-11）")
class RealGit(unittest.TestCase):
    def test_n1_work_repo_first_commit_author(self):  # N1
        first = gitops.run(["rev-list", "--max-parents=0", "HEAD"], ROOT).split()[0]
        self.assertEqual(gitops.run(["log", "-1", "--format=%an", first], ROOT).strip(), "Rocky Shi")
    def test_n2_identity_log_diff_step0(self):  # N2
        d, r = new_repo(self)
        cs = publish.parse_log(gitops.log_range(r, None))
        self.assertEqual((cs[0]["author"], cs[0]["email"]), ("Rocky Shi", gitops.AUTHOR_EMAIL))
        self.assertTrue(publish.step0(cs)[0])
        self.assertIn("A\tdivision/SKILL.md", gitops.diff_names(r, None))  # 空树 diff（V-09）
        write(os.path.join(r, "x.txt"), "x"); gitops.run(["add", "x.txt"], r); gitops.run(["commit", "-q", "-m", "坏说明"], r, "write")
        base = cs[0]["sha"]; ok, bad = publish.step0(publish.parse_log(gitops.log_range(r, base)))
        self.assertFalse(ok); self.assertEqual(publish.step0_failure_message(bad, gitops.diff_names(r, base))["category"], "发布前复核未通过")
    def test_gate_still_refuses_push_without_flag(self):
        if os.environ.get("BOTSKILLS_PUSH_ALLOWED") == "1": self.skipTest("push flag set")
        with self.assertRaises(gitops.NotAuthorized): gitops.run(["push", "origin", "main"], ROOT)

@unittest.skipUnless(GIT and TAG, "需 BOTSKILLS_GIT_ALLOWED=1 与 BOTSKILLS_TAG_ALLOWED=1")
class RealTags(unittest.TestCase):
    def setUp(self):
        self.d, self.r = new_repo(self)
        self.plat = os.path.join(self.d, "plat"); write(os.path.join(self.plat, "division", "SKILL.md"), "plat-v1\n")
        write(os.path.join(self.r, ".publish-manifest.json"), json.dumps(publish.manifest(self.plat, ["division"])))
        gitops.run(["add", ".publish-manifest.json"], self.r); gitops.run(["commit", "-q", "-m", MSG], self.r, "write")
        self.c2 = gitops.run(["rev-parse", "HEAD"], self.r).strip()
        self.tag = "approved-20261031-01"
        gitops.run(["tag", "-a", self.tag, "-m", "t", self.c2], self.r, "tag")
        self.aud = os.path.join(self.d, "audit"); audit.set_baseline(self.aud, self.tag, self.c2)
    def test_n3_annotated_tag_quickcheck(self):  # N3
        self.assertNotEqual(gitops.run(["rev-parse", self.tag], self.r).strip(), self.c2)  # 附注标签对象
        g = quickcheck.RealGit(self.r); self.assertEqual(g.tag_commit(self.tag), self.c2)
        self.assertEqual(quickcheck.run(self.aud, self.plat, ["division"], g)["exit"], 0)
        write(os.path.join(self.plat, "division", "SKILL.md"), "tampered\n")
        self.assertEqual(quickcheck.run(self.aud, self.plat, ["division"], g)["exit"], 2)
    def test_n4_bare_ls_remote(self):  # N4：附注、轻量各一
        bare = os.path.join(self.d, "remote.git"); sh(["init", "-q", "--bare", bare], self.d)
        gitops.run(["tag", "approved-20261030-01", "HEAD~1"], self.r, "tag")  # 轻量
        sh(["fetch", "-q", self.r, "+refs/tags/*:refs/tags/*"], bare)
        sh(["remote", "add", "origin", bare], self.r)
        tags = fullcheck.parse_ls_remote(gitops.ls_remote_tags(self.r))
        self.assertEqual(tags[self.tag], self.c2)
        self.assertEqual(tags["approved-20261030-01"], gitops.run(["rev-parse", "HEAD~1"], self.r).strip())
        res = fullcheck.run(self.aud, self.plat, quickcheck.RealGit(self.r))
        self.assertEqual(res["remote"]["verdict"], "pass"); self.assertFalse(res["detected"])
    def test_n5_detached_worktree_restore(self):  # N5
        write(os.path.join(self.r, "division", "SKILL.md"), "suspect\n"); gitops.run(["commit", "-qam", MSG], self.r, "write")
        write(os.path.join(self.r, "dirty.txt"), "uncommitted")
        head0 = gitops.run(["rev-parse", "HEAD"], self.r).strip()
        wt = os.path.join(self.d, "restore-T")
        gitops.run(["worktree", "add", "-q", "--detach", wt, self.tag], self.r)
        write(os.path.join(wt, ".publish-manifest.json"), json.dumps(publish.manifest(self.plat, ["division"])))
        gitops.run(["add", ".publish-manifest.json"], wt); gitops.run(["commit", "-q", "--allow-empty", "-m", MSG], wt, "write")
        self.assertEqual(gitops.run(["rev-parse", "HEAD^"], wt).strip(), self.c2)  # 父＝旧标签提交
        gitops.run(["tag", "-a", "approved-20261031-02", "-m", "恢复"], wt, "tag")
        gitops.run(["worktree", "remove", "--force", wt], self.r)
        self.assertFalse(os.path.exists(wt))
        self.assertEqual(gitops.run(["rev-parse", "HEAD"], self.r).strip(), head0)
        self.assertTrue(os.path.exists(os.path.join(self.r, "dirty.txt")))
        self.assertTrue(restore.plan(self.r, self.tag, "approved-20261031-02", ["division"], self.d, "T")[-2]["cmd"].endswith("push origin approved-20261031-02"))
