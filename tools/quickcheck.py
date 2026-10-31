"""WI-06：加载前快检（K-1）。检出只看平台目录与基线标签里的清单；git status 只按 E3 记 worktree_dirty。
git 操作经注入的 Git 对象，测试用假对象；真实 git 待 SI-01/SI-11、标签待 SI-03 ②。
退出码：0 通过；2 检出（含读基线失败）。"""
import hashlib, json, os, sys
sys.path.insert(0, os.path.dirname(__file__))
import audit
from common import read_jsonl
import glob

def sha_file(p):
    try:
        with open(p, "rb") as f:
            return hashlib.sha256(f.read()).hexdigest()
    except FileNotFoundError:
        return "deleted"

def last_worktree_state(root):
    for p in sorted(glob.glob(os.path.join(root, "load-log", "*.jsonl")), reverse=True):
        for r in reversed(read_jsonl(p)):
            if r.get("event") == "worktree_dirty":
                return r["state"]
    return "clean"  # E3：找不到按 clean

def run(audit_root, platform_root, slugs, git, task_id="none"):
    res = {"detected": [], "exit": 0}
    try:
        b = audit.read_baseline(audit_root)
        if git.tag_commit(b["tag"]) != b["sha"]:
            raise ValueError(f"标签 {b['tag']} 指向与 baseline.json 不一致")
        man = json.loads(git.show(f"{b['tag']}:.publish-manifest.json"))["files"]
    except Exception as e:
        res["exit"] = 2; res["detected"].append({"file": "baseline.json", "sha256": sha_file(os.path.join(audit_root, "baseline.json")),
                                "reason": f"读基线失败: {e}"})
        return res
    for s in slugs:
        k = f"{s}/SKILL.md"; cur = sha_file(os.path.join(platform_root, k))
        if k not in man:
            res["detected"].append({"file": k, "sha256": cur, "reason": "清单里没有此技能"})
        elif cur != man[k]:
            res["detected"].append({"file": k, "sha256": cur, "reason": "平台文件与清单不同"})
    if res["detected"]:
        res["exit"] = 2
    # E3：只在状态变化时记一条
    try:
        state = "dirty" if git.status_porcelain().strip() else "clean"
        if state != last_worktree_state(audit_root):
            audit.append_u3(audit_root, {"task_id": task_id, "event": "worktree_dirty", "state": state})
        res["worktree"] = state
    except Exception as e:
        res["worktree"] = f"unknown: {e}"
    return res

class RealGit:
    def __init__(self, repo):
        import gitops; self.g, self.repo = gitops, repo
    def tag_commit(self, t): return self.g.tag_commit(self.repo, t)
    def show(self, rp): return self.g.show(self.repo, rp)
    def status_porcelain(self): return self.g.status_porcelain(self.repo)
    def ls_remote_tags(self): return self.g.ls_remote_tags(self.repo)
    def diff_names(self, base): return self.g.diff_names(self.repo, base)

if __name__ == "__main__":
    import argparse
    ap = argparse.ArgumentParser()
    ap.add_argument("--audit-root", required=True); ap.add_argument("--platform-root", required=True)
    ap.add_argument("--repo", required=True); ap.add_argument("slugs", nargs="+")
    a = ap.parse_args()
    r = run(a.audit_root, a.platform_root, a.slugs, RealGit(a.repo))
    print(json.dumps(r, ensure_ascii=False)); sys.exit(r["exit"])
