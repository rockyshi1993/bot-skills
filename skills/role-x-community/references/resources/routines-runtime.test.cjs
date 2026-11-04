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
