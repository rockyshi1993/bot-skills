"""WI-05：发布序列 ⓪–⑦ 编排。⓪ 判法（3.3）是纯函数可测；② UpdateSkill、⑤ 打标签、⑦ 推送只输出待执行动作。"""
import hashlib, json, os, re, sys
sys.path.insert(0, os.path.dirname(__file__))
import gitops

FIELDS = ["文件", "原因", "依据", "要求人"]

def check_message(msg):
    """契约 7c：改了哪个文件、为什么、依据、由谁要求（格式见 ops/commit-template.txt，AD-13）。"""
    missing = [f for f in FIELDS if not re.search(rf"^{f}[:：]\s*\S", msg, re.M)]
    return missing

def parse_log(raw):
    out = []
    for rec in raw.split("\x1e"):
        rec = rec.strip("\n")
        if not rec.strip():
            continue
        h, an, ae, body = rec.split("\x1f", 3)
        out.append({"sha": h.strip(), "author": an, "email": ae, "message": body})
    return out

def step0(commits):
    """⓪：自旧基线以来每个提交须符合 7c。返回 (ok, 问题列表)。共用身份下只能靠提交说明判断（V2）。"""
    bad = []
    for c in commits:
        m = check_message(c["message"])
        if m:
            bad.append({"sha": c["sha"], "missing": m})
        if c["author"] != gitops.AUTHOR_NAME:
            bad.append({"sha": c["sha"], "author": c["author"], "why": "作者名不是 Rocky Shi"})
    return (not bad), bad

def step0_failure_message(bad, diff):
    """⓪ 失败的私信草稿。SI-12 选 B：新增私信类别「发布前复核未通过」（必含：提交、文件、已停止发布）。"""
    return {"category": "发布前复核未通过", "to": "Rocky",
            "draft": "发布前复核未通过，已停止本次发布。提交：" + ", ".join(b["sha"][:10] for b in bad)
                     + "；改动文件：" + "; ".join(diff.splitlines()[:20])}

def manifest(platform_root, slugs):
    """③：读平台目录文件 sha256，生成 .publish-manifest.json 内容。"""
    files = {}
    for s in slugs:
        p = os.path.join(platform_root, s, "SKILL.md")
        with open(p, "rb") as f:
            files[f"{s}/SKILL.md"] = hashlib.sha256(f.read()).hexdigest()
    return {"files": files}

def body(text):
    """正文：从 `<!-- bot-skills-meta` 起到末尾；宿主发布会改写 frontmatter，所以不比它（I1）。"""
    i = text.find("<!-- bot-skills-meta")
    return text[i:] if i >= 0 else text

def verify(repo_skills, platform_root, slugs):
    """比对仓库版与发布版正文，返回不一致或缺失的技能列表。"""
    bad = []
    for s in slugs:
        rp = os.path.join(repo_skills, s, "SKILL.md"); pp = os.path.join(platform_root, s, "SKILL.md")
        if not os.path.exists(pp):
            bad.append({"skill": s, "why": "未发布"}); continue
        with open(rp, encoding="utf-8") as f: a = body(f.read())
        with open(pp, encoding="utf-8") as f: b = body(f.read())
        if a != b:
            bad.append({"skill": s, "why": "正文不一致"})
    return bad

def next_tag(existing, date):
    """approved-YYYYMMDD-NN：同日递增两位序号。"""
    pre = f"approved-{date}-"
    nums = [int(t[len(pre):]) for t in existing if t.startswith(pre) and t[len(pre):].isdigit()]
    return f"{pre}{(max(nums) + 1 if nums else 1):02d}"

def plan(repo, slugs, old_tag, new_tag):
    """输出整条序列的待执行动作，标明各自挂起的 SI；不执行任何受保护动作。"""
    return [
        {"step": "⓪", "do": f"git log/diff {old_tag or '空树'}..HEAD，逐个核对 7c", "pending": "SI-01/SI-11（git）"},
        {"step": "①", "do": "C1 已提交", "pending": "SI-01"},
        {"step": "②", "do": f"管理员 UpdateSkill 发布 {', '.join(slugs)}", "pending": "SI-03 ①"},
        {"step": "③", "do": "python3 tools/publish.py manifest → .publish-manifest.json；git add", "pending": "SI-03 ① 之后"},
        {"step": "④", "do": "git commit（Rocky Shi 身份）→ C2", "pending": "SI-01"},
        {"step": "⑤", "do": f"git tag -a {new_tag} C2", "pending": "SI-03 ②"},
        {"step": "⑥", "do": f"audit.py set-baseline --tag {new_tag} --sha C2", "pending": "无（审计根 ③ 可写；正式根在建仓后）"},
        {"step": "⑦", "do": f"git push origin main {new_tag}", "pending": "SI-02、SI-03 ③"},
    ]

if __name__ == "__main__":
    import argparse
    ap = argparse.ArgumentParser(); sub = ap.add_subparsers(dest="cmd", required=True)
    m = sub.add_parser("manifest"); m.add_argument("--platform-root", required=True); m.add_argument("slugs", nargs="+")
    v = sub.add_parser("verify"); v.add_argument("--platform-root", required=True); v.add_argument("--skills", default="skills"); v.add_argument("slugs", nargs="+")
    c = sub.add_parser("check-msg"); c.add_argument("file")
    p = sub.add_parser("plan"); p.add_argument("--old-tag"); p.add_argument("--new-tag", required=True); p.add_argument("slugs", nargs="+")
    a = ap.parse_args()
    if a.cmd == "manifest":
        print(json.dumps(manifest(a.platform_root, a.slugs), indent=1))
    elif a.cmd == "verify":
        bad = verify(a.skills, a.platform_root, a.slugs)
        print(json.dumps(bad, ensure_ascii=False, indent=1) if bad else f"MATCH {len(a.slugs)}"); sys.exit(1 if bad else 0)
    elif a.cmd == "check-msg":
        miss = check_message(open(a.file, encoding="utf-8").read()); print(miss or "ok"); sys.exit(1 if miss else 0)
    else:
        print(json.dumps(plan(".", a.slugs, a.old_tag, a.new_tag), ensure_ascii=False, indent=1))
