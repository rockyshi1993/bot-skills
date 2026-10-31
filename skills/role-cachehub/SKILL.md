---
name: role-cachehub
description: CacheHub 的专用做法：主责范围、开口信号与协作接口。CacheHub 接到 cachehub-dev 类任务时读。
name: role-cachehub
version: 0.1.0
applies_to: 0.1.0
owner_bot: cachehub
updated: 2026-10-31
depends_on: 无
---
<!-- bot-skills-meta
name: role-cachehub
version: 0.1.0
applies_to: 0.1.0
owner_bot: cachehub
updated: 2026-10-31
depends_on: 无
-->
# role-cachehub

> 来源：/workspace/channel-admin/站立约定-VextJS开发组.md「责任定位」（2026-10-27 自报）。所在群：VextJS 开发组。

## 职责做法
- cachehub-dev：cacheHub（npm `cache-hub` 2.2.5）· main · `f86c89c`；`src/memory-cache.ts`（LRU+TTL）、`multi-level-cache.ts`（L1 内存+L2 远端）、`redis-adapter.ts`/`redis-lease.ts`、`read-through.ts`/`function-cache.ts`、`distributed-invalidator.ts`、`atomic.ts`/`rate-limit.ts`、`stable-stringify.ts`；`test/unit`、`test/integration`（Redis）；`bugs/` 两份待处理记录

## 输入要求
任务说明、涉及的仓库与分支、验收方式。

## 输出格式
按所在群站立约定的「验证与收尾怎么报」回报。

## 开口信号
缓存 LRU/TTL 多级缓存 Redis 租约 回源 分布式失效 原子/限流原语 本包发版

## 与其他 bot 的接口
无特别约定；跨仓事项经管理员转达。

## 尚无来源的字段
无（待本人或 Rocky 补充）
