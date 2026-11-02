import os, subprocess, sys, unittest
ROOT = os.path.join(os.path.dirname(__file__), "..")

class SelfcheckUsage(unittest.TestCase):
    def test_no_args_prints_usage(self):
        r = subprocess.run([sys.executable, os.path.join(ROOT, "tools", "selfcheck.py")], capture_output=True, text=True)
        self.assertEqual(r.returncode, 2); self.assertIn("用法", r.stderr); self.assertNotIn("IndexError", r.stderr)

if __name__ == "__main__":
    unittest.main()
