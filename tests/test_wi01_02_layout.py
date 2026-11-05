import glob, os, re, subprocess, sys, unittest
from helpers import ROOT

class Layout(unittest.TestCase):
    def test_dirs(self):
        for p in ("skills/division/SKILL.md", "tools", "tests", "ops", "ops/commit-template.txt", ".gitignore"):
            self.assertTrue(os.path.exists(os.path.join(ROOT, p)), p)
        with open(os.path.join(ROOT, ".gitignore"), encoding="utf-8") as f:
            self.assertIn(".scratch/", f.read())
        self.assertTrue(glob.glob(os.path.join(ROOT, "skills", "role-*", "SKILL.md")))
        self.assertFalse(os.path.exists(os.path.join(ROOT, "skills", "role-drill")))  # C14：演练文件不在技能根
    def test_no_audit_data_in_repo(self):  # 第 48 条
        for k in ("load-log", "outcome", "proposals", "weekly", "routine-runs.jsonl", "baseline.json"):
            self.assertFalse(os.path.exists(os.path.join(ROOT, k)), k)
    def test_no_forbidden_refs(self):
        for p in glob.glob(os.path.join(ROOT, "tools", "*.py")):
            with open(p, encoding="utf-8") as f:
                t = f.read()
            self.assertNotRegex(t, r"['\"]/tmp", p); self.assertNotIn(".config/gh", t)
            self.assertNotRegex(t, r"subprocess\.(run|Popen|call)", p) if not p.endswith("gitops.py") else None
    def test_descriptions(self):
        for p in [os.path.join(ROOT, "skills", "division", "SKILL.md")] + glob.glob(os.path.join(ROOT, "skills", "role-*", "SKILL.md")):
            with open(p, encoding="utf-8") as f:
                m = re.search(r"^description:\s*(\S.*)$", f.read(), re.M)
            self.assertTrue(m and len(m.group(1)) > 5, p)

class Cli(unittest.TestCase):
    def run_(self, *a):
        return subprocess.run([sys.executable] + list(a), capture_output=True, text=True, cwd=ROOT)
    def test_validate_cli(self):
        r = self.run_("tools/validate.py", "division", "skills/division/SKILL.md"); self.assertEqual(r.returncode, 0, r.stdout + r.stderr)
        for p in glob.glob(os.path.join(ROOT, "skills", "role-*", "SKILL.md")):
            self.assertEqual(self.run_("tools/validate.py", "role", p).returncode, 0)
    def test_selfcheck_cli(self):
        self.assertEqual(self.run_("tools/selfcheck.py", "skills/division/SKILL.md", "skills").returncode, 0)
    def test_publish_plan_cli(self):
        r = self.run_("tools/publish.py", "plan", "--new-tag", "approved-20261031-01", "division"); self.assertIn("SI-03", r.stdout)

if __name__ == "__main__": unittest.main()
