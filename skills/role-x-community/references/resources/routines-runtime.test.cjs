const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { spawn } = require('node:child_process');
const R = require('./routines-runtime.cjs');
const { readJson, transact } = require('./runtime-store.cjs');
const S = require('./runtime-schedule.cjs');
const T = s => Date.parse(s);
const cfg = { owner: 'fixture', account: '@fixture', threadId: 'fixture-thread', automationIds: {
  'news-digest': 'digest-id', 'interaction-check': 'dispatch-id' } };
function fixture(at = '2026-11-01T00:00:00Z') {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'x-runtime-v2-'));
  fs.mkdirSync(path.join(root, 'outputs'));
  R.init(root, T(at), cfg); return root;
}
const state = root => readJson(path.join(root, 'data/runtime-v2.json'));
function file(root, claim, content = 'verified local draft') {
  const target = path.join(root, claim.artifactPath); fs.mkdirSync(path.dirname(target), { recursive: true });
  fs.writeFileSync(target, content); return claim.artifactPath;
}
function proof(now, metrics = { followers: 5, following: 10, posts: 15 }) {
  return { provider: 'codex-embedded', tabId: 'fixture-tab', profileId: 'fixture-profile',
    toolReceipt: 'fixture-only-read', account: '@fixture', url: 'https://x.com/fixture', loginVerified: true, readVerified: true, observedAt: now, metrics };
}
test('crashed generation lease can resume, stale worker is fenced, jobs serialize', () => {
  const root = fixture(); const at = T('2026-11-04T17:00:00Z');
  const first = R.claim(root, 'daily-post-draft', at, 'Asia/Shanghai');
  assert(first.acquired); assert.equal(R.claim(root, 'interaction-check', at + 1000, 'Asia/Shanghai').reason, 'job-lease-busy');
  const next = R.claim(root, 'daily-post-draft', at + 31 * 60000, 'Asia/Shanghai');
  assert(next.acquired); assert.equal(next.attempt, 2); assert.notEqual(next.token, first.token);
  const artifact = file(root, next);
  assert.throws(() => R.generate(root, first.token, artifact, { kind: 'draft' }, at + 32 * 60000), /STALE_LEASE/);
  assert.equal(R.generate(root, next.token, artifact, { kind: 'draft' }, at + 32 * 60000).generated.kind, 'draft');
});
test('generation before and after interruption is reused; delivery uncertainty never automatically resends', () => {
  const root = fixture(); const at = T('2026-11-04T17:00:00Z');
  const first = R.claim(root, 'daily-post-draft', at, 'Asia/Shanghai'); const artifact = file(root, first);
  const resumed = R.claim(root, 'daily-post-draft', at + 31 * 60000, 'Asia/Shanghai');
  assert(fs.existsSync(path.join(root, resumed.artifactPath)));
  const g = R.generate(root, resumed.token, artifact, { kind: 'draft' }, at + 32 * 60000);
  assert.equal(R.claim(root, 'daily-post-draft', at + 33 * 60000, 'Asia/Shanghai').acquired, false);
  const delivery = R.beginDelivery(root, g.id, at + 33 * 60000); assert(delivery.send);
  assert.equal(R.beginDelivery(root, g.id, at + 34 * 60000).reason, 'reconcile-thread-first');
  assert.throws(() => R.ackDelivery(root, g.id, delivery.delivery.id, 'unverified', at + 35 * 60000));
  R.ackDelivery(root, g.id, delivery.delivery.id, 'thread:fixture-thread/message:real-fixture-id', at + 35 * 60000);
  assert.equal(R.beginDelivery(root, g.id, at + 36 * 60000).reason, 'already-delivered');
});
test('weekly/long report has one controlled delayed execution within 24h, then missed', () => {
  const root = fixture(); const at = T('2026-11-02T01:00:00Z');
  const late = R.claim(root, 'growth-weekly', at + 6 * S.HOUR, 'Asia/Shanghai');
  assert(late.acquired && late.delayed); assert.equal(state(root).slots[late.id].delayedExecutionCount, 1);
  const retry = R.claim(root, 'growth-weekly', at + 7 * S.HOUR, 'Asia/Shanghai');
  assert(retry.acquired); assert.equal(state(root).slots[retry.id].delayedExecutionCount, 1);
  R.plan(root, at + 25 * S.HOUR, 'Asia/Shanghai');
  assert.equal(state(root).slots[late.id].phase, 'missed');
  assert(state(root).signals['missed/growth-weekly']);
});
test('interaction backlog merges once and does not invent coverage cursor', () => {
  const root = fixture('2026-11-04T16:00:00Z');
  const claim = R.claim(root, 'interaction-check', T('2026-11-04T20:00:00Z'), 'Asia/Shanghai');
  assert(claim.acquired); assert(claim.readInterval.baselineOnly); assert.equal(claim.readInterval.from, null);
  assert(Object.values(state(root).slots).filter(r => r.key === 'interaction-check' && r.phase === 'merged').length >= 3);
  assert.equal(Object.keys(state(root).cursors).length, 0);
});
test('weekly cannot suppress delivery with no-change or complete without actual read evidence', () => {
  const root = fixture(), at = T('2026-11-02T01:00:00Z');
  const c = R.claim(root, 'growth-weekly', at, 'Asia/Shanghai');
  const relative = file(root, c, 'zero growth or low sample report');
  const rejected = R.generate(root, c.token, relative, { kind: 'no-change' }, at + 1000);
  assert.equal(rejected.outcome, 'blocked');
  assert.equal(state(root).slots[c.id].phase, 'blocked');
  assert.equal(state(root).slots[c.id].generated, null);
  assert.equal(state(root).slots[c.id].delivery.state, 'not-started');
  const later = at + 31 * 60000;
  R.observePlatform(root, proof(later), later);
  const retry = R.claim(root, 'growth-weekly', later, 'Asia/Shanghai');
  assert.throws(() => R.generate(root, retry.token, relative, { kind: 'no-change' }, later + 1000), /REPORT_REQUIRED/);
  const result = R.generate(root, retry.token, relative, { kind: 'report' }, later + 2000);
  assert.equal(result.delivery.state, 'not-started');
  assert.equal(state(root).slots[c.id].phase, 'generated');
  assert(R.beginDelivery(root, c.id, later + 3000).send);
});
test('empty or mismatched alert receipts never suppress notifications', () => {
  const root = fixture(), at = T('2026-11-04T17:00:00Z');
  const a = R.plan(root, at, 'Europe/London').alert;
  for (const receipt of ['thread:fixture-thread/message:', 'thread:fixture-thread/message:   ', 'thread:other/message:id']) {
    assert.throws(() => R.ackAlert(root, a.id, a.fingerprint, receipt, at + 1000), /ALERT_RECEIPT_REQUIRED/);
  }
  assert.throws(() => R.ackAlert(root, 'another-alert', a.fingerprint, 'thread:fixture-thread/message:id', at + 1000), /ALERT_RECEIPT_REQUIRED/);
  assert.throws(() => R.ackAlert(root, a.id, 'another-fingerprint', 'thread:fixture-thread/message:id', at + 1000), /ALERT_RECEIPT_REQUIRED/);
  assert.equal(state(root).signals[a.id].receipt, null);
  assert(R.plan(root, at + 2000, 'Europe/London').alert.notify);
});
test('blocked retry, fingerprint receipt, changed fault and recovery are distinct', () => {
  const root = fixture(); const at = T('2026-11-04T17:00:00Z');
  const c = R.claim(root, 'daily-post-draft', at, 'Asia/Shanghai');
  const b = R.block(root, c.token, 'codex-embedded-unverified', file(root, c, 'blocked'), at + 1000); assert(b.alert.notify);
  R.ackAlert(root, b.alert.id, b.alert.fingerprint, 'thread:fixture-thread/message:notice', at + 2000);
  assert.equal(R.claim(root, 'daily-post-draft', at + 10 * 60000, 'Asia/Shanghai').acquired, false);
  const retry = R.claim(root, 'daily-post-draft', at + 32 * 60000, 'Asia/Shanghai'); assert(retry.acquired);
  const b2 = R.block(root, retry.token, 'codex-embedded-unverified', retry.artifactPath, at + 33 * 60000); assert.equal(b2.alert.notify, false);
  R.observePlatform(root, proof(at + S.HOUR), at + S.HOUR);
  assert.equal(state(root).signals[b.alert.id].fingerprint, 'recovered'); assert.equal(state(root).signals[b.alert.id].receipt, null);
});
test('embedded identity gate, daily dated snapshots and cursor advancement require actual read evidence', () => {
  const root = fixture(); const at = T('2026-11-04T17:00:00Z');
  assert.throws(() => R.observePlatform(root, { ...proof(at), provider: 'playwright-independent' }, at));
  assert.throws(() => R.observePlatform(root, { ...proof(at), account: '@other' }, at));
  R.observePlatform(root, proof(at), at);
  R.observePlatform(root, proof(at + 1000, { followers: 6, following: 10, posts: 15 }), at + 1000);
  assert.equal(state(root).snapshots['2026-11-05'].metrics.followers, 5);
  const c = R.claim(root, 'daily-post-draft', at + 2000, 'Asia/Shanghai'); const artifact = file(root, c);
  R.generate(root, c.token, artifact, { kind: 'draft', coverage: { complete: true, through: at, latestVerifiedId: 'observed' } }, at + 3000);
  assert.equal(state(root).cursors['daily-post-draft'].through, at);
});
test('timezone anomaly not silently swallowed; only receipt clears notification', () => {
  const root = fixture(); const at = T('2026-11-04T17:00:00Z');
  const wrong = R.plan(root, at, 'Europe/London'); assert(wrong.blocked && wrong.alert.notify);
  R.ackAlert(root, wrong.alert.id, wrong.alert.fingerprint, 'thread:fixture-thread/message:timezone', at + 1000);
  assert.equal(R.plan(root, at + 2000, 'Europe/London').alert.notify, false);
  assert(R.plan(root, at + 3000, 'Asia/Shanghai').alerts.some(x => x.id === 'host-timezone' && x.fingerprint === 'recovered'));
});
test('cutover does not replay historical slots and pause does not erase histories', () => {
  const root = fixture('2026-11-04T17:01:00Z');
  assert.equal(R.claim(root, 'daily-post-draft', T('2026-11-04T17:02:00Z'), 'Asia/Shanghai').acquired, false);
  assert.equal(state(root).historicalSentIds, null);
  const linkedRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'x-junction-fixture-'));
  fs.symlinkSync(path.join(root, 'data'), path.join(linkedRoot, 'data'), 'junction');
  const unchanged = fs.readFileSync(path.join(root, 'data/runtime-v2.json'), 'utf8');
  assert.throws(() => R.init(linkedRoot, T('2026-11-04T17:03:00Z'), cfg), /REDIRECTION_REFUSED/);
  assert.equal(fs.readFileSync(path.join(root, 'data/runtime-v2.json'), 'utf8'), unchanged);
});
test('invalid/changed artifact and bogus delivery receipt are refused', () => {
  const root = fixture(); const at = T('2026-11-04T17:00:00Z'); const c = R.claim(root, 'daily-post-draft', at, 'Asia/Shanghai');
  assert.throws(() => R.generate(root, c.token, '../not-an-output.md', { kind: 'draft' }, at + 1000));
  const relative = file(root, c); const g = R.generate(root, c.token, relative, { kind: 'draft' }, at + 1000);
  const delivery = R.beginDelivery(root, g.id, at + 2000);
  fs.appendFileSync(path.join(root, relative), ' changed');
  assert.throws(() => R.ackDelivery(root, g.id, delivery.delivery.id, 'thread:fixture-thread/message:fixture', at + 3000), /CHANGED/);
  assert.equal(state(root).slots[g.id].delivery.state, 'sending');
});
test('seasonal next-slot projections change before the first post-DST target', () => {
  const beforeSpring = S.schedulePlan(T('2027-03-14T06:00:00Z')); // LA Sat22:00, next 08:00 is PDT.
  assert.equal(beforeSpring.interactionOffset, -7);
  const beforeAutumn = S.schedulePlan(T('2026-11-01T05:00:00Z')); // LA Sat22:00, next 08:00 is PST.
  assert.equal(beforeAutumn.interactionOffset, -8);
  assert.equal(S.schedulePlan(T('2026-07-07T00:00:00Z')).interactionOffset, -7);
});
test('a dead transaction writer is recovered without altering the previous JSON state', () => {
  const root = fixture();
  fs.writeFileSync(path.join(root, 'data/runtime-v2.lock'), JSON.stringify({ pid: 2147483647, token: 'dead-test' }));
  R.plan(root, T('2026-11-04T17:00:00Z'), 'Asia/Shanghai');
  assert(state(root).revision > 1); assert(!fs.existsSync(path.join(root, 'data/runtime-v2.lock')));
});
test('concurrent processes serialize JSON updates without lost revisions', async () => {
  const root = fixture(); const store = path.resolve(__dirname, 'runtime-store.cjs');
  const code = `const {transact}=require(process.argv[1]);const root=process.argv[2];let n=0;function step(){try{transact(root,s=>{s.counter=(s.counter||0)+1;return {state:s,value:true}});if(++n===8)return;setImmediate(step)}catch(e){if(/BUSY|RETRY|LOCK/.test(e.message))setTimeout(step,10);else throw e}}step()`;
  const run = () => new Promise((resolve, reject) => { const p = spawn(process.execPath, ['-e', code, store, root], { windowsHide: true }); let error = ''; p.stderr.on('data', d => error += d); p.on('error', reject); p.on('exit', c => c === 0 ? resolve() : reject(new Error(error))); });
  await Promise.all([run(), run(), run()]); assert.equal(state(root).counter, 24);
});

