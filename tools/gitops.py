"""git 调用的唯一出口。默认拒绝执行（AD-12）：只有设置 BOTSKILLS_GIT_ALLOWED=1 才真的跑 git，
SI-01 已授权（Rocky 2026-10-31 14:12 北京时间）：管理员在工作仓库执行时设置该开关；代码默认仍拒绝。
标签与推送另需 BOTSKILLS_TAG_ALLOWED=1（SI-03 ②）/ BOTSKILLS_PUSH_ALLOWED=1（SI-03 ③、SI-10）。
不读取、不打印凭据；ls-remote 与 push 只经 git 自己的凭据助手。"""
import os, subprocess

AUTHOR_NAME = "Rocky Shi"
AUTHOR_EMAIL = os.environ.get("BOTSKILLS_AUTHOR_EMAIL", "rocky-shi@users.noreply.local")  # AD-04；SI-02 按推荐先用占位邮箱

class NotAuthorized(RuntimeError):
    pass

def identity():
    return ["-c", f"user.name={AUTHOR_NAME}", "-c", f"user.email={AUTHOR_EMAIL}"]

def _need(flag, si):
    if os.environ.get(flag) != "1":
        raise NotAuthorized(f"未授权：需 {si}（环境变量 {flag}=1）")

def run(args, cwd, kind="read"):
    """kind: read / write（commit、worktree）/ tag / push。"""
    _need("BOTSKILLS_GIT_ALLOWED", "SI-01 或 SI-11")
    if kind == "tag" or (args and args[0] == "tag" and len(args) > 1):
        _need("BOTSKILLS_TAG_ALLOWED", "SI-03 ②")
    if kind == "push" or (args and args[0] == "push"):
        _need("BOTSKILLS_PUSH_ALLOWED", "SI-03 ③（恢复时另见 SI-10）")
    cmd = ["git"] + (identity() if kind in ("write", "tag") else []) + args
    r = subprocess.run(cmd, cwd=cwd, capture_output=True, text=True)
    if r.returncode != 0:
        raise RuntimeError(f"git {' '.join(args)} 失败: {r.stderr.strip()}")
    return r.stdout

def tag_commit(repo, tag):
    return run(["rev-parse", f"{tag}^{{commit}}"], repo).strip()

def show(repo, rev_path):
    return run(["show", rev_path], repo)

def status_porcelain(repo):
    return run(["status", "--porcelain"], repo)

def ls_remote_tags(repo):
    return run(["ls-remote", "--tags", "origin", "approved-*"], repo)

def log_range(repo, base):
    rng = [f"{base}..HEAD"] if base else ["HEAD"]
    return run(["log", "--format=%H%x1f%an%x1f%ae%x1f%B%x1e"] + rng, repo)

def diff_names(repo, base):
    if not base:
        base = run(["hash-object", "-t", "tree", "/dev/null"], repo).strip()  # V-09 首发对空树
    return run(["diff", "--name-status", base, "HEAD"], repo)
