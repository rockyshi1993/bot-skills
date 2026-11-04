# Codex 专用会话角色绑定

这层适配以 `session_id` 为主键绑定 bot。两个会话即使使用同一项目目录，也可以绑定不同角色；恢复同一会话继续读取原绑定。新建或 fork 得到新 ID 时不会继承绑定。

可以保持一个 Worker 项目及其下面的多个聊天。`workspaceRoot` 表示聊天所在的宿主工作区（例如 `D:\Worker`），`projectRoot` 表示这个 bot 执行文件和命令的目录（例如 `D:\Worker\bot-skills`）。绑定不改变项目归属、聊天组织或宿主的 @ 交互。

## 安装与启用

要求 Codex 桌面端支持插件 hooks，执行环境可运行 Node.js 20+。无需 Python、MCP 服务或后台进程。

先生成 Codex 专用分发目录，再注册并安装。不要直接从源码根目录安装，以免把 `facts/` 和管理工具带入缓存。以下输出目录必须尚不存在，重复打包请使用新目录名：

```powershell
node D:\Worker\bot-skills\adapters\codex\binding.cjs package --output "D:\Worker\bot-skills\.scratch\codex-marketplace-0.3.69"
codex plugin marketplace add "D:\Worker\bot-skills\.scratch\codex-marketplace-0.3.69"
codex plugin add bot-skills@bot-skills-codex-local
```

打包只包含 Codex 兼容 manifest、LICENSE、共享技能及 Codex 适配器，不包含 facts、管理工具、测试、Git 和运行状态。保留已注册的分发目录，作为本地 marketplace 的来源。若此前已经注册/安装，请通过本机 CLI 的 marketplace 刷新及插件安装流程更新本地副本；此前直接从源码安装的 `bot-skills@bot-skills-local` 应停用，避免两个来源同时加载同一套 hooks。

打包从源码根 manifest 同源生成 `.codex-plugin/plugin.json` 作为唯一 Codex 分发入口。部分桌面版本（实测0.166.0-alpha.5.1）在两个入口共存时会漏读 hooks，因此分发包不复制根 `plugin.json`。此方式同时支持实测CLI 0.145.0；源码根 manifest 和 Grok 发布方式不变。

除单元测试外，可在 PowerShell 中设置 `$env:BOT_SKILLS_CODEX_CLI = '<桌面实际运行的codex.exe绝对路径>'` 后运行 `node --test tests/test_codex_binding.cjs tests/test_codex_runtime.cjs`。运行时测试在隔离CODEX_HOME下调用plugin/read，必须发现SessionStart和UserPromptSubmit；未指定CLI时明确跳过，不构成桌面验收。应以桌面进程的实际可执行文件和版本为准，不能默认PATH上的CLI相同。

Codex 使用安装缓存，修改源码不等于运行中的插件已更新。随后重启应用或重新开启会话，并在宿主的 hook 审核界面审核、信任此插件的 hooks。安装并不自动信任 hooks；本仓库工具不会写入 trusted_hash 或修改用户的其他 hooks。

首次提问时，未绑定提示会提供当前会话 ID。请使用 hook 实际给出的 ID，不能把聊天标题或另一个会话的 ID 当作当前 ID。没有出现 hook 信息时，先检查安装、启用和信任状态，不宣称绑定已自动生效。

## 绑定、查看与换绑

## 可选任务恢复投影与差异复审

已绑定工程会话可从现有workspace-namespace正式需求记录导出派生恢复包。当前支持 `TaskIdentityV2` 的requirements记录，读取其 `.memory/task.json`、`00-需求概况.md`、`01-需求确认.md` 和 `05-实施进度.md`；进度文件须有独立单行 `phase:`、`status:`、`nextAction:`。不支持的私有研究根或其他任务类型继续读取原owner记录，不猜路径或创建另一套工程Profile。

```powershell
node D:\Worker\bot-skills\adapters\codex\binding.cjs context-export --session "<实际会话ID>" --task-root "D:\Worker\.devcodex\bot-skills\requirements\<当前任务>" --expected-revision 0
```

