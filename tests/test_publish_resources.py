"""Distribution must preserve attached documents, scripts and schemas."""
import hashlib
import os
import shutil
import unittest
from helpers import tmpdir, write
import publish


class ResourceDistribution(unittest.TestCase):
    def test_missing_modified_extra_and_nested_assets_are_detected(self):
        root = tmpdir(self)
        source = os.path.join(root, "source")
        installed = os.path.join(root, "installed")
        write(os.path.join(source, "role-a", "SKILL.md"), "entry")
        resource = "role-a/references/scripts/check.cjs"
        write(os.path.join(source, resource), "console.log('valid');")
        shutil.copytree(source, installed)
        self.assertEqual(publish.verify(source, installed, ["role-a"]), [])
        expected = hashlib.sha256(b"console.log('valid');").hexdigest()
        self.assertEqual(publish.manifest(installed, ["role-a"])["files"][resource], expected)
        write(os.path.join(installed, resource), "changed")
        self.assertTrue(any(x.get("file") == resource for x in publish.verify(source, installed, ["role-a"])))
        os.unlink(os.path.join(installed, resource))
        self.assertTrue(any(x["why"] == "资源缺失" for x in publish.verify(source, installed, ["role-a"])))
        write(os.path.join(installed, "role-a/references/unexpected.json"), "{}")
        self.assertTrue(any(x["why"] == "非预期资源" for x in publish.verify(source, installed, ["role-a"])))

    def test_escape_and_resource_symlinks_are_rejected(self):
        root = tmpdir(self)
        with self.assertRaises(ValueError):
            publish.skill_files(root, "../outside")
        os.makedirs(os.path.join(root, "role-a"))
        os.symlink(root, os.path.join(root, "role-a", "loop"))
        with self.assertRaises(ValueError):
            publish.skill_files(root, "role-a")
