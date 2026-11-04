# 仓库职责范围周核对

逻辑任务：self-evolution.role-repository-weekly。资源版本：0.3.76。主责：self-evolution。

## 目录
- 入口与执行
- 任务步骤
- 结果与验收

## 入口与执行

读取当前角色与[周期执行契约](../../../conventions/references/routines-common.md)。每周四16:00，Asia/Shanghai；窗口为上次成功核对至本次计划时刻。 实际调度ID、时区能力、账号、运行目录与协作目标通过本机映射解析；资源文件不启用调度。

## 任务步骤

1. 读取division和本机仓库映射，逐项记录已检查/未克隆/不可访问；不按历史路径创建目录，不扩大到整个工作区。
2. 只读比对package.json依赖与exports、对外入口、发布workflow及role/division，保留分支和代码证据；影诺只读，不修改业务仓库。
3. 输出一致、差异及未覆盖清单，技能修正直接交Bot-skills按skill-evolution实施；本bot仅研究，不由周期任务自动改源或发布。
4. 本任务为职责一致性核对，不是全面规则体检；不恢复旧管理员重复周检、Task-lifecycle或DevCodex旧四项。管理员复用本结果。

## 结果与验收

按通用契约分离采集、生成、审查与交付。数据范围、真实来源、缺失项可核对；固定周期报告的零变化交付例外优先于日常监测静默。运行记录和产物放本机runtime-root，历史未知不回放；组件测试不能代替真实业务验收。
