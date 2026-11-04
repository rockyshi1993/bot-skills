const test = require('node:test');
const assert = require('node:assert/strict');
const { inspect, readPeer, readPeerResult } = require('./post-dedup.cjs');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
test('missing/unknown peer history never becomes an empty sent history', () => {
  assert.equal(inspect(null, 'x', '123', 'x-community'), 'unknown');
  assert.equal(inspect({ schemaVersion: 1, historyStatus: 'unknown', entries: [] }, 'x', '123', 'x-community'), 'unknown');
  assert.equal(inspect({ schemaVersion: 1, historyStatus: 'verified', entries: [] }, 'x', '123', 'x-community'), 'unknown');
});
test('platform/post/owner identity conflicts across bots; generated aliases draft', () => {
  for (const stage of ['draft', 'generated', 'review-pending', 'delivered', 'sent', 'send-unknown']) {
    const ledger = { schemaVersion: 1, historyStatus: 'verified', coverage: { complete: true }, entries: [{ platform: 'x', postId: '123', owner: 'oss-promotion', stage }] };
    assert.equal(inspect(ledger, 'x', '123', 'x-community'), 'conflict');
    assert.equal(inspect(ledger, 'x', '456', 'x-community'), 'clear');
  }
});
test('same-owner candidate is seen; another owner candidate conflicts; invalid identity is unknown', () => {
  const ledger = { schemaVersion: 1, historyStatus: 'verified', coverage: { complete: true }, entries: [{ platform: 'x', postId: '123', owner: 'x-community', stage: 'candidate' }] };
  assert.equal(inspect(ledger, 'x', '123', 'x-community'), 'seen');
  assert.equal(inspect(ledger, 'x', '123', 'oss-promotion'), 'conflict');
  ledger.entries[0].owner = 'unknown-owner'; assert.equal(inspect(ledger, 'x', '123', 'x-community'), 'unknown');
  ledger.entries[0] = null; assert.equal(inspect(ledger, 'x', '123', 'x-community'), 'unknown');
});
test('corrupt, oversized and missing peer files stay unknown with diagnostic reasons and no writes', () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'peer-negative-'));
  const file = path.join(dir, 'post-ledger.json');
  assert.equal(readPeerResult(file, 'x', '123', 'x-community').reason, 'peer-ledger-missing');
  fs.writeFileSync(file, '{broken');
  const diagnostic = [];
  assert.equal(readPeer(file, 'x', '123', 'x-community', diagnostic), 'unknown');
  assert.equal(diagnostic[0].reason, 'peer-ledger-invalid-json');
  assert.equal(fs.readFileSync(file, 'utf8'), '{broken');
  fs.writeFileSync(file, ' '.repeat(16 * 1024 * 1024 + 1));
  assert.equal(readPeerResult(file, 'x', '123', 'x-community').reason, 'peer-ledger-unreadable-or-too-large');
  assert.equal(fs.statSync(file).size, 16 * 1024 * 1024 + 1);
});
