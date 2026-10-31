"""共享工具：时间、JSONL 加锁追加、frontmatter 解析。不调用 git、不联网、不读凭据。"""
import datetime as dt, fcntl, json, os, re
from zoneinfo import ZoneInfo

ET = ZoneInfo("America/New_York")
RETENTION_DAYS = 90
OVERDUE_DAYS = 8

def now():
    return dt.datetime.now(ET)

def iso(t):
    return t.isoformat(timespec="seconds")

def parse_ts(s):
    t = dt.datetime.fromisoformat(s)
    if t.tzinfo is None:
        raise ValueError(f"ts 缺时区: {s}")
    return t

def read_jsonl(path):
    if not os.path.exists(path):
        return []
    out = []
    with open(path, encoding="utf-8") as f:
        for n, line in enumerate(f, 1):
            line = line.strip()
            if line:
                try:
                    out.append(json.loads(line))
                except json.JSONDecodeError as e:
                    raise ValueError(f"{path}:{n} 不是合法 JSON: {e}")
    return out

def locked_append(path, record_fn, clock=now):
    """持 flock -x 后生成 ts 再写一行（R1-07：文件内 ts 单调）。
    record_fn(ts_str) -> dict。单次 write 调用写整行。"""
    os.makedirs(os.path.dirname(path) or ".", exist_ok=True)
    fd = open_locked_append(path)
    try:
        ts = iso(clock())
        last = _last_ts(path)
        if last and parse_ts(ts) < parse_ts(last):
            ts = last  # 时钟回拨时保持单调不减
        rec = record_fn(ts)
        os.write(fd, (json.dumps(rec, ensure_ascii=False) + "\n").encode())
        return rec
    finally:
        fcntl.flock(fd, fcntl.LOCK_UN)
        os.close(fd)

def open_locked_append(path):
    """打开并取 flock -x；若持锁期间文件已被清理原子替换（inode 变了），重开再取，避免写进旧 inode。"""
    while True:
        fd = os.open(path, os.O_WRONLY | os.O_APPEND | os.O_CREAT, 0o644)
        fcntl.flock(fd, fcntl.LOCK_EX)
        try:
            if os.fstat(fd).st_ino == os.stat(path).st_ino:
                return fd
        except FileNotFoundError:
            pass
        fcntl.flock(fd, fcntl.LOCK_UN); os.close(fd)

def _last_ts(path):
    try:
        with open(path, "rb") as f:
            f.seek(0, 2); size = f.tell()
            f.seek(max(0, size - 4096))
            lines = [l for l in f.read().splitlines() if l.strip()]
        if not lines:
            return None
        r = json.loads(lines[-1])
        return r.get("ts") or r.get("ts_start")
    except (OSError, ValueError):
        return None

def atomic_write(path, text):
    os.makedirs(os.path.dirname(path) or ".", exist_ok=True)
    tmp = path + ".tmp"
    with open(tmp, "w", encoding="utf-8") as f:
        f.write(text)
    os.replace(tmp, path)

FM_RE = re.compile(r"\A---\n(.*?)\n---\n", re.S)

def parse_frontmatter(text):
    """极简 YAML：key: value 与 key: [a, b] / 缩进 - 列表。返回 (dict|None, body)。"""
    m = FM_RE.match(text)
    if not m:
        return None, text
    return _parse_kv(m.group(1)), text[m.end():]

def _parse_kv(block):
    d, key = {}, None
    for raw in block.splitlines():
        if not raw.strip() or raw.lstrip().startswith("#"):
            continue
        if raw.startswith((" ", "\t")) and raw.strip().startswith("- ") and key:
            if not isinstance(d.get(key), list):
                d[key] = []
            d[key].append(raw.strip()[2:].strip().strip("'\""))
            continue
        if ":" not in raw:
            raise ValueError(f"frontmatter 行无法解析: {raw}")
        key, val = raw.split(":", 1)
        key, val = key.strip(), val.strip()
        if key in d:
            raise ValueError(f"frontmatter 重复键: {key}")
        if val.startswith("[") and val.endswith("]"):
            d[key] = [v.strip().strip("'\"") for v in val[1:-1].split(",") if v.strip()]
        else:
            d[key] = val.strip("'\"")
    return d

META_RE = re.compile(r"<!-- bot-skills-meta\n(.*?)\n-->", re.S)

def parse_meta_block(body):
    """RR3-10 兜底元数据块（待 SI-08，只在开关打开时使用）。"""
    m = META_RE.search(body)
    return _parse_kv(m.group(1)) if m else None
