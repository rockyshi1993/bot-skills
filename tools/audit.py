"""WI-04：审计库。append（U3/U4/U8）、cleanup（90 天按行；U8 留最近成功；关闭提议）、
set-baseline（baseline.json 覆盖写＋U3 baseline_set）、trash-list（Drive 回收清单，只输出不执行，SI-05）。
审计根由 --root 给出；正式根 /workspace/bot-skills-audit 在卡片 ③ 内，但本阶段测试只用 staging/testdata。"""
import argparse, datetime as dt, glob, json, os, re, sys
sys.path.insert(0, os.path.dirname(__file__))
from common import (ET, RETENTION_DAYS, atomic_write, iso, locked_append, now, parse_ts, read_jsonl, open_locked_append)
import fcntl

U3_EVENTS = {"load", "skip_emergency", "emergency_backfill", "skill_invalid", "change_detected", "change_resolved",
             "routing_conflict", "standing_conflict", "routing_invalid", "no_primary", "routing_update",
             "routine_overdue", "drill", "baseline_set", "worktree_dirty"}
REASON_REQUIRED = {"routing_conflict", "standing_conflict", "change_detected", "routing_update", "no_primary"}
U4_RESULTS = {"success", "failed", "handed_off", "paused"}
U8_ITEMS = ["audit_summary", "self_check", "drill", "git_full_check", "standing_compare", "drive_sync"]

def month_file(root, kind, t):
    return os.path.join(root, kind, t.strftime("%Y-%m") + ".jsonl")

def check_u3(r):
    if r.get("event") not in U3_EVENTS: raise ValueError(f"未知事件 {r.get('event')}")
    if not r.get("task_id"): raise ValueError("task_id 不得为空（无任务写 none）")
    if r["event"] == "load" and (not r.get("primary") or not r.get("loaded")):
        raise ValueError("load 须有 primary、loaded")
    if r["event"] in ("change_detected", "change_resolved") and (not r.get("file") or not r.get("sha256")):
        raise ValueError("change_* 须有 file、sha256")
    if r["event"] in REASON_REQUIRED and not r.get("reason"): raise ValueError(f"{r['event']} 须有 reason")
    if r["event"] == "worktree_dirty" and r.get("state") not in ("dirty", "clean"): raise ValueError("worktree_dirty 须有 state")
    if not isinstance(r.get("notified_rocky"), bool): raise ValueError("notified_rocky 须为布尔")

def check_u4(r):
    for k in ("task_id", "task_type", "primary", "result"):
        if not r.get(k): raise ValueError(f"U4 缺 {k}")
    if r["result"] not in U4_RESULTS: raise ValueError(f"result 非法 {r['result']}")
    if r["result"] == "handed_off" and not r.get("handed_to"): raise ValueError("handed_off 须有 handed_to")
    if not isinstance(r.get("unmatched", False), bool): raise ValueError("unmatched 须为布尔")
    if r.get("unmatched") and r["primary"] != "none": raise ValueError("unmatched 时 primary 写 none")

def append_u3(root, fields, clock=now):
    fields = dict(fields); fields.setdefault("notified_rocky", False)
    check_u3(dict(fields, ts="x"))
    return locked_append(month_file(root, "load-log", clock()), lambda ts: {"ts": ts, **fields}, clock)

def append_u4(root, fields, clock=now):
    fields = dict(fields); fields.setdefault("unmatched", False)
    check_u4(fields)
    return locked_append(month_file(root, "outcome", clock()), lambda ts: {"ts": ts, **fields}, clock)

def append_u8(root, rec):
    for k in ("ts_start", "ts_end", "trigger", "items", "success"):
        if k not in rec: raise ValueError(f"U8 缺 {k}")
    if rec["trigger"] not in ("weekly", "overdue_rerun"): raise ValueError("trigger 非法")
    path = os.path.join(root, "routine-runs.jsonl")
    os.makedirs(root, exist_ok=True)
    fd = open_locked_append(path)
    try:
        os.write(fd, (json.dumps(rec, ensure_ascii=False) + "\n").encode())
    finally:
        fcntl.flock(fd, fcntl.LOCK_UN); os.close(fd)
    return rec

def _rewrite_locked(path, keep_fn):
    fd = os.open(path, os.O_RDWR)
    try:
        fcntl.flock(fd, fcntl.LOCK_EX)
        rows = read_jsonl(path)
        keep = [r for r in rows if keep_fn(r, rows)]
        atomic_write(path, "".join(json.dumps(r, ensure_ascii=False) + "\n" for r in keep))
        return len(rows) - len(keep)
    finally:
        fcntl.flock(fd, fcntl.LOCK_UN); os.close(fd)

