'use strict';
const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
function change(file, action, input) {
  if (!path.isAbsolute(file)) throw Error('ABSOLUTE_PRIVATE_PATH_REQUIRED');
  const shared = fs.realpathSync(path.resolve(__dirname, '../../../..'));
  let ancestor = path.resolve(file);
  while (!fs.existsSync(ancestor)) ancestor = path.dirname(ancestor);
  file = path.resolve(fs.realpathSync(ancestor), path.relative(ancestor, path.resolve(file)));
  const relative = path.relative(shared, file);
  if (relative === '' || (!relative.startsWith('..' + path.sep) && relative !== '..' && !path.isAbsolute(relative))) throw Error('PRIVATE_STATE_IN_SHARED_SOURCE');
  fs.mkdirSync(path.dirname(file), { recursive: true });
  const lock = file + '.lock';
  const fd = fs.openSync(lock, 'wx');
  try {
    const state = fs.existsSync(file) ? JSON.parse(fs.readFileSync(file, 'utf8')) : { schemaVersion: 1, runs: {} };
    const key = JSON.stringify([input.taskKey, input.periodKey]);
    if (!input.taskKey || !input.periodKey) throw new Error('TASK_AND_PERIOD_REQUIRED');
    const previous = state.runs[key];
    const now = input.now || new Date().toISOString();
    if (!Number.isFinite(Date.parse(now))) throw new Error('INVALID_TIME');
    let result;
    if (action === 'claim') {
      if (!input.plannedAt || !Number.isFinite(Date.parse(input.plannedAt))) throw new Error('PLANNED_TIME_REQUIRED');
      if (previous?.stage === 'delivered') return { acquired: false, reason: 'DELIVERED' };
      if (previous?.stage === 'running' && Date.parse(previous.leaseUntil) > Date.parse(now)) return { acquired: false, reason: 'BUSY' };
      const token = crypto.randomUUID();
      result = { ...previous, taskKey: input.taskKey, periodKey: input.periodKey, plannedAt: previous?.plannedAt || input.plannedAt, startedAt: now, attempt: (previous?.attempt || 0) + 1, resumeFrom: previous?.stage || null, stage: 'running', ownerToken: token, leaseUntil: new Date(Date.parse(now) + 15 * 60000).toISOString(), platformReconciliationRequired: !!previous };
    } else if (action === 'record') {
      if (!previous || previous.ownerToken !== input.ownerToken) throw new Error('OWNER_MISMATCH');
      if (Date.parse(previous.leaseUntil) <= Date.parse(now)) throw new Error('LEASE_EXPIRED');
      const allowed = { running: ['waiting-review','waiting-scan','blocked','uncertain','completed'], completed: ['delivered','uncertain'] };
      if (!(allowed[previous.stage] || []).includes(input.stage)) throw new Error('INVALID_TRANSITION');
      if (input.stage === 'delivered' && (!input.receipt?.messageId || !input.receipt?.artifactHash)) throw new Error('DELIVERY_RECEIPT_REQUIRED');
      result = { ...previous, stage: input.stage, evidence: input.evidence || null, receipt: input.receipt || previous.receipt || null, updatedAt: now };
      if (input.stage === 'completed') result.completedAt = now;
      if (input.stage === 'delivered') result.deliveredAt = now;
    } else throw new Error('UNKNOWN_ACTION');
    state.runs[key] = result;
    const temp = file + '.' + crypto.randomUUID() + '.tmp';
    fs.writeFileSync(temp, JSON.stringify(state, null, 2) + '\n');
    fs.renameSync(temp, file);
    return { acquired: action === 'claim', run: result };
  } finally { fs.closeSync(fd); fs.unlinkSync(lock); }
}
module.exports = { change };
if (require.main === module) {
  try { const [file, action, json] = process.argv.slice(2); console.log(JSON.stringify(change(path.resolve(file), action, JSON.parse(json)))); }
  catch (error) { console.error(error.message); process.exitCode = 1; }
}
