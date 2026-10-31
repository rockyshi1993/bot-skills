import glob, json, os, unittest
ROOT = os.path.join(os.path.dirname(__file__), "..")

def j(p):
    return json.load(open(os.path.join(ROOT, p), encoding="utf-8"))

class PluginLayout(unittest.TestCase):
    def test_changelog_has_version(self):
        self.assertIn("## " + j("plugin.json")["version"], open(os.path.join(ROOT, "CHANGELOG.md"), encoding="utf-8").read())

    def test_manifests_agree(self):
        c, g, m = j(".cursor-plugin/plugin.json"), j("plugin.json"), j(".agents/plugins/marketplace.json")
        self.assertEqual(c["name"], "bot-skills"); self.assertEqual(g["name"], "bot-skills")
        self.assertEqual(c["version"], g["version"])
        self.assertEqual(c["skills"], "./skills/")
        self.assertIn("com.openai", g["extensions"])
        self.assertEqual([p["name"] for p in m["plugins"]], ["bot-skills"])
        self.assertEqual(m["plugins"][0]["source"], {"source": "local", "path": "./"})
        self.assertEqual(m["name"], "bot-skills-local")
        self.assertEqual(g["skills"], "./skills/")
        self.assertEqual(c["license"], "UNLICENSED"); self.assertEqual(g["license"], "UNLICENSED")
        ui = g["extensions"]["com.openai"]["interface"]
        for k in ("displayName", "shortDescription", "longDescription", "developerName", "category", "capabilities", "defaultPrompt"):
            self.assertIn(k, ui)
        for v in (c["skills"], g["skills"]):
            self.assertFalse(v.startswith("/") or ".." in v)

    def test_skills_root_only_skills(self):
        for d in os.listdir(os.path.join(ROOT, "skills")):
            self.assertEqual(os.listdir(os.path.join(ROOT, "skills", d)), ["SKILL.md"], d)
        self.assertFalse(os.path.exists(os.path.join(ROOT, "skills", "role-drill")))
        self.assertFalse(os.path.exists(os.path.join(ROOT, "roles")))
        self.assertFalse(os.path.exists(os.path.join(ROOT, "shared")))

    def test_publish_manifest_covers_skills(self):
        # .publish-manifest.json 记录的是平台副本的 sha（平台会规整 frontmatter），这里只核对技能清单一致
        files = j(".publish-manifest.json")["files"]
        have = sorted(os.path.basename(os.path.dirname(p)) + "/SKILL.md" for p in glob.glob(os.path.join(ROOT, "skills", "*", "SKILL.md")))
        self.assertEqual(sorted(files), have)

if __name__ == "__main__":
    unittest.main()
