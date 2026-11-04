const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const S = require('./runtime-schedule.cjs');
const R = require('./routines-runtime.cjs');
function matches(rule, at) {
  const values = Object.fromEntries(rule.replace('RRULE:', '').split(';').map(p => p.split('=')));
  const b = S.wall(at, 'Asia/Shanghai');
  return values.BYHOUR.split(',').map(Number).includes(+b.hour) && +values.BYMINUTE === +b.minute;
}
function simulate(from, days) {
  let plan = S.schedulePlan(from - 1); let candidates = 0; let logical = 0;
  for (let at = from; at < from + days * 24 * S.HOUR; at += 1800000) {
    const physical = plan.updates.filter(r => matches(r.rrule, at));
    const expected = Object.keys(S.schedules).filter(k => S.exactSlot(k, at));
    if (expected.length) assert(physical.length > 0, 'No physical wake for ' + new Date(at).toISOString() + ' ' + expected);
    candidates += physical.length; logical += expected.length;
    if (physical.length) plan = S.schedulePlan(at); // Simulate successful controlled readback after each wake.
  }
  return { candidates, logical };
}
test('two retained physical IDs cover all five tasks with 98 wakes in ordinary winter and summer weeks', () => {
  for (const start of ['2026-01-04T16:00:00Z', '2026-07-05T16:00:00Z']) {
    assert.deepEqual(simulate(Date.parse(start), 7), { candidates: 98, logical: 114 });
  }
});
test('controlled per-trigger projections cover spring and autumn switch weeks', () => {
  for (const start of ['2026-03-07T00:00:00Z', '2026-10-31T00:00:00Z']) {
    const actual = simulate(Date.parse(start), 9); assert(actual.candidates > 0 && actual.logical > actual.candidates);
  }
});
test('Beijing Monday09 weekly and LA Tuesday10 long post are dispatched in both seasons', () => {
  for (const at of ['2026-01-05T01:00:00Z', '2026-07-06T01:00:00Z']) {
    const time = Date.parse(at); assert(S.exactSlot('growth-weekly', time));
    assert(matches(S.schedulePlan(time - 60000).updates[1].rrule, time));
  }
  for (const at of ['2026-01-06T18:00:00Z', '2026-07-07T17:00:00Z']) {
    const time = Date.parse(at); assert(S.exactSlot('weekly-longpost-draft', time));
    assert(matches(S.schedulePlan(time - 60000).updates[1].rrule, time));
  }
});
test('interrupted seasonal updates remain pending until both unchanged IDs are read back', () => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'x-projection-'));
  const config = { owner: 'fixture', account: '@fixture', threadId: 'fixture-thread', automationIds: { 'news-digest': 'old-x', 'interaction-check': 'old-x-2' } };
  const at = Date.parse('2026-11-01T05:00:00Z'); R.init(root, at - 1000, config);
  const plan = R.plan(root, at, 'Asia/Shanghai'); assert(plan.scheduleNeedsUpdate);
  const evidence = { key: plan.schedule.key, hostZone: 'Asia/Shanghai', tasks: plan.schedule.updates.map(t => ({ ...t, id: config.automationIds[t.key], status: 'ACTIVE', targetThreadId: config.threadId, configurationHash: 'a'.repeat(64) })) };
  assert.throws(() => R.ackSchedule(root, { ...evidence, tasks: evidence.tasks.slice(0, 1) }, at + 1000));
  assert(R.plan(root, at + 2000, 'Asia/Shanghai').scheduleNeedsUpdate);
  R.ackSchedule(root, evidence, at + 3000); assert.equal(R.plan(root, at + 4000, 'Asia/Shanghai').scheduleNeedsUpdate, false);
});
test('pausing a physical carrier does not delete a logical weekly slot and resume is idempotent', () => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'x-paused-'));
  R.init(root, Date.parse('2026-11-02T00:00:00Z'), { owner: 'fixture', account: '@fixture', threadId: 'fixture', automationIds: {} });
  const delayed = Date.parse('2026-11-02T07:00:00Z');
  const c = R.claim(root, 'growth-weekly', delayed, 'Asia/Shanghai'); assert(c.acquired && c.delayed);
  assert.equal(R.claim(root, 'growth-weekly', delayed + 1000, 'Asia/Shanghai').acquired, false);
});
