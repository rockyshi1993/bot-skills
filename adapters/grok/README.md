# Grok routine adapter

## Contents
- Source and deployment
- Runtime mapping

## Source and deployment
Use the same published role-attached references and task catalog as other hosts. Preserve the existing plugin/global-skill installation flow. Verify attached documents, scripts, schemas and dependency hashes after distribution; copying only SKILL.md is insufficient. A Codex installation receipt does not verify Grok deployment.

## Runtime mapping
Resolve box paths, account references, routine IDs, message destinations and private state locally. Keep old task snapshots as history; verify actual old scheduling and in-flight actions before switching hosts. Use existing Grok scheduling and message interfaces only when available and authorized. Do not inherit Codex thread IDs or claim that SendToAgent is implemented by the Codex binding adapter.

WeChat platform actions still require wechat-workbench. When that extension is unavailable on the host, record blocked capability and retain local preparation. The X built-in-browser restriction is conditional on the Codex host; no host may expand account-write permissions from task migration alone.
