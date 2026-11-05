"""WI-11：D9 读文件模拟演练（P8）。演练根可配置；正式根 /workspace/bot-skills-drill 已获授权（SI-06，Rocky 2026-10-31 14:12 北京时间）；测试用临时根。
步骤：放 role-drill → 模拟加载（校验通过）→ 故意损坏 → 确认 N9 拦下 → 还原。只记 U3 drill，不私信（S27）。"""
import os, shutil, sys
sys.path.insert(0, os.path.dirname(__file__))
import audit, validate as V

TEMPLATE = os.path.join(os.path.dirname(__file__), "..", "ops", "drill-template", "role-drill.SKILL.md")
FORMAL_ROOT = "/workspace/bot-skills-drill"
FORMAL_ALLOWED = True  # SI-06 授权

def run(drill_root, audit_root, allow_formal=None, clock=None):
    if allow_formal is None:
        allow_formal = FORMAL_ALLOWED
    if os.path.abspath(drill_root) == FORMAL_ROOT and not allow_formal:
        return {"result": "skipped", "why": "正式演练根待 SI-06"}
    d = os.path.join(drill_root, "role-drill"); os.makedirs(d, exist_ok=True)
    p = os.path.join(d, "SKILL.md"); shutil.copy(TEMPLATE, p)
    steps = {}
    try:
        V.validate_role(p); steps["load"] = "ok"
    except V.Invalid as e:
        steps["load"] = f"失败: {e}"
    with open(p, encoding="utf-8") as f:
        good = f.read()
    with open(p, "w", encoding="utf-8") as f:
        f.write(good.replace("version: ", "version: x", 1))
    try:
        V.validate_role(p); steps["corrupt_caught"] = False
    except V.Invalid:
        steps["corrupt_caught"] = True
    with open(p, "w", encoding="utf-8") as f:
        f.write(good)
    with open(p, encoding="utf-8") as f:
        steps["restored"] = f.read() == good
    ok = steps["load"] == "ok" and steps["corrupt_caught"] and steps["restored"]
    kw = {"clock": clock} if clock else {}
    audit.append_u3(audit_root, {"task_id": "none", "event": "drill", "reason": "pass" if ok else f"fail {steps}"}, **kw)
    return {"result": "done" if ok else "failed", "steps": steps}
