"""WI-03：N16 每周静态自检 ①②③（不派真任务）。"""
import os, sys, json
sys.path.insert(0, os.path.dirname(__file__))
from common import read_jsonl
import validate as V

def check(division_path, roles_dir, outcome_rows):
    _, rows, bots = V.parse_division(division_path)
    report = {"routing": V.check_routing(rows, bots), "gaps": [], "role_mismatch": [], "desc_mismatch": []}
    types = {r["task_type"] for r in rows if r["status"] == "active"}
    # ① 覆盖：U4 中 unmatched 或 handed_off 的任务类型
    for o in outcome_rows:
        if o.get("unmatched") or o.get("result") == "handed_off":
            report["gaps"].append({"task_type": o.get("task_type"), "task_id": o.get("task_id"),
                                   "why": "unmatched" if o.get("unmatched") else "handed_off"})
    # ② 专用技能 vs 路由表：role-<bot> 正文须提到归它（primary）的每个 task_type
    for b, v in bots.items():
        if v["status"] != "active":
            continue
        own = [r["task_type"] for r in rows if r["status"] == "active" and r["primary"] == b]
        p = os.path.join(roles_dir, f"role-{b}", "SKILL.md")
        try:
            V.validate_role(p)
            with open(p, encoding="utf-8") as f:
                body = f.read()
        except V.Invalid as e:
            report["role_mismatch"].append({"bot": b, "error": str(e)}); continue
        for t in own:
            if t not in body:
                report["role_mismatch"].append({"bot": b, "task_type": t, "error": "专用技能未写此职责"})
        # ③ 责任描述 vs 路由表（S25 以路由表为准）
        for t in own:
            if t not in v["text"]:
                report["desc_mismatch"].append({"bot": b, "task_type": t})
    # ④ collaborators 双向互提（I7）：primary 与每个协作者的 role 正文须互相提到对方显示名；有缺口时 ok=false、status=warn，但不算失败（退出码 0）
    report["collab_gaps"] = collab_gaps(rows, bots, roles_dir)
    failed = any(report[k] for k in ("routing", "role_mismatch", "desc_mismatch"))
    report["status"] = "fail" if failed else ("warn" if report["collab_gaps"] else "ok")
    report["ok"] = report["status"] == "ok"
    return report

def _display(v):
    for line in v["text"].splitlines():
        if "显示名：" in line:
            return line.split("显示名：", 1)[1].strip()
    return None

def _body(roles_dir, b):
    p = os.path.join(roles_dir, f"role-{b}", "SKILL.md")
    if not os.path.exists(p):
        return None
    with open(p, encoding="utf-8") as f:
        return f.read()

def collab_gaps(rows, bots, roles_dir):
    gaps = []
    for r in rows:
        if r["status"] != "active":
            continue
        p = r["primary"]
        for c in r.get("collaborators") or []:
            if c not in bots or p not in bots:
                continue
            for a, b in ((p, c), (c, p)):
                body, name = _body(roles_dir, a), _display(bots[b])
                if body is not None and name and name not in body:
                    gaps.append({"task_type": r["task_type"], "role": f"role-{a}", "missing": name})
    return gaps

if __name__ == "__main__":
    if len(sys.argv) < 3:
        print("用法: python3 tools/selfcheck.py skills/division/SKILL.md skills [outcome.jsonl ...]", file=sys.stderr); sys.exit(2)
    d, roles, outcome = sys.argv[1], sys.argv[2], sys.argv[3:]
    rows = [r for p in outcome for r in read_jsonl(p)]
    r = check(d, roles, rows)
    print(json.dumps(r, ensure_ascii=False, indent=1)); sys.exit(1 if r["status"] == "fail" else 0)
