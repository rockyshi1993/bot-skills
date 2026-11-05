"""WI-09：Drive 同步准备（K-3、3.1、AD-09、AD-10）。只在本地生成包与上传清单；
上传、回收由管理员用 Drive 工具执行（SI-05），结果经 commit 回写后才推进高水位。"""
import datetime as dt, glob, hashlib, io, json, os, sys, tarfile
sys.path.insert(0, os.path.dirname(__file__))
from common import parse_ts, read_jsonl, atomic_write

LINE_KINDS = ["load-log", "outcome"]
U8 = "routine-runs.jsonl"

def new_lines(rows, hw, tskey="ts"):
    """AD-09：ts 大于高水位的行，加上 ts 等于高水位时超出已同步行数的行。U8 用 ts_end，null 不同步。"""
    rows = [r for r in rows if r.get(tskey)]
    if not hw:
        return rows
    hts = parse_ts(hw["ts"]); seen = 0; out = []
    for r in rows:
        t = parse_ts(r[tskey])
        if t > hts:
            out.append(r)
        elif t == hts:
            seen += 1
            if seen > hw["lines_at_ts"]:
                out.append(r)
    return out

def new_hw(rows, old, tskey="ts"):
    rows = [r for r in rows if r.get(tskey)]
    if not rows:
        return old
    last = max(parse_ts(r[tskey]) for r in rows)
    n = sum(1 for r in rows if parse_ts(r[tskey]) == last)
    return {"ts": last.isoformat(timespec="seconds"), "lines_at_ts": n}

def line_files(root):
    fs = []
    for k in LINE_KINDS:
        fs += sorted(glob.glob(os.path.join(root, k, "*.jsonl")))
    if os.path.exists(os.path.join(root, U8)):
        fs.append(os.path.join(root, U8))
    return fs

def sha(p):
    with open(p, "rb") as f:
        return hashlib.sha256(f.read()).hexdigest()

def prepare(root, sync_date, outdir):
    ids_path = os.path.join(root, "drive-ids.json")
    if os.path.exists(ids_path):
        with open(ids_path, encoding="utf-8") as f:
            ids = json.load(f)
    else:
        ids = {"files": {}, "last_success_sync": {}, "file_sha": {}}
    hwm = ids.get("last_success_sync", {}); pending_hw = {}; members = {}; latest = None
    for p in line_files(root):
        rel = os.path.relpath(p, root); key = "ts_end" if rel == U8 else "ts"
        rows = read_jsonl(p); add = new_lines(rows, hwm.get(rel), key)
        if add:
            members[rel] = "".join(json.dumps(r, ensure_ascii=False) + "\n" for r in add)
            d = max(parse_ts(r[key]) for r in add).date()
            latest = d if latest is None or d > latest else latest
        pending_hw[rel] = new_hw(rows, hwm.get(rel), key)
    plan = {"sync_date": sync_date, "upload": [], "update": [], "pending_hw": pending_hw}
    if members:
        name = f"raw/{latest.isoformat()}-{sync_date}.tar.gz"
        os.makedirs(os.path.join(outdir, "raw"), exist_ok=True)
        with tarfile.open(os.path.join(outdir, name), "w:gz") as tf:
            for rel, text in members.items():
                b = text.encode(); ti = tarfile.TarInfo(rel); ti.size = len(b); tf.addfile(ti, io.BytesIO(b))
        plan["upload"].append({"drive_path": name, "local": os.path.join(outdir, name), "how": "create_file"})
    # AD-10：非行文件按 sha 与上次同步记录不同或从未同步补传；提议与 baseline.json 原地更新
    others = sorted(glob.glob(os.path.join(root, "weekly", "*.md")) + glob.glob(os.path.join(root, "proposals", "*.md")))
    for extra in ("baseline.json", "drive-ids.json"):
        if os.path.exists(os.path.join(root, extra)):
            others.append(os.path.join(root, extra))
    file_sha = ids.get("file_sha", {}); plan["pending_sha"] = {}
    for p in others:
        rel = os.path.relpath(p, root); s = sha(p)
        if rel == "drive-ids.json" or file_sha.get(rel) != s:
            how = "update_file_content" if rel in ids.get("files", {}) else "create_file"
            if os.path.getsize(p) > 1_000_000:
                how = "UploadFile"  # 超 100 万字符改 UploadFile
            (plan["update"] if how == "update_file_content" else plan["upload"]).append({"drive_path": rel, "local": p, "how": how})
            plan["pending_sha"][rel] = s
    return plan

def commit(root, plan, results):
    """管理员回写：results={drive_path: file_id}，全部成功才推进高水位（K-3）。"""
    want = [x["drive_path"] for x in plan["upload"] + plan["update"] if x["drive_path"] != "drive-ids.json"]
    if any(w not in results for w in want):
        return False
    ids_path = os.path.join(root, "drive-ids.json")
    if os.path.exists(ids_path):
        with open(ids_path, encoding="utf-8") as f:
            ids = json.load(f)
    else:
        ids = {"files": {}, "last_success_sync": {}, "file_sha": {}}
    ids["files"].update(results); ids["last_success_sync"] = plan["pending_hw"]
    ids.setdefault("file_sha", {}).update({k: v for k, v in plan["pending_sha"].items() if k != "drive-ids.json"})
    atomic_write(ids_path, json.dumps(ids, ensure_ascii=False, indent=1) + "\n")
    return True
