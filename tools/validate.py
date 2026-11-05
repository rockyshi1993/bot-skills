"""WI-03：N9 技能校验（U2 role-<bot>、U1 division）与 N11.3 路由表校验。
元数据块兜底读法（RR3-10）：SI-08 选 A（Rocky 2026-10-31 14:12 北京时间），默认开启；--no-meta-block 关闭。"""
import os, re, sys, json
sys.path.insert(0, os.path.dirname(__file__))
from common import parse_frontmatter, parse_meta_block

SEMVER = re.compile(r"^\d+\.\d+\.\d+(?:-[0-9A-Za-z.-]+)?$")
DATE = re.compile(r"^\d{4}-\d{2}-\d{2}$")
U2_FIELDS = ["name", "version", "applies_to", "owner_bot", "updated", "depends_on"]
U1_FIELDS = ["name", "version", "applies_to", "updated"]
ROUTE_COLS = ["task_type", "trigger", "primary", "collaborators", "note", "status"]

class Invalid(Exception):
    pass

def _merge(fm, block, use_meta_block):
    if not use_meta_block or block is None:
        return fm
    if fm is None:
        return block
    for k, v in block.items():
        if k in fm and fm[k] != v:
            raise Invalid(f"frontmatter 与元数据块不一致: {k}")
    merged = dict(block); merged.update(fm)
    return merged

def read_meta(path, use_meta_block=True):
    try:
        with open(path, encoding="utf-8") as f:
            text = f.read()
    except OSError as e:
        raise Invalid(f"文件不可读: {e}")
    try:
        fm, body = parse_frontmatter(text)
        block = parse_meta_block(body) if use_meta_block else None
    except ValueError as e:
        raise Invalid(str(e))
    meta = _merge(fm, block, use_meta_block)
    if meta is None:
        raise Invalid("缺元数据头")
    return meta, body

def validate_role(path, use_meta_block=True):
    """契约第 3 节 N9：缺字段、name≠目录名、version 非法、不可读 → 损坏。"""
    meta, body = read_meta(path, use_meta_block)
    missing = [f for f in U2_FIELDS if f not in meta or meta[f] in ("", [], None)]
    if missing:
        raise Invalid(f"缺必填字段: {','.join(missing)}")
    dirname = os.path.basename(os.path.dirname(os.path.abspath(path)))
    if meta["name"] != dirname:
        raise Invalid(f"name {meta['name']} 与目录名 {dirname} 不一致")
    if not SEMVER.match(meta["version"]):
        raise Invalid(f"version 非法: {meta['version']}")
    if isinstance(meta["applies_to"], list) or not meta["applies_to"]:
        raise Invalid("applies_to 须为单一版本号字符串")
    if not DATE.match(meta["updated"]):
        raise Invalid(f"updated 非 YYYY-MM-DD: {meta['updated']}")
    return meta

def validate_skill(path, use_meta_block=True):
    """通用技能（如 skill-evolution）：U1 字段齐全、name 等于目录名、version/updated 合法。"""
    meta, body = read_meta(path, use_meta_block)
    missing = [f for f in U1_FIELDS if f not in meta or meta[f] in ("", [], None)]
    if missing:
        raise Invalid(f"缺必填字段: {','.join(missing)}")
    dirname = os.path.basename(os.path.dirname(os.path.abspath(path)))
    if meta["name"] != dirname:
        raise Invalid(f"name {meta['name']} 与目录名 {dirname} 不一致")
    if not SEMVER.match(meta["version"]):
        raise Invalid(f"version 非法: {meta['version']}")
    if not DATE.match(meta["updated"]):
        raise Invalid(f"updated 非 YYYY-MM-DD: {meta['updated']}")
    return meta

def parse_division(path, use_meta_block=True):
    meta, body = read_meta(path, use_meta_block)
    missing = [f for f in U1_FIELDS if f not in meta or not meta[f]]
    if missing:
        raise Invalid(f"U1 缺必填字段: {','.join(missing)}")
    if meta["name"] != "division":
        raise Invalid("U1 name 必须是 division")
    if not SEMVER.match(meta["version"]):
        raise Invalid(f"U1 version 非法: {meta['version']}")
    if not meta.get("description"):
        raise Invalid("U1 description 为空（A03-E1/E4）")
    rows, bots = _parse_table(body), _parse_bots(body)
    return meta, rows, bots

def _cells(line):
    return [c.strip() for c in line.strip().strip("|").split("|")]

