'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { Adapter } = require('../adapters/codex/binding.cjs');

test('a private data junction cannot redirect the shared state writer into its installation', t => {
  const temp = fs.mkdtempSync(path.join(os.tmpdir(), 'routine-data-link-'));
  t.after(() => fs.rmSync(temp, { recursive: true, force: true }));
  const packed = new Adapter().package(path.join(temp, 'package'));
  const runtime = path.join(temp, 'private');
  fs.mkdirSync(runtime);
  fs.symlinkSync(packed.pluginRoot, path.join(runtime, 'data'), process.platform === 'win32' ? 'junction' : 'dir');
  const { change } = require(path.join(packed.pluginRoot, 'skills/conventions/references/scripts/run-state.cjs'));
  assert.throws(() => change(runtime, { action: 'claim', taskKey: 'self-evolution.evolution-weekly', slotKey: 'fixture', sourceVersion: 'fixture', plannedAt: new Date().toISOString() }), /ESCAPES/);
  assert.equal(fs.existsSync(path.join(packed.pluginRoot, 'routines')), false);
});

test('expired uncertain delivery reconciles only the same immutable artifact', t => {
  const temp = fs.mkdtempSync(path.join(os.tmpdir(), 'routine-reconcile-'));
  t.after(() => fs.rmSync(temp, { recursive: true, force: true }));
  const { change } = require('../skills/conventions/references/scripts/run-state.cjs');
  const input = { action: 'claim', taskKey: 'self-evolution.evolution-weekly', slotKey: 'fixture', sourceVersion: 'fixture', plannedAt: '2026-11-06T17:00:00+08:00', now: '2026-11-06T17:00:00+08:00' };
  const run = change(temp, input).run;
  const record = { ...input, action: 'record', attemptId: run.attemptId, artifactHash: 'a'.repeat(64) };
  change(temp, { ...record, phase: 'prepared' });
  change(temp, { ...record, phase: 'delivery-pending' });
  const later = { ...input, action: 'reconcile', now: '2026-11-06T18:00:00+08:00' };
  assert.throws(() => change(temp, { ...later, deliveryReceipt: { messageId: 'fixture', artifactHash: 'b'.repeat(64) } }), /EVIDENCE/);
  assert.equal(change(temp, { ...later, deliveryReceipt: { messageId: 'fixture', artifactHash: 'a'.repeat(64) } }).run.phase, 'delivered');
});
