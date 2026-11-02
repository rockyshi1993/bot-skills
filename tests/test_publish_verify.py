import os, sys, tempfile, unittest
sys.path.insert(0, os.path.join(os.path.dirname(__file__), "..", "tools"))
import publish

def w(p, s):
    os.makedirs(os.path.dirname(p), exist_ok=True)
    with open(p, "w", encoding="utf-8") as f: f.write(s)

class VerifyBody(unittest.TestCase):
    def test_frontmatter_ignored_body_compared(self):
        d = tempfile.mkdtemp(); body = "<!-- bot-skills-meta\nname: x\n-->\n# x\n"
        w(os.path.join(d, "repo", "x", "SKILL.md"), "---\nname: x\nversion: 1\n---\n" + body)
        w(os.path.join(d, "plat", "x", "SKILL.md"), "---\nname: x\ndescription: >-\n  y\n---\n" + body)
        self.assertEqual(publish.verify(os.path.join(d, "repo"), os.path.join(d, "plat"), ["x"]), [])
        w(os.path.join(d, "plat", "x", "SKILL.md"), "---\nname: x\n---\n" + body + "extra\n")
        self.assertEqual(publish.verify(os.path.join(d, "repo"), os.path.join(d, "plat"), ["x"])[0]["why"], "正文不一致")
        self.assertEqual(publish.verify(os.path.join(d, "repo"), os.path.join(d, "plat"), ["y"])[0]["why"], "未发布")

if __name__ == "__main__":
    unittest.main()