首次expected-revision为0；之后必须传上次回执revision。工具只在本机绑定状态根的task-context目录写不可变派生版本及CAS指针，不改源任务/绑定/权限。返回路径、SHA、版本、UTF-8字节和4KB软预算提示；32KB投影、128KB单源及聚合上限会明确失败，不截断身份字段。失效锁不自动抢占，须先核原进程结束再按用户授权处理。

已有两个Hook事件只追加核验过的恢复数据，完整三技能仍全部加载，投影另记三技能正式版本、来源路径和SHA锚点。无导出包保持原行为；源或角色SHA变化、身份/root/revision不符或篡改给出有界警告，不沿旧任务执行。当前真人明确新任务/替换/取消优先；状态询问保留在办。投影和原话引用都是数据，不能给转述消息授执行、发布或换绑权，也不能证明交付成功。原source变化后显式重导出，旧包保留。

Review-delta inputs use absolute JSON paths and contain candidateHash, scopeHash, contractHash (SHA-256), grade (R1–R4), consumers, and repository-relative changedPaths. The previous input also needs status=passed and receipt.path/sha256. The actual hashed JSON receipt must independently bind candidateHash, scopeHash, contractHash, consumers, grade, and decision=passed. Missing contract/consumer evidence requires review; matching caller wrappers cannot fill that gap. Identical verified identities with a sufficient prior grade only produce advice to reference the receipt, never an independent review verdict.

Task paths reject empty, dot, and traversal segments and must physically remain within the owner's requirements subtree, including directory links. Checkpoint fields accept exactly one nonempty value on their own LF/CRLF line; duplicates fail explicitly. The local pointer and filesystem owner remain trusted selectors: an operator can replace the pointer with another valid task's bytes. This facility does not guarantee anti-rollback against arbitrary disk rewrites or identify the current task independently of that selector. Verify current human intent and owner records before acting; a terminal task projection never supplies a next action.

```powershell
node D:\Worker\bot-skills\adapters\codex\binding.cjs review-delta --current "D:\owner\current.json" --previous "D:\owner\previous.json"
```

工具结果摘要API `task-context.cjs#summarizeResult` 保留调用方的raw，只投影必要状态/ID/真实UTF-8字节、文本与结构化重复标记，交付仍待操作回执及正文读回。无分项用量时token字段为null并写原因；字节/JS字符均不是token，不承诺节省率。测试入口 `node --test tests/test_task_context.cjs`，纳入Python主套件。

## 固定绑定操作

下面的会话ID必须使用当前宿主实际值。Bot-skills负责现有仓库，自我进化使用独立研究目录；两者都保留在Worker项目。先完成资料清单/资源和单写交接核验，再由已授权的宿主操作者创建/换绑，不从标题或角色定义推断已部署。

```powershell
node D:\Worker\bot-skills\adapters\codex\binding.cjs roles
node D:\Worker\bot-skills\adapters\codex\binding.cjs bind --session "<工程会话ID>" --bot bot-skills --workspace-root "D:\Worker" --project-root "D:\Worker\bot-skills"
node D:\Worker\bot-skills\adapters\codex\binding.cjs bind --session "<研究会话ID>" --bot self-evolution --workspace-root "D:\Worker" --project-root "D:\Worker\.devcodex\bot\self-evolution" --replace
node D:\Worker\bot-skills\adapters\codex\binding.cjs show --session "<会话ID>"
```

绑定后下一次提问会注入角色；要求模型回报实际 sessionId、bot、projectRoot 和加载文件，可验证接入。CLI 的 `show` 只证明记录已保存，不能单独证明桌面端已经加载 hook。

例如开发项目的绑定：

```powershell
node D:\Worker\bot-skills\adapters\codex\binding.cjs bind --session "<开发会话ID>" --bot flowkit --workspace-root "D:\Worker" --project-root "D:\Worker\flowkit" --map "/workspace/flowkit=D:\Worker\flowkit"
```

同一个会话重复相同绑定为幂等操作。角色、宿主工作区、执行目录或映射改变时，须由用户明确要求后加 `--replace`；不会根据消息关键词、任务类型、聊天标题或转述内容自行换绑。`--workspace-root` 省略时默认与 `--project-root` 相同。

