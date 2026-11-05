import datetime as dt, json, os, sys, tempfile, shutil
HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(HERE)
sys.path.insert(0, os.path.join(ROOT, "tools"))
from common import ET
STAGING_TMP = os.path.join(ROOT, ".scratch", "tmp")  # 建仓后改在工作仓库 .scratch/（SI-11 选 B）
FIX_SRC = os.path.join(HERE, "fixtures")  # 占位样例（原 AD-11 草稿），只供测试；文件名 SKILL.fixture.md，避免宿主当技能扫到
os.makedirs(STAGING_TMP, exist_ok=True)

def _materialize_fixtures():
    """把样例复制到 .scratch，并把 SKILL.fixture.md 还原为 SKILL.md，工具按原文件名读取，测试语义不变。"""
    dst = tempfile.mkdtemp(prefix="fixtures-", dir=STAGING_TMP)
    import atexit; atexit.register(shutil.rmtree, dst, True)
    shutil.copytree(FIX_SRC, dst, dirs_exist_ok=True)
    for d, _, fs in os.walk(dst):
        for f in fs:
            if f == "SKILL.fixture.md":
                os.rename(os.path.join(d, f), os.path.join(d, "SKILL.md"))
    return dst

FIX = _materialize_fixtures()
tempfile.tempdir = STAGING_TMP  # 不用 /tmp

def T(*a):
    return dt.datetime(*a, tzinfo=ET)

def tmpdir(test):
    d = tempfile.mkdtemp(dir=STAGING_TMP)
    test.addCleanup(shutil.rmtree, d, True)
    return d

def write(p, text):
    os.makedirs(os.path.dirname(p), exist_ok=True)
    with open(p, "w", encoding="utf-8") as f:
        f.write(text)

class FakeGit:
    """不调用 git 的替身；只用于纯逻辑测试。"""
    def __init__(self, tags=None, files=None, status="", ls=None, diff=""):
        self.tags, self.files, self.status, self.ls, self.diff = tags or {}, files or {}, status, ls, diff
    def tag_commit(self, t):
        if t not in self.tags: raise RuntimeError("no tag")
        return self.tags[t]
    def show(self, rp): return self.files[rp]
    def status_porcelain(self): return self.status
    def ls_remote_tags(self):
        if self.ls is None: raise RuntimeError("unreachable")
        return self.ls
    def diff_names(self, base): return self.diff
