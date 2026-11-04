// Read/draft runtime only. No browser launches, network writes or scheduler mutations.
const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const { readJson, transact } = require('./runtime-store.cjs');
const { schedules, wall, slotsBetween, schedulePlan, HOUR } = require('./runtime-schedule.cjs');
const LEASE = 30 * 60000;
const INDEPENDENT = 'five-independent';
function validateMode(config) {
  if (config.schedulingMode === undefined || config.schedulingMode === 'legacy-merged') return;
  if (config.schedulingMode !== INDEPENDENT) throw new Error('UNKNOWN_SCHEDULING_MODE');
  const ids = Object.keys(schedules).map(key => config.automationIds?.[key]);
  if (ids.some(id => typeof id !== 'string' || !id.trim() || id !== id.trim())
    || new Set(ids).size !== 5 || !Array.isArray(config.physicalCarriers)
    || config.physicalCarriers.length !== 5 || new Set(config.physicalCarriers).size !== 5
    || ids.some(id => !config.physicalCarriers.includes(id))
    || !Array.isArray(config.mergedPhysicalIds) || config.mergedPhysicalIds.length
    || config.executionCarrier !== undefined || config.dispatcherId !== undefined) throw new Error('FIVE_INDEPENDENT_CARRIERS_REQUIRED');
}
function executionKey(config, scope, key) {
  validateMode(config);
  if (config.schedulingMode !== INDEPENDENT) return null;
  if (!scope || !Object.hasOwn(schedules, scope.key)
    || config.automationIds[scope.key] !== scope.physicalId || (key && key !== scope.key)) throw new Error('INDEPENDENT_SCOPE_REQUIRED');
  return scope.key;
}
function relevantSignal(id, key) {
  return !key || id === 'host-timezone' || ['business/', 'missed/', 'attempt-limit/'].some(prefix => id === prefix + key);
}
function initial(now, config) {
  return { schemaVersion: 2, revision: 0, cutoverAt: now, scannedThrough: now,
    config, slots: {}, cursors: {}, snapshots: {}, signals: {}, active: null,
    schedule: null, platform: null, events: [], historicalSentIds: null };
}
function event(s, now, type, detail) {
  s.events.push({ at: now, type, detail });
  // Events are audit metadata; full per-slot attempts and results remain in slots.
  if (s.events.length > 500) s.events.splice(0, s.events.length - 500);
}
function signal(s, now, id, fingerprint) {
  const old = s.signals[id];
  s.signals[id] = { fingerprint, firstObservedAt: old?.fingerprint === fingerprint ? old.firstObservedAt : now,
    lastObservedAt: now, receipt: old?.fingerprint === fingerprint ? old.receipt : null };
  return { id, fingerprint, notify: !s.signals[id].receipt };
}
function expire(s, now) {
  if (s.active && s.active.until <= now) {
    const row = s.slots[s.active.id];
    if (row) { row.attempts.at(-1).outcome = 'lease-expired'; event(s, now, 'lease-expired', s.active.id); }
    s.active = null;
  }
}
function scan(s, now, onlyKey = null) {
  if (now < s.scannedThrough) throw new Error('CLOCK_MOVED_BACKWARDS');
  const from = Math.max(s.cutoverAt, now - 8 * 24 * HOUR);
  if (s.scannedThrough < from) event(s, now, 'missed-gap', { from: s.scannedThrough, through: from });
  for (const key of Object.keys(schedules)) {
    if (onlyKey && key !== onlyKey) continue;
    for (const slot of slotsBetween(key, from, now)) {
      if (!s.slots[slot.id]) s.slots[slot.id] = { ...slot, phase: 'pending', attempts: [], generated: null,
        delivery: { state: 'not-started' }, delayedExecutionCount: 0 };
    }
  }
  for (const row of Object.values(s.slots)) {
    if (onlyKey && row.key !== onlyKey) continue;
    if (row.deadline <= now && !row.generated && !['merged', 'missed', 'completed'].includes(row.phase)
      && s.active?.id !== row.id) {
      row.phase = 'missed'; event(s, now, 'missed', row.id);
      signal(s, now, 'missed/' + row.key, row.id);
    }
  }
  s.scannedThrough = now;
}
function artifact(root, relative) {
  const outputRoot = fs.realpathSync(path.join(root, 'outputs')) + path.sep;
  const file = fs.realpathSync(path.resolve(root, relative || ''));
  if (!file.startsWith(outputRoot) || !fs.statSync(file).isFile()) throw new Error('OUTPUT_ARTIFACT_REQUIRED');
  const bytes = fs.readFileSync(file);
  return { path: path.relative(root, file), sha256: crypto.createHash('sha256').update(bytes).digest('hex') };
}
function withState(root, now, fn) {
  return transact(root, s => {
    if (!s || s.schemaVersion !== 2) throw new Error('RUN_INIT_FIRST');
    expire(s, now);
    const value = fn(s);
    return { state: s, value };
  });
}
function init(root, now, config) {
  if (!config || !config.account || !config.threadId || !config.owner || !config.automationIds) throw new Error('HOST_CONFIG_REQUIRED');
  validateMode(config);
  return transact(root, s => {
    if (s) return { state: s, value: { initialized: true, existing: true, cutoverAt: s.cutoverAt } };
    const state = initial(now, config);
    return { state, value: { initialized: true, cutoverAt: now, historicalSentIds: null } };
  });
}
function configure(root, config, now) {
  validateMode(config || {});
  if (config?.schedulingMode !== INDEPENDENT) throw new Error('FIVE_INDEPENDENT_CARRIERS_REQUIRED');
  return transact(root, s => {
    if (!s || s.schemaVersion !== 2) throw new Error('RUN_INIT_FIRST');
    const mutable = new Set(['schedulingMode', 'automationIds', 'physicalCarriers', 'mergedPhysicalIds', 'executionCarrier', 'dispatcherId']);
    for (const key of new Set([...Object.keys(s.config), ...Object.keys(config)])) {
      if (!mutable.has(key) && JSON.stringify(s.config[key]) !== JSON.stringify(config[key])) throw new Error('CONFIG_IDENTITY_CHANGE_REFUSED');
    }
    if (Object.entries(s.config.automationIds).some(([key, id]) => config.automationIds[key] !== id)) throw new Error('AUTOMATION_IDS_MUST_BE_RETAINED');
    const changed = JSON.stringify(s.config) !== JSON.stringify(config);
    if (changed) {
      s.config = structuredClone(config); s.schedule = null;
      event(s, now, 'configuration-migrated', { schedulingMode: INDEPENDENT });
    }
    return { state: s, unchanged: !changed, value: { configured: true, changed, cutoverAt: s.cutoverAt, schedulingMode: INDEPENDENT } };
  });
}
function plan(root, now, hostZone = Intl.DateTimeFormat().resolvedOptions().timeZone, scope) {
  return withState(root, now, s => {
    const key = executionKey(s.config, scope);
    if (hostZone !== 'Asia/Shanghai') return { blocked: true, reason: 'host-timezone-changed', alert: signal(s, now, 'host-timezone', hostZone) };
    if (s.signals['host-timezone'] && s.signals['host-timezone'].fingerprint !== 'recovered') signal(s, now, 'host-timezone', 'recovered');
    scan(s, now, key);
    const due = [...new Set(Object.values(s.slots).filter(r => !r.generated && !['completed', 'merged', 'missed'].includes(r.phase)
      && (!key || r.key === key) && r.deadline > now && (!r.retryAt || r.retryAt <= now)).map(r => r.key))];
    const next = schedulePlan(now, s.config.schedulingMode);
    const deliveries = Object.values(s.slots).filter(r => (!key || r.key === key) && r.generated && r.phase !== 'completed')
      .map(r => ({ id: r.id, generated: r.generated, delivery: r.delivery }));
    return { due, deliveries, active: s.active, scheduleNeedsUpdate: s.schedule?.key !== next.key,
      schedule: next, scope: key ? { key, physicalId: scope.physicalId } : null,
      alerts: Object.entries(s.signals).filter(([id, v]) => relevantSignal(id, key) && !v.receipt).map(([id, v]) => ({ id, ...v })) };
  });
}
function claim(root, key, now, hostZone = Intl.DateTimeFormat().resolvedOptions().timeZone, scope) {
  if (!schedules[key]) throw new Error('UNKNOWN_TASK');
  return withState(root, now, s => {
    const onlyKey = executionKey(s.config, scope, key);
    if (hostZone !== 'Asia/Shanghai') return { acquired: false, reason: 'host-timezone-changed', alert: signal(s, now, 'host-timezone', hostZone) };
    scan(s, now, onlyKey);
    if (s.active) return { acquired: false, reason: 'job-lease-busy', until: s.active.until };
    const candidates = Object.values(s.slots).filter(r => r.key === key && !r.generated && !['completed', 'merged', 'missed'].includes(r.phase)
      && r.deadline > now && (!r.retryAt || r.retryAt <= now));
    candidates.sort((a, b) => b.at - a.at);
    const row = candidates[0];
    if (!row) return { acquired: false, due: false, reason: 'no-eligible-slot' };
    if (row.attempts.length >= 5) return { acquired: false, reason: 'attempt-limit', alert: signal(s, now, 'attempt-limit/' + key, row.id) };
    if (key === 'interaction-check' && !row.generated) {
      for (const old of candidates.slice(1)) {
        if (!old.generated) { old.phase = 'merged'; old.mergedInto = row.id; event(s, now, 'merged-interval', old.id); }
      }
    }
    if (now - row.at >= 30 * 60000 && !row.generated) row.delayedExecutionCount = 1;
    const token = crypto.randomUUID();
    row.attempts.push({ attempt: row.attempts.length + 1, token, at: now, outcome: 'running' });
    row.phase = row.generated ? 'generated' : 'running';
    s.active = { id: row.id, token, until: now + LEASE };
    const cursor = s.cursors[key] || null;
    return { acquired: true, due: true, key, id: row.id, slot: row.slot, token,
      attempt: row.attempts.length, leaseUntil: s.active.until, plannedAt: row.at, deadline: row.deadline,
      delayed: row.delayedExecutionCount === 1, generated: row.generated, delivery: row.delivery,
      readInterval: { from: cursor?.through || null, through: now, baselineOnly: !cursor },
      artifactPath: `outputs/${key}/${row.slot}.md` };
  });
}
function leased(s, token, now) {
  if (!s.active || s.active.token !== token || s.active.until <= now) throw new Error('STALE_LEASE');
  return s.slots[s.active.id];
}
function renew(root, token, now, scope) {
  return withState(root, now, s => { const row = leased(s, token, now); executionKey(s.config, scope, row.key); s.active.until = now + LEASE; return s.active; });
}
function generate(root, token, relative, data, now, scope) {
  const proof = artifact(root, relative);
  return withState(root, now, s => {
    const row = leased(s, token, now);
    executionKey(s.config, scope, row.key);
    const expected = path.normalize(`outputs/${row.key}/${row.slot}.md`);
    if (proof.path !== expected) throw new Error('SLOT_ARTIFACT_PATH_MISMATCH');
    if (row.generated && row.generated.sha256 !== proof.sha256) throw new Error('GENERATED_ARTIFACT_CHANGED');
    if (!data || !['draft', 'report', 'no-change'].includes(data.kind)) throw new Error('GENERATION_KIND_REQUIRED');
    const freshRead = s.platform?.readVerified === true && now >= s.platform.observedAt && now - s.platform.observedAt <= 15 * 60000;
    if (row.key === 'growth-weekly' && !freshRead) {
      row.phase = 'blocked'; row.retryAt = now + 30 * 60000;
      Object.assign(row.attempts.at(-1), { outcome: 'blocked', blocker: 'codex-embedded-unverified', evidence: proof });
      s.active = null;
      return { outcome: 'blocked', id: row.id, alert: signal(s, now, 'business/' + row.key, 'codex-embedded-unverified') };
    }
    if (row.key === 'growth-weekly' && data.kind !== 'report') throw new Error('GROWTH_WEEKLY_REPORT_REQUIRED');
    if (data.kind === 'no-change' && (data.coverage?.complete !== true || !freshRead)) throw new Error('NO_CHANGE_REQUIRES_COMPLETE_READ');
    if (data.coverage?.complete) {
      const p = s.platform;
      if (!p || !p.readVerified || now - p.observedAt > 15 * 60000) throw new Error('FRESH_EMBEDDED_READ_PROOF_REQUIRED');
      if (!Number.isFinite(data.coverage.through) || data.coverage.through > now || data.coverage.through > p.observedAt) throw new Error('INVALID_COVERAGE_END');
      const previous = s.cursors[row.key];
      if (previous && data.coverage.through < previous.through) throw new Error('CURSOR_REGRESSION');
      if (previous && data.coverage.from !== previous.through) throw new Error('CURSOR_GAP');
      s.cursors[row.key] = { through: data.coverage.through, latestVerifiedId: data.coverage.latestVerifiedId || null };
    }
    row.generated = { ...proof, kind: data.kind, at: now, coverage: data.coverage || null };
    row.phase = 'generated'; row.attempts.at(-1).outcome = 'generated';
    if (s.signals['missed/' + row.key]?.fingerprint !== undefined && s.signals['missed/' + row.key].fingerprint !== 'recovered') signal(s, now, 'missed/' + row.key, 'recovered');
    if (data.kind === 'no-change') { row.phase = 'completed'; row.delivery = { state: 'not-required' }; }
    s.active = null;
    return { id: row.id, generated: row.generated, delivery: row.delivery };
  });
}
function beginDelivery(root, id, now, scope) {
  return withState(root, now, s => {
    const row = s.slots[id];
    executionKey(s.config, scope, row?.key);
    if (s.config.schedulingMode === INDEPENDENT && !row) throw new Error('GENERATION_REQUIRED');
    if (!row?.generated) throw new Error('GENERATION_REQUIRED');
    if (row.delivery.state !== 'not-started') return { send: false, reason: row.delivery.state === 'acknowledged' ? 'already-delivered' : 'reconcile-thread-first', delivery: row.delivery };
    if (artifact(root, row.generated.path).sha256 !== row.generated.sha256) throw new Error('GENERATED_ARTIFACT_CHANGED');
    row.delivery = { state: 'sending', id: crypto.randomUUID(), preparedAt: now, artifactHash: row.generated.sha256 };
    event(s, now, 'delivery-prepared', id);
    return { send: true, id, delivery: row.delivery, artifact: row.generated.path };
  });
}
function ackDelivery(root, id, deliveryId, receipt, now, scope) {
  return withState(root, now, s => {
    const row = s.slots[id];
    executionKey(s.config, scope, row?.key);
    if (!row?.generated || row.delivery.id !== deliveryId) throw new Error('DELIVERY_ID_MISMATCH');
    if (row.delivery.artifactHash !== row.generated.sha256
      || artifact(root, row.generated.path).sha256 !== row.generated.sha256) throw new Error('GENERATED_ARTIFACT_CHANGED');
    if (!receipt?.startsWith(`thread:${s.config.threadId}/message:`) || receipt.endsWith('/message:')) throw new Error('VERIFIED_THREAD_MESSAGE_RECEIPT_REQUIRED');
    if (row.delivery.receipt && row.delivery.receipt !== receipt) throw new Error('DELIVERY_RECEIPT_ALREADY_SET');
    row.delivery = { ...row.delivery, state: 'acknowledged', receipt, at: now }; row.phase = 'completed';
    return row.delivery;
  });
}
function block(root, token, code, relative, now, scope) {
  if (!code || typeof code !== 'string') throw new Error('BLOCKER_CODE_REQUIRED');
  const proof = artifact(root, relative);
  return withState(root, now, s => {
    const row = leased(s, token, now);
    executionKey(s.config, scope, row.key);
    row.phase = 'blocked'; row.retryAt = now + 30 * 60000;
    row.attempts.at(-1).outcome = 'blocked'; row.attempts.at(-1).blocker = code;
    row.attempts.at(-1).evidence = proof;
    const alert = signal(s, now, 'business/' + row.key, code);
    s.active = null; return { outcome: 'blocked', id: row.id, alert };
  });
}
function observePlatform(root, proof, now) {
  return withState(root, now, s => {
    if (proof.provider !== 'codex-embedded' || !proof.tabId || !proof.profileId || !proof.toolReceipt
      || proof.account !== s.config.account || proof.loginVerified !== true || proof.readVerified !== true
      || !/^https:\/\/(www\.)?x\.com(\/|$)/.test(proof.url || '')
      || !Number.isFinite(proof.observedAt) || proof.observedAt > now || now - proof.observedAt > 15 * 60000) throw new Error('EMBEDDED_PROOF_REQUIRED');
    if (s.platform && (s.platform.tabId !== proof.tabId || s.platform.profileId !== proof.profileId)) throw new Error('EXPLICIT_REBIND_REQUIRED');
    s.platform = { ...proof };
    const p = wall(proof.observedAt, 'Asia/Shanghai'), key = `${p.year}-${p.month}-${p.day}`;
    if (proof.metrics && !s.snapshots[key]) {
      for (const name of ['followers', 'following', 'posts']) if (!Number.isInteger(proof.metrics[name]) || proof.metrics[name] < 0) throw new Error('INVALID_METRIC');
      s.snapshots[key] = { at: proof.observedAt, account: proof.account, metrics: proof.metrics, source: proof.url, tabId: proof.tabId };
    }
    for (const id of Object.keys(s.signals).filter(k => k.startsWith('business/'))) {
      if (s.signals[id].fingerprint === 'codex-embedded-unverified') signal(s, now, id, 'recovered');
    }
    return { verified: true, snapshotDate: key, alerts: Object.entries(s.signals).filter(([, v]) => !v.receipt) };
  });
}
function ackAlert(root, id, fingerprint, receipt, now, scope) {
  return withState(root, now, s => {
    const key = executionKey(s.config, scope);
    if (!relevantSignal(id, key)) throw new Error('INDEPENDENT_SCOPE_REQUIRED');
    const prefix = `thread:${s.config.threadId}/message:`;
    if (!s.signals[id] || s.signals[id].fingerprint !== fingerprint || typeof receipt !== 'string'
      || !receipt.startsWith(prefix) || !/^[A-Za-z0-9_-]+$/.test(receipt.slice(prefix.length))) throw new Error('ALERT_RECEIPT_REQUIRED');
    s.signals[id].receipt = receipt; return { acknowledged: true, id };
  });
}
function ackSchedule(root, evidence, now) {
  return withState(root, now, s => {
    const expected = schedulePlan(now, s.config.schedulingMode);
    if (evidence.key !== expected.key || evidence.hostZone !== 'Asia/Shanghai') throw new Error('STALE_SCHEDULE_PROJECTION');
    if (s.config.schedulingMode === INDEPENDENT && (!Array.isArray(evidence.tasks)
      || evidence.tasks.length !== expected.updates.length
      || new Set(evidence.tasks.map(t => t?.key)).size !== expected.updates.length)) throw new Error('SCHEDULE_READBACK_REQUIRED');
    for (const row of expected.updates) {
      const found = evidence.tasks?.find(t => t.key === row.key);
      if (!found || found.id !== s.config.automationIds[row.key] || found.rrule !== row.rrule
        || found.targetThreadId !== s.config.threadId || found.status !== 'ACTIVE'
        || typeof found.configurationHash !== 'string' || !/^[a-f0-9]{64}$/.test(found.configurationHash)) throw new Error('SCHEDULE_READBACK_REQUIRED');
    }
    s.schedule = { ...evidence, acknowledgedAt: now }; return { acknowledged: true, schedule: s.schedule };
  });
}
function main(argv) {
  const rootIndex = argv.indexOf('--runtime-root');
  const explicitRoot = rootIndex >= 0 ? argv[rootIndex + 1] : null;
  if (!explicitRoot || !path.isAbsolute(explicitRoot)) throw new Error('EXPLICIT_ABSOLUTE_RUNTIME_ROOT_REQUIRED');
  const ROOT = fs.realpathSync(explicitRoot);
  if (/[\\/]skills([\\/]|$)|[\\/]plugins[\\/]cache([\\/]|$)/i.test(ROOT)) throw new Error('SHARED_PACKAGE_CANNOT_OWN_RUNTIME_STATE');
  argv = argv.filter((_, index) => index !== rootIndex && index !== rootIndex + 1);
  const [op, ...args] = argv, get = f => { const i = args.indexOf(f); return i < 0 ? undefined : args[i + 1]; };
  const now = Date.now();
  if (args.includes('--at') || args.includes('--root')) throw new Error('PRODUCTION_CLOCK_AND_ROOT_ARE_FIXED');
  const data = () => readJson(path.resolve(ROOT, get('--file') || ''));
  const scope = { key: get('--key'), physicalId: get('--physical-id') };
  switch (op) {
    case 'init': return init(ROOT, now, data());
    case 'config-migrate': return configure(ROOT, data(), now);
    case 'plan': return plan(ROOT, now, undefined, scope);
    case 'claim': return claim(ROOT, args[0], now, undefined, scope);
    case 'renew': return renew(ROOT, args[0], now, scope);
    case 'generate': return generate(ROOT, args[0], get('--artifact'), data(), now, scope);
    case 'block': return block(ROOT, args[0], get('--code'), get('--artifact'), now, scope);
    case 'delivery-begin': return beginDelivery(ROOT, args[0], now, scope);
    case 'delivery-ack': return ackDelivery(ROOT, args[0], get('--delivery-id'), get('--receipt'), now, scope);
    case 'alert-ack': return ackAlert(ROOT, args[0], get('--fingerprint'), get('--receipt'), now, scope);
    case 'platform-observe': return observePlatform(ROOT, data(), now);
    case 'schedule-ack': return ackSchedule(ROOT, data(), now);
    case 'status': return readJson(path.join(ROOT, 'data', 'runtime-v2.json'));
    default: throw new Error('UNKNOWN_OPERATION');
  }
}
if (require.main === module) {
  try { console.log(JSON.stringify(main(process.argv.slice(2)))); }
  catch (e) { console.error(e.message); process.exitCode = 1; }
}
module.exports = { init, configure, plan, claim, renew, generate, beginDelivery, ackDelivery, block, observePlatform, ackAlert, ackSchedule, main };