```powershell
node D:\Worker\bot-skills\adapters\codex\binding.cjs bind --session "<会话ID>" --bot reviewer --workspace-root "D:\Worker" --project-root "D:\Worker\flowkit" --replace
node D:\Worker\bot-skills\adapters\codex\binding.cjs unbind --session "<会话ID>"
```

解绑只删除指定会话的本地绑定。若绑定损坏或目录已经迁移，先核对再显式 `--replace`，或用 CLI 解绑；目录不符时用户提问会被拦下，所以需在外部终端修正记录。

## 状态和生命周期契约

- 默认状态目录：`$CODEX_HOME/bot-skills/bindings`；未设置 CODEX_HOME 时为 `~/.codex/bot-skills/bindings`。可通过 `BOT_SKILLS_CODEX_STATE_DIR` 指定绝对目录；CLI 与 hook 必须使用同一个值。状态不在插件缓存中，缓存刷新不会删除绑定。
- 每个会话对应一个 SHA-256 文件名，新记录为 schemaVersion=2、sessionId、bot、workspaceRoot、projectRoot、pathMap、updatedAt。旧版1记录读取时按workspaceRoot=projectRoot解释，不自动扩大范围；显式换绑后写入2。不要提交或发布这些本机状态。
- 变更使用会话独占锁和临时文件原子替换；并发写入者返回错误。异常退出留下的 `.lock` 不自动抢占，确认没有写入者后人工清理对应锁文件。
- SessionStart（含 resume、compact）和 UserPromptSubmit 只读取状态，注入 `conventions`、`division`、当前 `role-*` 全文；其他关联技能按任务需要读取。`additionalContextLimit=0` 避免默认截断，因此完整分工表会增加上下文开销。
- 绑定时验证角色存在、目录有效和技能可读，并要求projectRoot位于workspaceRoot内。加载时再次验证；cwd允许精确等于workspaceRoot，或位于projectRoot及其子目录；不能仅因兄弟目录也属于Worker就放行。坏JSON、会话ID不匹配和技能缺失均明确失败。带agent_id的子agent事件不继承主会话绑定。
- 绑定是持久角色配置与指令加载，不是操作系统权限隔离。用户仍能显式修改记录；插件未安装、hooks 未获信任或运行时无法启动 Node 时，适配层无法保证执行，须检查宿主 hook 状态。
- 不依赖或解析 Codex 私有 transcript 数据；只用官方 hook 输入的 session_id、cwd 和 hook_event_name。

## 保持 Grok Bot 兼容

仅根 `plugin.json` 的 `extensions.com.openai.hooks` 引用此目录，没有顶层 `hooks` 或默认 `hooks/hooks.json`，也不向 Cursor 入口添加 hooks。共享 `skills/`、平台发布清单和 Grok 发布调用保持原样。

本地路径通过绑定记录解释，原技能里的`/workspace/...`不替换。Bot-skills的`/workspace/bot-skills`指向其projectRoot；self-evolution只默认映射`/workspace/self-evolution`到研究根，不注入源码别名，也不自动迁移旧projectRoot。其他角色保留插件根的只读解释。其他别名可用--map配置；映射不授予跨项目权限，历史路径仍须核实。

完整conventions/division/当前role仍随会话加载；本次拆分不截断职责或授权正文。新chat/session不会继承旧绑定，压缩/恢复事件仅重读现有绑定；真实宿主冷恢复必须单独验，单元测试不是自动触发证据。

`SendToAgent` 保留原宿主语义；此适配层不提供替代消息服务。需要跨会话交接时，按当前 Codex 可用工具和用户授权处理；没有通信通道时应交付交接内容，不能声称已发送。DevCodex 工作流需按当前宿主配置并验证；角色说明不会自动安装流程或接通独立送审。

## 验证

```powershell
node --test tests/test_codex_binding.cjs
```

覆盖持久恢复、同目录会话隔离、重复绑定与显式换绑、目录限制、损坏记录、未知角色、fork/子 agent 边界、写锁、共享技能字节保持、含空格安装目录以及真实 hook 命令的 stdin/stdout。

官方接口：[Hooks](https://learn.chatgpt.com/docs/hooks)、[插件生命周期 hooks](https://developers.openai.com/plugins/build/plugins)。真实桌面加载与 Grok 实机验证需在各自宿主完成；本地进程测试不能替代该验收。