def _parse_table(body):
    lines = body.splitlines()
    for i, l in enumerate(lines):
        if l.strip().startswith("|") and _cells(l)[:len(ROUTE_COLS)] == ROUTE_COLS:
            rows = []
            for r in lines[i + 2:]:
                if not r.strip().startswith("|"):
                    break
                c = _cells(r)
                if len(c) != len(ROUTE_COLS):
                    raise Invalid(f"路由表行列数不对: {r}")
                row = dict(zip(ROUTE_COLS, c))
                row["collaborators"] = [] if row["collaborators"] in ("—", "-", "") else [x.strip() for x in row["collaborators"].split(",")]
                rows.append(row)
            return rows
    raise Invalid("找不到路由表")

def _parse_bots(body):
    """责任描述：`### <bot>` 小节，含 `- 状态：active|retired`。"""
    bots, cur = {}, None
    for l in body.splitlines():
        m = re.match(r"^###\s+(\S+)", l)
        if m:
            cur = m.group(1); bots[cur] = {"status": None, "text": ""}; continue
        if cur:
            bots[cur]["text"] += l + "\n"
            s = re.match(r"^- 状态[:：]\s*(active|retired|paused)", l.strip())
            if s:
                bots[cur]["status"] = s.group(1)
    return bots

def check_routing(rows, bots, drill_bots=("drill",)):
    """N11.3：返回错误列表（空＝通过）。C13：drill 行不计入 active bot 覆盖。"""
    errs, seen = [], set()
    active = {b for b, v in bots.items() if v["status"] == "active"}
    retired = {b for b, v in bots.items() if v["status"] == "retired"}
    for b, v in bots.items():
        if v["status"] is None:
            errs.append(f"责任描述 {b} 缺状态")
    for r in rows:
        t = r["task_type"]
        if t in seen:
            errs.append(f"task_type 重复: {t}")
        seen.add(t)
        if not r["trigger"]:
            errs.append(f"{t}: trigger 为空")
        p = r["primary"]
        if not p or "," in p:
            errs.append(f"{t}: primary 必须恰好一个")
        if p in r["collaborators"]:
            errs.append(f"{t}: collaborators 含 primary")
        if p in retired:
            errs.append(f"{t}: retired bot {p} 作 primary")
        if r["status"] == "active":
            if p not in active:
                errs.append(f"{t}: primary {p} 不是在用 bot")
        elif r["status"] == "paused":
            if bots.get(p, {}).get("status") != "paused":
                errs.append(f"{t}: paused 行 primary {p} 须是 paused bot")
        elif r["status"] == "drill":
            if not t.startswith("drill-"):
                errs.append(f"{t}: drill 行 task_type 须以 drill- 开头")
            if p not in drill_bots:
                errs.append(f"{t}: drill 行 primary 须是演练 bot")
        else:
            errs.append(f"{t}: status 非 active/paused/drill")
    for b in active:
        if not any(r["status"] == "active" and (r["primary"] == b or b in r["collaborators"]) for r in rows):
            errs.append(f"在用 bot {b} 未出现在任何 active 行")
    for b in drill_bots:
        if b in bots:
            errs.append(f"演练 bot {b} 不应写责任描述（C15）")
    return errs

def match(rows, task_type):
    """派发用：返回 active 行；drill 行不进入真实派发（S23）。"""
    for r in rows:
        if r["task_type"] == task_type and r["status"] == "active":
            return r
    return None

if __name__ == "__main__":
    import argparse
    ap = argparse.ArgumentParser()
    ap.add_argument("kind", choices=["role", "division", "skill"])
    ap.add_argument("path")
    ap.add_argument("--no-meta-block", dest="meta_block", action="store_false", help="关闭 RR3-10 元数据块兜底读法（SI-08 默认开启）")
    a = ap.parse_args()
    try:
        if a.kind == "role":
            print(json.dumps(validate_role(a.path, a.meta_block), ensure_ascii=False))
        elif a.kind == "skill":
            print(json.dumps(validate_skill(a.path, a.meta_block), ensure_ascii=False))
        else:
            _, rows, bots = parse_division(a.path, a.meta_block)
            errs = check_routing(rows, bots)
            if errs:
                print("\n".join(errs)); sys.exit(1)
            print(f"ok: {len(rows)} 行")
    except Invalid as e:
        print(f"skill_invalid: {e}"); sys.exit(1)
