"""WI-07：每周全检＋远端核对（E2）。纯判定函数可测；git 经注入对象。"""
import fnmatch, json, os, sys
sys.path.insert(0, os.path.dirname(__file__))
import audit
from quickcheck import sha_file

SCOPE_PATTERNS = ["division", "role-*", "drill*"]

def scope(platform_dirs, manifest_files):
    """3.2：清单列出的目录＋名字匹配 division、role-*、drill* 的目录；其余列「范围外」。"""
    listed = {k.split("/")[0] for k in manifest_files}
    inside, outside = [], []
    for d in sorted(platform_dirs):
        (inside if d in listed or any(fnmatch.fnmatch(d, p) for p in SCOPE_PATTERNS) else outside).append(d)
    return inside, outside

def parse_ls_remote(text):
    """V-08：有 refs/tags/<t>^{} 取它（附注标签解引用），否则取 refs/tags/<t>（轻量标签）。"""
    plain, peeled = {}, {}
    for line in text.splitlines():
        if not line.strip():
            continue
        sha, ref = line.split()
        if not ref.startswith("refs/tags/"):
            continue
        name = ref[len("refs/tags/"):]
        if name.endswith("^{}"):
            peeled[name[:-3]] = sha
        else:
            plain[name] = sha
    return {t: peeled.get(t, s) for t, s in plain.items()} | {t: s for t, s in peeled.items() if t not in plain}

def remote_verdict(baseline, ls_text):
    """A03-E2 判定表。返回 pass / mismatch / skip / unreachable。"""
    if ls_text is None:
        return {"verdict": "unreachable"}
    tags = parse_ls_remote(ls_text)
    if not tags:
        return {"verdict": "mismatch" if baseline else "skip", "remote": None}
    latest = sorted(tags)[-1]
    r = {"remote": {"tag": latest, "sha": tags[latest]}}
    if not baseline:
        r["verdict"] = "mismatch"; return r
    r["verdict"] = "pass" if (latest == baseline["tag"] and tags[latest] == baseline["sha"]) else "mismatch"
    return r

def run(audit_root, platform_root, git):
    out = {}
    try:
        b = audit.read_baseline(audit_root)
    except Exception as e:
        return {"error": f"读基线失败: {e}", "verdict": "detected"}
    out["local_tag_ok"] = git.tag_commit(b["tag"]) == b["sha"]
    man = json.loads(git.show(f"{b['tag']}:.publish-manifest.json"))["files"]
    dirs = [d for d in os.listdir(platform_root) if os.path.isdir(os.path.join(platform_root, d))]
    inside, outside = scope(dirs, man)
    out["out_of_scope"] = outside
    out["platform_diff"] = []
    for d in inside:
        k = f"{d}/SKILL.md"; cur = sha_file(os.path.join(platform_root, k))
        if man.get(k) != cur:
            out["platform_diff"].append({"file": k, "sha256": cur, "expected": man.get(k)})
    for k in man:
        if k.split("/")[0] not in dirs:
            out["platform_diff"].append({"file": k, "sha256": "deleted", "expected": man[k]})
    out["worktree_status"] = git.status_porcelain()
    out["diff_since_baseline"] = git.diff_names(b["tag"])
    try:
        ls = git.ls_remote_tags()
    except Exception:
        ls = None
    out["remote"] = remote_verdict(b, ls)
    out["detected"] = (not out["local_tag_ok"]) or bool(out["platform_diff"]) or out["remote"]["verdict"] == "mismatch"
    return out
