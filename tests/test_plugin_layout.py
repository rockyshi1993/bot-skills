import glob, json, os, re, unittest
ROOT = os.path.join(os.path.dirname(__file__), "..")

def j(p):
    with open(os.path.join(ROOT, p), encoding="utf-8") as f:
        return json.load(f)

class PluginLayout(unittest.TestCase):
    def test_manifests_match_latest_changelog_version(self):
        with open(os.path.join(ROOT, "CHANGELOG.md"), encoding="utf-8") as f:
            changelog = f.read()
        # 顶部版本代表当前仓库内容；“待发布”只描述发布状态。
        latest = re.search(r"^## (\d+\.\d+\.\d+)(?=\s|$)", changelog, re.M)
        self.assertIsNotNone(latest, "CHANGELOG 缺少版本标题")
        for path in ("plugin.json", ".cursor-plugin/plugin.json"):
            with self.subTest(manifest=path):
                self.assertEqual(j(path)["version"], latest.group(1),
                                 f"{path} 必须与 CHANGELOG 顶部版本一致（含待发布版本）")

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
            directory = os.path.join(ROOT, "skills", d)
            self.assertTrue(os.path.isfile(os.path.join(directory, "SKILL.md")), d)
            self.assertTrue(set(os.listdir(directory)) <= {"SKILL.md", "references"}, d)
        self.assertFalse(os.path.exists(os.path.join(ROOT, "skills", "role-drill")))
        self.assertFalse(os.path.exists(os.path.join(ROOT, "roles")))
        self.assertFalse(os.path.exists(os.path.join(ROOT, "shared")))

    def test_publish_manifest_inventory_is_version_scoped(self):
        # The installed receipt is immutable when newer source adds resources.
        manifest = j(".publish-manifest.json")
        files = manifest["files"]
        base = os.path.join(ROOT, "skills")
        have = []
        for directory, dirs, names in os.walk(base):
            dirs[:] = [name for name in dirs if name != "__pycache__"]
            have.extend(os.path.relpath(os.path.join(directory, name), base).replace(os.sep, "/")
                        for name in names if not name.endswith(".pyc"))
        have.sort()
        installed = tuple(map(int, manifest["version"].split(".")))
        source = tuple(map(int, j("plugin.json")["version"].split(".")))
        self.assertLessEqual(installed, source, "Installed receipt cannot claim a future source release")
        if installed == source:
            self.assertEqual(sorted(files), have)
        else:
            self.assertTrue(set(files).issubset(have), "Retained installed resources must remain addressable")
        for file, digest in files.items():
            self.assertNotIn("..", file.split("/"))
            self.assertRegex(digest, r"^[a-f0-9]{64}$")

if __name__ == "__main__":
    unittest.main()


class NoStraySkillFiles(unittest.TestCase):
    def test_no_skill_md_outside_skills(self):
        stray = []
        for d, dirs, fs in os.walk(ROOT):
            dirs[:] = [x for x in dirs if x not in (".git", ".scratch")]
            rel = os.path.relpath(d, ROOT)
            if "SKILL.md" in fs and not (rel == "skills" or rel.startswith("skills" + os.sep)):
                stray.append(os.path.join(rel, "SKILL.md"))
        self.assertEqual(stray, [], "skills/ 之外不得有 SKILL.md（宿主安装会把它当技能扫到）")
