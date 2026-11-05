"""F11：skills/*/SKILL.md frontmatter 严格 YAML 可解析、无重复键、name 等于目录名。"""
import glob, os, re, sys, unittest
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
sys.path.insert(0, os.path.join(ROOT, "tools"))
from common import parse_frontmatter
FM = re.compile(r"\A---\n(.*?)\n---\n", re.S)
try:
    import yaml
except ImportError:
    yaml = None

def _top_keys(block):
    return [l.split(":", 1)[0].strip() for l in block.splitlines()
            if l.strip() and not l[0].isspace() and not l.lstrip().startswith("#")]

class StrictFrontmatter(unittest.TestCase):
    def files(self):
        fs = sorted(glob.glob(os.path.join(ROOT, "skills", "*", "SKILL.md")))
        self.assertTrue(fs)
        return fs

    def test_no_duplicate_keys_and_name_matches_dir(self):
        for f in self.files():
            with open(f, encoding="utf-8") as source:
                text = source.read()
            m = FM.match(text)
            self.assertIsNotNone(m, f)
            keys = _top_keys(m.group(1))
            self.assertEqual(len(keys), len(set(keys)), f"{f} 重复键")
            self.assertEqual(keys.count("name"), 1, f)
            if yaml is not None:
                class L(yaml.SafeLoader): pass
                def ctor(loader, node, deep=False):
                    ks = [loader.construct_object(k, deep=deep) for k, _ in node.value]
                    if len(ks) != len(set(ks)):
                        raise ValueError(f"{f} 重复键")
                    return loader.construct_mapping(node, deep)
                L.add_constructor(yaml.resolver.BaseResolver.DEFAULT_MAPPING_TAG, ctor)
                data = yaml.load(m.group(1), Loader=L)
                self.assertIsInstance(data, dict)
                self.assertEqual(data["name"], os.path.basename(os.path.dirname(f)))
            fm, _ = parse_frontmatter(text)
            self.assertEqual(fm["name"], os.path.basename(os.path.dirname(f)))

    def test_parser_rejects_duplicates(self):
        with self.assertRaises(ValueError):
            parse_frontmatter("---\nname: a\nname: a\n---\nbody\n")

if __name__ == "__main__":
    unittest.main()