def cleanup(root, at=None):
    at = at or now(); cut = at - dt.timedelta(days=RETENTION_DAYS); removed = {}
    cur = at.strftime("%Y-%m") + ".jsonl"
    for kind in ("load-log", "outcome"):
        for p in sorted(glob.glob(os.path.join(root, kind, "*.jsonl"))):
            if os.path.basename(p) == cur:
                continue  # v6 2.4：清理只处理非当月文件，避免与追加者争用被替换的 inode
            removed[p] = _rewrite_locked(p, lambda r, _: parse_ts(r["ts"]) >= cut)
            if os.path.getsize(p) == 0: os.remove(p)
    u8 = os.path.join(root, "routine-runs.jsonl")
    if os.path.exists(u8):
        memo = {}
        def k(r, rows):
            if "last" not in memo:
                oks = [x for x in rows if x.get("success") is True]
                memo["last"] = oks[-1] if oks else None
            if r is memo["last"]:
                return True  # C5：最近一次成功不清理
            return parse_ts(r["ts_start"]) >= cut
        removed[u8] = _rewrite_locked(u8, k)
    closed = closed_proposals(root, at)
    for p in closed: os.remove(p)
    removed["proposals"] = [os.path.basename(p) for p in closed]
    return removed

PROP_STATE = re.compile(r"^-?\s*状态[:：]\s*(proposed|accepted|rejected|deferred)", re.M)
PROP_DATE = re.compile(r"^-?\s*状态变更日期[:：]\s*(\d{4}-\d{2}-\d{2})", re.M)

def closed_proposals(root, at):
    out = []
    for p in sorted(glob.glob(os.path.join(root, "proposals", "*.md"))):
        with open(p, encoding="utf-8") as f:
            t = f.read()
        s, d = PROP_STATE.search(t), PROP_DATE.search(t)
        if s and s.group(1) in ("accepted", "rejected") and d:  # 第 47 条：deferred 不算关闭
            if (at.date() - dt.date.fromisoformat(d.group(1))).days > RETENTION_DAYS:  # C17
                out.append(p)
    return out

def set_baseline(root, tag, sha, clock=now):
    if not re.fullmatch(r"approved-\d{8}-\d{2}", tag): raise ValueError(f"标签名格式不对: {tag}")
    if not re.fullmatch(r"[0-9a-f]{40}", sha): raise ValueError("sha 须为 40 位十六进制")
    t = iso(clock())
    atomic_write(os.path.join(root, "baseline.json"), json.dumps({"tag": tag, "sha": sha, "ts": t}, ensure_ascii=False, indent=1) + "\n")
    append_u3(root, {"task_id": "none", "event": "baseline_set", "reason": f"{tag} {sha}"}, clock)
    return {"tag": tag, "sha": sha, "ts": t}

def read_baseline(root):
    with open(os.path.join(root, "baseline.json"), encoding="utf-8") as f:
        b = json.load(f)
    for k in ("tag", "sha", "ts"):
        if k not in b: raise ValueError(f"baseline.json 缺 {k}")
    return b

RAW_RE = re.compile(r"^(\d{4}-\d{2}-\d{2})-(\d{4}-\d{2}-\d{2})\.tar\.gz$")

def trash_list(drive_ids, at, deleted_proposals=()):
    """输出 Drive 移入回收站清单（不执行；Drive 写入待 SI-05）。
    raw 包：包内最晚行日期超过 90 天（3.1）。"""
    out = []
    for name, fid in drive_ids.get("files", {}).items():
        m = RAW_RE.match(os.path.basename(name))
        if name.startswith("raw/") and m and (at.date() - dt.date.fromisoformat(m.group(1))).days > RETENTION_DAYS:
            out.append({"drive_path": name, "id": fid, "why": "raw 包最晚行超过 90 天"})
    for p in deleted_proposals:
        k = f"proposals/{p}"
        if k in drive_ids.get("files", {}):
            out.append({"drive_path": k, "id": drive_ids["files"][k], "why": "提议关闭超过 90 天"})
    return out

if __name__ == "__main__":
    ap = argparse.ArgumentParser(); ap.add_argument("--root", required=True)
    sub = ap.add_subparsers(dest="cmd", required=True)
    a1 = sub.add_parser("append"); a1.add_argument("kind", choices=["u3", "u4"]); a1.add_argument("json")
    sub.add_parser("cleanup")
    b = sub.add_parser("set-baseline"); b.add_argument("--tag", required=True); b.add_argument("--sha", required=True)
    tl = sub.add_parser("trash-list")
    a = ap.parse_args()
    if a.cmd == "append":
        f = append_u3 if a.kind == "u3" else append_u4
        print(json.dumps(f(a.root, json.loads(a.json)), ensure_ascii=False))
    elif a.cmd == "cleanup":
        print(json.dumps(cleanup(a.root), ensure_ascii=False))
    elif a.cmd == "set-baseline":
        print(json.dumps(set_baseline(a.root, a.tag, a.sha), ensure_ascii=False))
    else:
        with open(os.path.join(a.root, "drive-ids.json"), encoding="utf-8") as f:
            ids = json.load(f)
        print(json.dumps(trash_list(ids, now()), ensure_ascii=False, indent=1))
