"""WI-08：在临时 detached worktree 中从旧基线标签恢复（RR3-02）。不跑 ⓪（R1-04 b）。
本文件只生成命令计划与「恢复失败」私信草稿；执行要 SI-11（或 SI-01 后 .scratch/）、SI-03 ①②，⑦ 推送对象：SI-10 选 A，恢复只推新标签，不推 main。"""
import json, os, sys
sys.path.insert(0, os.path.dirname(__file__))
import gitops

def plan(repo, old_tag, new_tag, slugs, work_parent, ts, push_choice="A"):
    wt = os.path.join(work_parent, f"restore-{ts}")
    ident = " ".join(f'"{x}"' if " " in x else x for x in gitops.identity())
    steps = [
        {"cmd": f"git worktree add --detach {wt} {old_tag}", "pending": "SI-11 或 SI-01"},
        {"cmd": f"管理员 UpdateSkill 发布 {', '.join(slugs)}（内容取自 {wt}）", "pending": "SI-03 ①"},
        {"cmd": f"python3 tools/publish.py manifest --platform-root <平台目录> {' '.join(slugs)} > {wt}/.publish-manifest.json", "pending": "SI-03 ① 之后"},
        {"cmd": f"git -C {wt} add .publish-manifest.json && git {ident} -C {wt} commit -m '恢复自 {old_tag}'", "pending": "SI-11 或 SI-01"},
        {"cmd": f"git {ident} -C {wt} tag -a {new_tag} -m '恢复自 {old_tag}'", "pending": "SI-03 ②"},
        {"cmd": f"python3 tools/audit.py --root <审计根> set-baseline --tag {new_tag} --sha <C2>", "pending": "无"},
    ]
    push = {"A": f"git -C {wt} push origin {new_tag}", "B": f"git -C {wt} push origin main {new_tag}"}.get(push_choice)
    steps.append({"cmd": push or "⑦ 推送对象未定", "pending": "SI-03 ③、SI-10"})
    steps.append({"cmd": f"git worktree remove {wt}", "pending": "SI-11 或 SI-01"})
    return steps

def failure_message(old_tag, step, err):
    """A03-E1 已定新增私信类别「恢复失败」。"""
    return {"category": "恢复失败", "to": "Rocky",
            "draft": f"自动恢复失败（来源 {old_tag}，卡在：{step}）：{err}。相关任务保持暂停，worktree 已保留供检查。"}

if __name__ == "__main__":
    print(json.dumps(plan(".", sys.argv[1], sys.argv[2], sys.argv[3:], ".scratch", "TS"), ensure_ascii=False, indent=1))
