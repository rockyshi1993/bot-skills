// Peer ledgers are read-only, explicitly located by the private host adapter.
const fs = require('node:fs');
const { readJson } = require('./runtime-store.cjs');
const VALID_STAGES = new Set(['candidate', 'draft', 'generated', 'review-pending', 'delivery-pending', 'delivered', 'sent', 'send-unknown']);
function inspect(records, platform, postId, expectedOwner) {
  if (!records || records.schemaVersion !== 1 || records.historyStatus !== 'verified' || !Array.isArray(records.entries)
    || !records.coverage || records.coverage.complete !== true) return 'unknown';
  if (platform !== 'x' || typeof postId !== 'string' || !['oss-promotion', 'x-community'].includes(expectedOwner)) return 'unknown';
  if (records.entries.some(r => !r || r.platform !== 'x' || typeof r.postId !== 'string' || !['oss-promotion', 'x-community'].includes(r.owner) || !VALID_STAGES.has(r.stage))) return 'unknown';
  const rows = records.entries.filter(r => r.platform === platform && r.postId === postId);
  if (rows.some(r => r.owner !== expectedOwner || r.stage !== 'candidate')) return 'conflict';
  return rows.length ? 'seen' : 'clear';
}
function readPeerResult(explicitPath, platform, postId, expectedOwner) {
  try {
    if (!explicitPath || !fs.existsSync(explicitPath)) return { decision: 'unknown', reason: 'peer-ledger-missing' };
    const decision = inspect(readJson(explicitPath), platform, postId, expectedOwner);
    return { decision, reason: decision === 'unknown' ? 'peer-ledger-identity-or-coverage-unverified' : 'within-declared-coverage' };
  } catch (error) {
    return { decision: 'unknown', reason: error instanceof SyntaxError ? 'peer-ledger-invalid-json' : 'peer-ledger-unreadable-or-too-large' };
  }
}
function readPeer(explicitPath, platform, postId, expectedOwner, diagnostics) {
  const result = readPeerResult(explicitPath, platform, postId, expectedOwner);
  if (Array.isArray(diagnostics)) diagnostics.push(result);
  else if (result.decision === 'unknown') process.emitWarning(result.reason, { code: 'PEER_LEDGER_UNVERIFIED' });
  return result.decision;
}
module.exports = { inspect, readPeer, readPeerResult };
