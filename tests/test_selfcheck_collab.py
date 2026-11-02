import os, sys, unittest
sys.path.insert(0, os.path.join(os.path.dirname(__file__), "..", "tools"))
import selfcheck

class CollabGaps(unittest.TestCase):
    def test_one_sided_collaboration_reported(self):
        import tempfile
        d = tempfile.mkdtemp()
        for b, txt in (("a", "提到乙"), ("b", "没提")):
            os.makedirs(os.path.join(d, f"role-{b}"))
            open(os.path.join(d, f"role-{b}", "SKILL.md"), "w", encoding="utf-8").write(txt)
        rows = [{"task_type": "a-dev", "primary": "a", "collaborators": ["b"], "status": "active"}]
        bots = {"a": {"text": "- 显示名：甲"}, "b": {"text": "- 显示名：乙"}}
        self.assertEqual(selfcheck.collab_gaps(rows, bots, d), [{"task_type": "a-dev", "role": "role-b", "missing": "甲"}])

if __name__ == "__main__":
    unittest.main()