(() => {
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { spawnSync } = require('node:child_process');
const R = require('./routines-runtime.cjs');
const S = require('./runtime-schedule.cjs');
const { transact, readJson } = require('./runtime-store.cjs');
const keys = Object.keys(S.schedules);
const ids = Object.fromEntries(keys.map((key, i) => [key, 'fixture-' + i]));
const legacy = { owner: 'fixture', account: '@fixture', threadId: 'fixture-thread', automationIds: ids };
const independent = { ...legacy, schedulingMode: 'five-independent', physicalCarriers: Object.values(ids), mergedPhysicalIds: [] };
const scope = key => ({ key, physicalId: ids[key] });
const T = Date.parse;
function fixture(t, config = independent) {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'x-five-'));
  t.after(() => fs.rmSync(root, { recursive: true, force: true }));
  fs.mkdirSync(path.join(root, 'outputs')); R.init(root, T('2026-11-01T00:00:00Z'), config); return root;
}
const state = root => readJson(path.join(root, 'data/runtime-v2.json'));
const bytes = root => fs.readFileSync(path.join(root, 'data/runtime-v2.json'), 'utf8');
function match(rule, at) {
  const fields = Object.fromEntries(rule.slice(6).split(';').map(x => x.split('=')));
  const p = S.wall(at, 'Asia/Shanghai');
  return fields.BYHOUR.split(',').map(Number).includes(+p.hour) && +fields.BYMINUTE === +p.minute
    && (!fields.BYDAY || fields.BYDAY === p.weekday.slice(0, 2).toUpperCase());
}
test('five projections exactly cover their own slots through ordinary and DST weeks', () => {
  for (const start of ['2026-01-04T16:00:00Z', '2026-07-05T16:00:00Z', '2026-03-07T00:00:00Z', '2026-10-31T00:00:00Z']) {
    const from = T(start); let plan = S.schedulePlan(from - 1, 'five-independent'); let physical = 0;
    for (let at = from; at < from + 9 * 24 * S.HOUR; at += 1800000) {
      for (const row of plan.updates) {
        assert.equal(match(row.rrule, at), !!S.exactSlot(row.key, at), start + ' ' + row.key + ' ' + new Date(at).toISOString());
      }
      const wakes = plan.updates.filter(row => match(row.rrule, at)); physical += wakes.length;
      if (wakes.length) plan = S.schedulePlan(at, 'five-independent');
    }
    assert(physical > 0); assert.equal(plan.updates.length, 5);
  }
});
test('ordinary week has 114 independent wakes without candidate unions', () => {
  for (const at of ['2026-01-04T16:00:00Z', '2026-07-05T16:00:00Z']) {
    const from = T(at), p = S.schedulePlan(from - 1, 'five-independent'); let count = 0;
    for (let t = from; t < from + 7 * 24 * S.HOUR; t += 1800000) count += p.updates.filter(r => match(r.rrule, t)).length;
    assert.equal(count, 114);
  }
});
test('independent plans scan and return only the requested task, wrong or missing scopes do not write', t => {
  const root = fixture(t), at = T('2026-11-04T17:00:00Z');
  for (const bad of [undefined, {}, { key: 'no-task', physicalId: 'fixture-0' }, { key: keys[1], physicalId: ids[keys[0]] }]) {
    const old = bytes(root); assert.throws(() => R.plan(root, at, 'Asia/Shanghai', bad), /SCOPE_REQUIRED/); assert.equal(bytes(root), old);
  }
  const p = R.plan(root, at, 'Asia/Shanghai', scope('interaction-check'));
  assert(p.due.every(key => key === 'interaction-check'));
  assert(Object.values(state(root).slots).every(row => row.key === 'interaction-check'));
  assert.equal(p.schedule.updates.length, 5);
  const old = bytes(root);
  assert.throws(() => R.claim(root, 'daily-post-draft', at, 'Asia/Shanghai', scope('interaction-check')), /SCOPE_REQUIRED/);
  assert.equal(bytes(root), old);
  const c = R.claim(root, 'daily-post-draft', at, 'Asia/Shanghai', scope('daily-post-draft')); assert(c.acquired);
  assert.equal(R.claim(root, 'interaction-check', at + 1000, 'Asia/Shanghai', scope('interaction-check')).reason, 'job-lease-busy');
  assert.equal(state(root).slots[c.id].phase, 'running');
});
test('migration preserves history and expired active attempts, and exact repeated migration writes nothing', t => {
  const root = fixture(t, legacy), at = T('2026-11-04T17:00:00Z');
  R.claim(root, 'daily-post-draft', at, 'Asia/Shanghai');
  transact(root, s => { s.cursors.fixture = { through: at }; s.snapshots.fixture = { retained: true }; s.historicalSentIds = null;
    s.slots['fixture/unknown'] = { key: 'fixture', generated: { sha256: 'fixture' }, delivery: { state: 'unknown' }, attempts: [{ outcome: 'unknown' }] };
    return { state: s, value: true }; });
  const before = state(root); assert(R.configure(root, independent, at + S.HOUR).changed);
  const after = state(root);
  for (const field of ['cutoverAt', 'scannedThrough', 'slots', 'cursors', 'snapshots', 'active', 'historicalSentIds', 'platform', 'signals']) assert.deepEqual(after[field], before[field], field);
  const old = bytes(root); assert.equal(R.configure(root, independent, at + 2 * S.HOUR).changed, false); assert.equal(bytes(root), old);
  for (const bad of [{ ...independent, account: '@other' }, { ...independent, mergedPhysicalIds: ['fixture-2'] },
    { ...independent, automationIds: { ...ids, 'daily-post-draft': 'another' } }, { ...independent, schedulingMode: 'legacy-merged' },
    { ...independent, dispatcherId: ids[keys[1]] }, { ...independent, executionCarrier: ids[keys[1]] }]) {
    assert.throws(() => R.configure(root, bad, at + 2 * S.HOUR)); assert.equal(bytes(root), old);
  }
});
test('schedule acknowledgement requires all five unique retained IDs and rejects old two-carrier evidence', t => {
  const root = fixture(t), at = T('2026-11-04T17:00:00Z'); const p = S.schedulePlan(at, 'five-independent');
  const e = { key: p.key, hostZone: 'Asia/Shanghai', tasks: p.updates.map(row => ({ ...row, id: ids[row.key], status: 'ACTIVE', targetThreadId: legacy.threadId, configurationHash: 'a'.repeat(64) })) };
  for (const bad of [{ ...e, tasks: e.tasks.slice(0, 2) }, { ...e, tasks: [...e.tasks, e.tasks[0]] },
    { ...e, tasks: e.tasks.map((row, i) => i === 4 ? { ...row, status: 'PAUSED' } : row) },
    { ...e, tasks: e.tasks.map((row, i) => i === 4 ? { ...row, id: ids[keys[0]] } : row) },
    { ...e, key: S.schedulePlan(at).key }, { ...e, tasks: [...e.tasks.slice(0, 4), e.tasks[0]] },
    { ...e, tasks: e.tasks.map((row, i) => i === 4 ? { ...row, configurationHash: ['a'.repeat(64)] } : row) }]) {
    const old = bytes(root); assert.throws(() => R.ackSchedule(root, bad, at)); assert.equal(bytes(root), old);
  }
  assert(R.ackSchedule(root, e, at).acknowledged);
  assert.equal(R.plan(root, at, 'Asia/Shanghai', scope(keys[0])).scheduleNeedsUpdate, false);
});
test('delivery, leases and alerts cannot cross independent task boundaries', t => {
  const root = fixture(t), at = T('2026-11-04T17:00:00Z'); const key = 'daily-post-draft';
  const c = R.claim(root, key, at, 'Asia/Shanghai', scope(key));
  const file = path.join(root, c.artifactPath); fs.mkdirSync(path.dirname(file), { recursive: true }); fs.writeFileSync(file, 'fixture');
  for (const fn of [() => R.renew(root, c.token, at + 1000, scope(keys[1])),
    () => R.generate(root, c.token, c.artifactPath, { kind: 'draft' }, at + 1000, scope(keys[1])),
    () => R.block(root, c.token, 'fixture', c.artifactPath, at + 1000, scope(keys[1]))]) {
    const old = bytes(root); assert.throws(fn, /SCOPE_REQUIRED/); assert.equal(bytes(root), old);
  }
  R.generate(root, c.token, c.artifactPath, { kind: 'draft' }, at + 1000, scope(key));
  assert.equal(R.plan(root, at + 2000, 'Asia/Shanghai', scope(keys[1])).deliveries.length, 0);
  assert.equal(R.plan(root, at + 2000, 'Asia/Shanghai', scope(key)).deliveries.length, 1);
  assert.throws(() => R.beginDelivery(root, c.id, at + 3000, scope(keys[1])), /SCOPE_REQUIRED/);
  const d = R.beginDelivery(root, c.id, at + 3000, scope(key)); assert(d.send);
  assert.throws(() => R.ackDelivery(root, c.id, d.delivery.id, 'thread:fixture-thread/message:fixture', at + 4000, scope(keys[1])), /SCOPE_REQUIRED/);
  R.ackDelivery(root, c.id, d.delivery.id, 'thread:fixture-thread/message:fixture', at + 4000, scope(key));
  transact(root, s => { s.signals['business/' + key] = { fingerprint: 'fixture', receipt: null }; return { state: s, value: true }; });
  assert(!R.plan(root, at + 5000, 'Asia/Shanghai', scope(keys[1])).alerts.some(x => x.id === 'business/' + key));
  assert.throws(() => R.ackAlert(root, 'business/' + key, 'fixture', 'thread:fixture-thread/message:fixture', at + 5000, scope(keys[1])), /SCOPE_REQUIRED/);
});
test('real CLI enforces independent scope and exposes explicit idempotent migration', t => {
  const root = fixture(t, legacy), script = path.join(__dirname, 'routines-runtime.cjs');
  fs.writeFileSync(path.join(root, 'config.json'), JSON.stringify(independent));
  const run = args => spawnSync(process.execPath, [script, '--runtime-root', root, ...args], { encoding: 'utf8', env: { ...process.env, TZ: 'Asia/Shanghai' }, windowsHide: true });
  assert.equal(run(['config-migrate', '--file', 'config.json']).status, 0);
  const old = bytes(root); assert.equal(JSON.parse(run(['config-migrate', '--file', 'config.json']).stdout).changed, false); assert.equal(bytes(root), old);
  assert.equal(run(['plan']).status, 1);
  assert.equal(run(['plan', '--key', keys[0], '--physical-id', ids[keys[1]]]).status, 1);
  const p = run(['plan', '--key', keys[0], '--physical-id', ids[keys[0]]]); assert.equal(p.status, 0, p.stderr);
  assert.equal(JSON.parse(p.stdout).scope.key, keys[0]);
});
test('legacy callers retain unscoped planning and two-carrier readbacks with extra legacy rows', t => {
  const root = fixture(t, legacy), at = T('2026-11-04T17:00:00Z');
  const p = R.plan(root, at, 'Asia/Shanghai'); assert.equal(p.scope, null); assert.equal(p.schedule.updates.length, 2);
  const tasks = p.schedule.updates.map(row => ({ ...row, id: ids[row.key], status: 'ACTIVE', targetThreadId: legacy.threadId, configurationHash: 'a'.repeat(64) }));
  assert(R.ackSchedule(root, { key: p.schedule.key, hostZone: 'Asia/Shanghai', tasks: [...tasks, { key: 'legacy-extra-row' }] }, at).acknowledged);
});
})();
