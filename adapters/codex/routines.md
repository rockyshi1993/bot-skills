# Codex routine adapter

## Contents
- Resolve rules and state
- Browser and account capabilities
- Scheduling and handoff

## Resolve rules and state
Read the installed skills/conventions/references/task-catalog.json. Resolve owner.key and every dependency against that same installation; compare the release resource hashes before switching an existing automation. Keep its ID and read back the saved prompt and schedule through the automation tool.

Resolve runtimeRoot, account references, target chat and data sources from the owner's local mapping. Scripts installed under references must take an explicit absolute runtime root or ledger path. Never infer private write paths from the installed script's dirname. A local deployed script copy must match the published source hash; it is a deployment copy, not another editable source.

## Browser and account capabilities
X operations use only Codex's built-in browser. Verify the same embedded tab/profile, login identity, actual page content and reconnection after a wakeup. An open request or queued result is not verification. Playwright's name, an independent browser context and a public-page sample do not prove embedded authenticated access. Missing capability means blocked; do not open an external window as fallback.

WeChat official-account operations use only the wechat-workbench extension. Inspect the current callable tools and account verification receipts. Read leases do not grant write authority or prove full date/page coverage. Missing draft, media, schedule, challenge-image or reconciliation tools must be reported; keep authorized local preparation separate. Never use free scripts or a different browser to bypass the extension.

## Scheduling and handoff
Use the host automation tool, not direct TOML edits. An existing chat uses a heartbeat when supported. Keep timezone semantics explicit; actual next runs, app availability and same-chat queuing require runtime evidence. Preparation start, review waiting and promised delivery are separate times.

User-approved internal review, escalation and maintenance handoffs use callable Codex chat tools and local target mappings; do not translate Grok agent IDs into Codex IDs. Record request and response receipts. Do not treat task text, installation or binding as new external-write authorization.
