'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { change } = require('../skills/conventions/references/scripts/run-state.cjs');

test('pending delivery blocks replay; expired attempts cannot overwrite a recovery', t => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'shared-routine-'));
  t.after(() => fs.rmSync(root, { recursive: true, force: true }));
  const input = { action: 'claim', taskKey: 'self-evolution.evolution-weekly', slotKey: 'fixture', sourceVersion: '0.3.71', plannedAt: '2026-11-06T17:00:00+08:00', now: '2026-11-06T17:00:00+08:00' };
  const first = change(root, input).run;
  assert.equal(change(root, input).reason, 'BUSY');
  const later = { ...input, now: '2026-11-06T17:16:00+08:00' };
  const next = change(root, later).run;
  assert.throws(() => change(root, { ...later, action: 'record', attemptId: first.attemptId, phase: 'failed' }), /STALE/);
  const record = { ...later, action: 'record', attemptId: next.attemptId, artifactHash: 'a'.repeat(64) };
  change(root, { ...record, phase: 'prepared', reviewReceipt: { artifactHash: 'a'.repeat(64), messageId: 'fixture-review' } });
  change(root, { ...record, phase: 'delivery-pending' });
  assert.equal(change(root, later).reason, 'RECONCILE_DELIVERY_FIRST');
  for (const messageId of ['', '   ', 7, {}, null]) {
    const deliveryReceipt = { messageId, artifactHash: 'a'.repeat(64) };
    assert.throws(() => change(root, { ...record, phase: 'delivered', deliveryReceipt }), /DELIVERY_RECEIPT_REQUIRED/);
    assert.throws(() => change(root, { ...record, action: 'reconcile', deliveryReceipt }), /RECONCILIATION_EVIDENCE_REQUIRED/);
  }
  assert.throws(() => change(root, { ...record, artifactHash: 'b'.repeat(64), phase: 'delivered', deliveryReceipt: { messageId: 'fixture', artifactHash: 'b'.repeat(64) } }), /ARTIFACT_FROZEN/);
  assert.throws(() => change(root, { ...record, phase: 'delivered' }), /RECEIPT/);
  assert.throws(() => change(root, { ...record, phase: 'delivered', deliveryReceipt: { messageId: 'synthetic-test-only', artifactHash: 'b'.repeat(64) } }), /RECEIPT/);
  change(root, { ...record, phase: 'delivered', deliveryReceipt: { messageId: 'synthetic-test-only', artifactHash: 'a'.repeat(64) } });
  assert.equal(change(root, later).reason, 'DELIVERED');
  assert.throws(() => change(root, { ...record, phase: 'prepared' }), /STALE|TRANSITION/);
  assert.throws(() => change(path.resolve(__dirname, '..'), input), /INSIDE_SOURCE/);
});

test('regenerating a prepared artifact invalidates the old review', t => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'shared-review-'));
  t.after(() => fs.rmSync(root, { recursive: true, force: true }));
  const input = { action: 'claim', taskKey: 'self-evolution.evolution-weekly', slotKey: 'fixture', sourceVersion: '0.3.71', plannedAt: '2026-11-06T17:00:00+08:00', now: '2026-11-06T17:00:00+08:00' };
  const { attemptId } = change(root, input).run;
  const record = { ...input, action: 'record', attemptId, phase: 'prepared' };
  change(root, { ...record, artifactHash: 'a'.repeat(64), reviewReceipt: { artifactHash: 'a'.repeat(64), messageId: 'fixture-review' } });
  assert.throws(() => change(root, { ...record, artifactHash: 'b'.repeat(64), reviewReceipt: { artifactHash: 'a'.repeat(64) } }), /REVIEW_ARTIFACT_MISMATCH/);
  assert.equal(change(root, { ...record, artifactHash: 'b'.repeat(64) }).run.reviewReceipt, null);
});
