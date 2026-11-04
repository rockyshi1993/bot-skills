"""Codex 适配层使用 Node 内置测试；Python 主测试入口同时覆盖该套件。"""
import os, shutil, subprocess, unittest

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
NODE = shutil.which("node") or shutil.which("node.exe")


@unittest.skipUnless(NODE, "Codex 适配测试需要 Node.js 20+；仍须单独运行该测试套件")
class CodexAdapter(unittest.TestCase):
    def test_session_binding(self):
        result = subprocess.run([NODE, "--test", "tests/test_codex_binding.cjs", "tests/test_task_context.cjs", "tests/test_codex_runtime.cjs", "tests/test_routine_resources.cjs", "tests/test_routine_state.cjs", "tests/test_routine_path_links.cjs", "skills/role-oss-promotion/references/routines/routine-state.test.cjs", "skills/role-x-community/references/resources/routines-runtime.test.cjs", "skills/role-x-community/references/resources/schedule-projection.test.cjs"],
                                cwd=ROOT, capture_output=True, text=True, encoding="utf-8")
        self.assertEqual(result.returncode, 0, result.stdout + result.stderr)

