'use strict';
const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const hasMessageId = receipt => typeof receipt?.messageId === 'string' && receipt.messageId.trim().length > 0;

function store(root, transform) {
  if (!path.isAbsolute(root)) throw Error('ABSOLUTE_RUNTIME_ROOT_REQUIRED');
  const source = fs.realpathSync(path.resolve(__dirname, '../../../..'));
  let ancestor = path.resolve(root);
  while (!fs.existsSync(ancestor)) ancestor = path.dirname(ancestor);
  root = path.resolve(fs.realpathSync(ancestor), path.relative(ancestor, path.resolve(root)));
  const relative = path.relative(source, root);
  if (relative === '' || (!relative.startsWith('..' + path.sep) && relative !== '..' && !path.isAbsolute(relative))) throw Error('RUNTIME_ROOT_INSIDE_SOURCE');
  const directory = path.join(root, 'data', 'routines');
  let dataAncestor = directory;
  while (!fs.existsSync(dataAncestor)) dataAncestor = path.dirname(dataAncestor);
  const physicalDirectory = path.resolve(fs.realpathSync(dataAncestor), path.relative(dataAncestor, directory));
  const dataRelative = path.relative(root, physicalDirectory);
  if (dataRelative === '..' || dataRelative.startsWith('..' + path.sep) || path.isAbsolute(dataRelative)) throw Error('RUNTIME_DATA_ESCAPES_ROOT');
  fs.mkdirSync(directory, { recursive: true });
  const file = path.join(directory, 'runs.json');
  if (fs.existsSync(file) && fs.realpathSync(file) !== file) throw Error('RUNTIME_LEDGER_LINK_REJECTED');
  const lock = file + '.lock';
  const fd = fs.openSync(lock, 'wx');
  let temporary;
  try {
    fs.writeFileSync(fd, JSON.stringify({ pid: process.pid, token: crypto.randomUUID(), createdAt: new Date().toISOString() }));
    const state = fs.existsSync(file) ? JSON.parse(fs.readFileSync(file, 'utf8')) : { schemaVersion: 1, runs: {} };
    const result = transform(state);
    temporary = file + '.' + crypto.randomUUID() + '.tmp';
    fs.writeFileSync(temporary, JSON.stringify(state, null, 2) + '\n', { flag: 'wx' });
    fs.renameSync(temporary, file);
    return result;
  } finally {
    if (temporary && fs.existsSync(temporary)) fs.unlinkSync(temporary);
    fs.closeSync(fd);
    fs.unlinkSync(lock);
  }
}

function change(root, input) {
  if (!/^[a-z0-9-]+\.[a-z0-9-]+$/.test(input.taskKey) || !input.slotKey || !input.sourceVersion) throw Error('RUN_IDENTITY_REQUIRED');
  const now = input.now || new Date().toISOString();
  if (!Number.isFinite(Date.parse(now))) throw Error('INVALID_TIME');
  return store(root, state => {
    const key = JSON.stringify([input.taskKey, input.slotKey]);
    const prior = state.runs[key];
    if (input.action === 'claim') {
      if (!Number.isFinite(Date.parse(input.plannedAt))) throw Error('PLANNED_TIME_REQUIRED');
      if (prior?.phase === 'delivered') return { acquired: false, reason: 'DELIVERED' };
      if (prior?.phase === 'delivery-pending' || prior?.phase === 'delivery-unknown') return { acquired: false, reason: 'RECONCILE_DELIVERY_FIRST' };
      if (prior?.leaseUntil && Date.parse(prior.leaseUntil) > Date.parse(now)) return { acquired: false, reason: 'BUSY' };
      const run = { ...prior, taskKey: input.taskKey, slotKey: input.slotKey, sourceVersion: input.sourceVersion,
        plannedAt: prior?.plannedAt || input.plannedAt, phase: prior?.phase || 'collecting', startedAt: now,
        attemptId: crypto.randomUUID(), attempt: (prior?.attempt || 0) + 1,
        leaseUntil: new Date(Date.parse(now) + 15 * 60000).toISOString() };
      state.runs[key] = run;
      return { acquired: true, run };
    }
    if (input.action === 'reconcile') {
      if (!prior || !['delivery-pending', 'delivery-unknown'].includes(prior.phase) || !hasMessageId(input.deliveryReceipt) || input.deliveryReceipt.artifactHash !== prior.artifactHash) throw Error('RECONCILIATION_EVIDENCE_REQUIRED');
      state.runs[key] = { ...prior, phase: 'delivered', deliveryReceipt: input.deliveryReceipt, deliveredAt: now, leaseUntil: null };
      return { run: state.runs[key] };
    }
    if (!prior || prior.attemptId !== input.attemptId || !prior.leaseUntil || Date.parse(prior.leaseUntil) <= Date.parse(now)) throw Error('STALE_ATTEMPT');
    if (!['prepared', 'review-pending', 'delivery-pending', 'delivered', 'blocked', 'failed', 'no-change', 'delivery-unknown'].includes(input.phase)) throw Error('INVALID_PHASE');
    const allowed = {
      collecting: ['prepared', 'blocked', 'failed', 'no-change'],
      prepared: ['prepared', 'review-pending', 'delivery-pending', 'blocked', 'failed'],
      'review-pending': ['prepared', 'review-pending', 'delivery-pending', 'blocked', 'failed'],
      blocked: ['prepared', 'blocked', 'failed'], failed: ['prepared', 'blocked', 'failed'],
      'no-change': ['prepared', 'no-change'],
      'delivery-pending': ['delivered', 'delivery-unknown'],
    };
    if (!(allowed[prior.phase] || []).includes(input.phase)) throw Error('INVALID_TRANSITION');
    if (['prepared', 'review-pending', 'delivery-pending', 'delivered'].includes(input.phase) && !/^[a-f0-9]{64}$/.test(input.artifactHash || prior.artifactHash || '')) throw Error('ARTIFACT_HASH_REQUIRED');
    const artifactHash = input.artifactHash || prior.artifactHash || null;
    const changedArtifact = artifactHash !== (prior.artifactHash || null);
    if (['delivery-pending', 'delivery-unknown'].includes(prior.phase) && changedArtifact) throw Error('DELIVERY_ARTIFACT_FROZEN');
    if (input.reviewReceipt && input.reviewReceipt.artifactHash !== artifactHash) throw Error('REVIEW_ARTIFACT_MISMATCH');
    if (input.phase === 'delivered' && (!['delivery-pending', 'delivery-unknown'].includes(prior.phase) || !hasMessageId(input.deliveryReceipt) || input.deliveryReceipt.artifactHash !== prior.artifactHash)) throw Error('DELIVERY_RECEIPT_REQUIRED');
    const run = { ...prior, phase: input.phase, artifactHash: input.artifactHash || prior.artifactHash || null,
      reviewReceipt: input.reviewReceipt || (changedArtifact ? null : prior.reviewReceipt) || null,
      deliveryReceipt: input.deliveryReceipt || prior.deliveryReceipt || null, updatedAt: now };
    if (input.phase === 'delivered') { run.deliveredAt = now; run.leaseUntil = null; }
    if (['review-pending', 'blocked', 'failed', 'no-change'].includes(input.phase)) run.leaseUntil = null;
    state.runs[key] = run;
    return { run };
  });
}
module.exports = { change };
if (require.main === module) {
  try {
    const [root, encoded] = process.argv.slice(2);
    console.log(JSON.stringify(change(root, JSON.parse(encoded))));
  } catch (error) { console.error(error.message); process.exitCode = 1; }
}
