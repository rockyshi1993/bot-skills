"""WI-10：每周例行 P7 编排（每周日 21:00 美东；建例行待 SI-04，见 ops/weekly-routine.md）。
各项经注入函数运行，任一项异常记 failed、后续照跑（R1-15）。"""
import datetime as dt, fcntl, glob, json, os, sys
sys.path.insert(0, os.path.dirname(__file__))
import audit, dispatch
from common import iso, now, parse_ts, read_jsonl, open_locked_append

ITEMS = audit.U8_ITEMS

def _blocked_row(root, trigger, at):
    rec = {"ts_start": iso(at), "ts_end": iso(at), "trigger": trigger, "items": {k: "skipped" for k in ITEMS},
           "success": False, "result": "skipped", "blocked_by_lock": True}
    fd = open_locked_append(os.path.join(root, "routine-runs.jsonl"))  # 先取 U8 同一把写锁
    try:
        os.write(fd, (json.dumps(rec, ensure_ascii=False) + "\n").encode())
    finally:
        fcntl.flock(fd, fcntl.LOCK_UN); os.close(fd)
    return rec

def summarize(root, since):
    by_bot, conflicts = {}, []
    for p in sorted(glob.glob(os.path.join(root, "load-log", "*.jsonl"))):
        for r in read_jsonl(p):
            if parse_ts(r["ts"]) < since:
                continue
            if r["event"] == "load":
                by_bot.setdefault(r["primary"], {}).setdefault(",".join(r["loaded"]), 0)
                by_bot[r["primary"]][",".join(r["loaded"])] += 1
            elif r["event"] in ("routing_conflict", "standing_conflict"):
                conflicts.append(r)
    return {"by_bot": by_bot, "conflicts": conflicts}

def pending_proposals(root):
    out = []
    for p in sorted(glob.glob(os.path.join(root, "proposals", "*.md"))):
        with open(p, encoding="utf-8") as f:
            m = audit.PROP_STATE.search(f.read())
        if not m or m.group(1) in ("proposed", "deferred"):
            out.append({"file": os.path.basename(p), "state": m.group(1) if m else "未知"})
    return out

def sync_streak(rows):
    n = 0
    for r in reversed(rows):
        if r.get("blocked_by_lock"):
            continue
        if r["items"].get("drive_sync") == "failed":
            n += 1
        else:
            break
    return n

def run(root, steps, trigger="weekly", at=None, transition=True, last_sync="skipped", lock_path=None):
    """steps：{item: fn() -> (status, detail)}；缺的项记 failed（未实现即不算 done，保持契约 S30 判定）。"""
    at = at or now(); lock_path = lock_path or os.path.join(root, ".routine.lock")
    os.makedirs(root, exist_ok=True)
    lf = os.open(lock_path, os.O_RDWR | os.O_CREAT, 0o644)
    try:
        fcntl.flock(lf, fcntl.LOCK_EX | fcntl.LOCK_NB)
    except BlockingIOError:
        os.close(lf); return {"blocked": True, "row": _blocked_row(root, trigger, at)}
    try:
        prior = dispatch.u8_rows(root)
        items, detail = {}, {}
        for k in ITEMS:
            if k == "drive_sync":
                continue
            if k == "standing_compare" and not transition:
                items[k] = "skipped"; continue
            fn = steps.get(k)
            try:
                st, det = fn() if fn else ("failed", "未提供")
            except Exception as e:
                st, det = "failed", f"异常: {e}"
            items[k], detail[k] = st, det
        detail["proposals"] = pending_proposals(root)
        items["drive_sync"] = last_sync  # C16：记上一次同步结果
        considered = [k for k in ITEMS if k != "drive_sync" and not (k == "standing_compare" and not transition)]
        success = all(items[k] == "done" for k in considered)
        oks = [r for r in prior if r.get("success") is True]
        gap_note = None
        if oks and (at - parse_ts(oks[-1]["ts_end"])) > dt.timedelta(days=8):
            gap_note = "上周因用量耗尽跳过（由 U8 间隔推算）"
        streak = sync_streak(prior) + (1 if last_sync == "failed" else 0)
        report = render_report(at, items, detail, gap_note, streak, last_sync)
        wk = at.strftime("%G-W%V")
        os.makedirs(os.path.join(root, "weekly"), exist_ok=True)
        rp = os.path.join(root, "weekly", f"{wk}.md")
        with open(rp, "w", encoding="utf-8") as f:
            f.write(report)
        row = audit.append_u8(root, {"ts_start": iso(at), "ts_end": iso(at), "trigger": trigger,
                                     "items": items, "success": success})
        summary = f"周报 {wk}：{'成功' if success else '有失败项'}；路径 {rp}" + (f"；{gap_note}" if gap_note else "")
        return {"blocked": False, "row": row, "report": rp,
                "actions": [{"do": "drive_sync_prepare"}, {"do": "dm_rocky", "category": "周报", "draft": summary}]}
    finally:
        fcntl.flock(lf, fcntl.LOCK_UN); os.close(lf)

SECTIONS = [("audit_summary", "① 加载汇总"), ("audit_summary", "② 冲突"), ("self_check", "③ 路由表缺口"),
            ("self_check", "④ 自检"), ("drill", "⑤ 演练"), ("git_full_check", "⑥ Git 全检"), ("proposals", "⑦ 待处理提议")]

def render_report(at, items, detail, gap_note, streak, last_sync):
    lines = [f"# 每周报告 {at.strftime('%G-W%V')}", "", "## 摘要"]
    failed = [k for k, v in items.items() if v == "failed" and k != "drive_sync"]
    lines.append(f"- 失败项：{', '.join(failed) or '无'}")
    if items.get("drill") == "skipped":
        lines.append("- 演练：skipped（正式演练根待 SI-06）")
    if gap_note:
        lines.append(f"- {gap_note}")
    lines.append(f"- Drive 连续同步失败次数：{streak}")
    for k, title in SECTIONS:
        lines += ["", f"## {title}", "```", json.dumps(detail.get(k, "—"), ensure_ascii=False, indent=1, default=str), "```"]
    lines += ["", "## ⑧ Drive 同步（上一次）", f"- {last_sync}"]
    return "\n".join(lines) + "\n"
