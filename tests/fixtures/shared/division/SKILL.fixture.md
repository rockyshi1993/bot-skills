---
name: division
description: 全体 bot 的共享分工表。收到任务、不确定该谁做或要找协作者时读：按路由表定主责（primary）和协作者；只有管理员能改。
version: 0.1.0
applies_to: 0.1.0
updated: 2026-10-31
---
# 共享分工（U1）

> 草稿：bot 名是占位（AD-11），平台发布前由管理员按在用 bot 名单替换并跑 `tools/validate.py division`。

## 路由表

| task_type | trigger | primary | collaborators | note | status |
|---|---|---|---|---|---|
| example-research | 需要查资料、汇总来源 | bot-a | bot-b | — | active |
| example-writing | 需要起草对外文字 | bot-b | — | 涉及调研时 bot-a 协作 | active |
| drill-load | 演练专用 | drill | — | — | drill |

## 责任描述

### bot-a
- 状态：active
- 职责范围：调研与资料汇总
- 依赖声明：无
- 对应路由表行：example-research

### bot-b
- 状态：active
- 职责范围：对外文字起草
- 依赖声明：无
- 对应路由表行：example-writing
