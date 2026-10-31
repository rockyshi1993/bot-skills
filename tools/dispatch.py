"""WI-14：P1/P2 派发前后。pre 返回「动作」列表（重跑、私信草稿、暂停），由管理员执行；本身只写审计根。
私信只出草稿（联系 bot 待 SI-09；给 Rocky 的私信由管理员用自己的渠道发）。"""
import datetime as dt, glob, json, os, sys
sys.path.insert(0, os.path.dirname(__file__))
import audit, validate as V
from common import OVERDUE_DAYS, parse_ts, read_jsonl, now

def u8_rows(root):
    return read_jsonl(os.path.join(root, "routine-runs.jsonl"))

def overdue_state(rows, at, first_planned):
    """S30/C2/C9/C18。返回 (overdue, already_rerun, last_success_ts)。"""
    oks = [i for i, r in enumerate(rows) if r.get("success") is True]
    if oks:
        last = rows[oks[-1]]; ref = parse_ts(last["ts_end"] or last["ts_start"]); after = rows[oks[-1] + 1:]
    else:
        last, ref, after = None, first_planned, rows
    overdue = (at - ref) > dt.timedelta(days=OVERDUE_DAYS)
    rerun = any(r.get("trigger") == "overdue_rerun" and not r.get("blocked_by_lock") for r in after)
    return overdue, rerun, (last["ts_end"] if last else None)

def open_changes(root):
    """C4/S29：未 resolved 的 (file, sha256) 集合。"""
    events = []
    for p in sorted(glob.glob(os.path.join(root, "load-log", "*.jsonl"))):
        events += [r for r in read_jsonl(p) if r.get("event") in ("change_detected", "change_resolved")]
    events.sort(key=lambda r: parse_ts(r["ts"]))
    pending = set()
    for e in events:
        key = (e["file"], e["sha256"])
        if e["event"] == "change_detected":
            pending.add(key)
        else:
            pending.discard(key)
            pending = {k for k in pending if k[0] != e["file"]}
    return pending

def pre(root, rows, task_type, task_id, roles_dir, quickcheck, first_planned, at=None,
        ambiguous=None, collaborators_extra=()):
    at = at or now(); clock = lambda: at; actions = []
    # 1. 超期（S30、第 46 条：不等待，并行）
    overdue, rerun, last_ok = overdue_state(u8_rows(root), at, first_planned)
    if overdue:
        first = not rerun
        audit.append_u3(root, {"task_id": task_id, "event": "routine_overdue", "notified_rocky": first,
                               "reason": f"上次成功 {last_ok or '无'}"}, clock)
        if first:
            actions.append({"do": "parallel_rerun", "trigger": "overdue_rerun"})
            actions.append({"do": "dm_rocky", "category": "超期重跑",
                            "draft": f"每周例行超期：上次成功 {last_ok or '无（首次部署）'}；已并行重跑，结果见下次运行记录。"})
    # 2. 快检（S10/S29）
    qc = quickcheck()
    if qc["exit"] != 0:
        pend = open_changes(root)
        for d in qc["detected"]:
            new = (d["file"], d["sha256"]) not in pend
            audit.append_u3(root, {"task_id": task_id, "event": "change_detected", "file": d["file"],
                                   "sha256": d["sha256"], "reason": d["reason"], "notified_rocky": new}, clock)
            if new:
                actions.append({"do": "dm_rocky", "category": "检出改动",
                                "draft": f"检出改动：{d['file']}；受影响任务：{task_type}（{task_id}）；已暂停、自动恢复中。"})
        actions.append({"do": "pause", "task_type": task_type}); actions.append({"do": "restore"})
        return {"status": "paused", "actions": actions}
    # 3. 定主责
    if ambiguous:
        audit.append_u3(root, {"task_id": task_id, "event": "no_primary", "notified_rocky": True,
                               "reason": f"候选 {','.join(ambiguous)}"}, clock)
        actions.append({"do": "dm_rocky", "category": "主责无法确定",
                        "draft": f"主责无法确定：任务类型 {task_type}；候选 bot {', '.join(ambiguous)}；已暂停。"})
        actions.append({"do": "pause", "task_type": task_type})
        return {"status": "paused", "actions": actions}
    row = V.match(rows, task_type)
    if not row:
        audit.append_u4(root, {"task_id": task_id, "task_type": task_type, "primary": "none",
                               "result": "paused", "unmatched": True}, clock)
        actions.append({"do": "pause", "task_type": task_type, "why": "S9 无匹配"})
        return {"status": "paused", "actions": actions}
    # 4. 读 role-<primary>（P2 追加协作者）并校验（N9）
    loaded = []
    for b in [row["primary"]] + row["collaborators"] + list(collaborators_extra):
        p = os.path.join(roles_dir, f"role-{b}", "SKILL.md")
        try:
            m = V.validate_role(p)
        except V.Invalid as e:
            audit.append_u3(root, {"task_id": task_id, "event": "skill_invalid", "file": p, "reason": str(e)}, clock)
            actions.append({"do": "pause", "task_type": task_type, "why": f"N9 role-{b} 损坏"})
            actions.append({"do": "republish_from_baseline", "skill": f"role-{b}"})
            return {"status": "paused", "actions": actions}
        loaded.append(f"{m['name']}@{m['version']}")
    audit.append_u3(root, {"task_id": task_id, "event": "load", "primary": row["primary"], "loaded": loaded}, clock)
    actions.append({"do": "dispatch", "primary": row["primary"], "collaborators": row["collaborators"]})
    return {"status": "dispatch", "actions": actions, "primary": row["primary"]}

def post(root, task_id, task_type, primary, result, handed_to=None, at=None):
    f = {"task_id": task_id, "task_type": task_type, "primary": primary, "result": result}
    if handed_to:
        f["handed_to"] = handed_to
    return audit.append_u4(root, f, (lambda: at) if at else now)
