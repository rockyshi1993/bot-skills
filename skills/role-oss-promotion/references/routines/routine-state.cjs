'use strict';
const fs = require('node:fs');
const path = require('node:path');
const {createHash, randomUUID} = require('node:crypto');
const hash = value => createHash('sha256').update(value).digest('hex');
function claim(previous, now, leaseMs = 900000) {
  const s = structuredClone(previous || {schemaVersion:1, attempts:[], delivery:{status:'not-started'}});
  if (s.delivery.status === 'delivered') throw Error('already-delivered');
  if (s.delivery.status === 'pending') throw Error('delivery-unknown-reconcile-first');
  if (s.attempts.some(a => a.status === 'running' && a.until > now)) throw Error('busy');
  for (const a of s.attempts) if (a.status === 'running') a.status = 'expired';
  s.attempts.push({id:randomUUID(),status:'running',startedAt:now,until:now+leaseMs});
  return s;
}
function finish(s, attemptId, status, now, artifact) {
  s = structuredClone(s);
  const a = s.attempts.at(-1);
  if (!a || a.id !== attemptId || a.status !== 'running' || a.until <= now) throw Error('stale-attempt');
  if (!['generated','no-change','failed','blocked'].includes(status)) throw Error('invalid-status');
  if (status === 'generated' && (!artifact || !artifact.path || !/^[a-f0-9]{64}$/.test(artifact.sha256))) throw Error('artifact-required');
  a.status = status; a.finishedAt = now;
  if (artifact) s.artifact = artifact;
  return s;
}
function delivery(s, status, receipt) {
  s = structuredClone(s);
  if (!s.artifact || s.delivery.status === 'delivered') throw Error('delivery-invalid');
  if (status === 'pending' && s.delivery.status === 'pending') throw Error('delivery-unknown-reconcile-first');
  if (status === 'delivered' && (s.delivery.status !== 'pending' || !receipt)) throw Error('receipt-required');
  if (!['pending','delivered','verified-not-delivered'].includes(status)) throw Error('delivery-invalid');
  if (status === 'verified-not-delivered' && (s.delivery.status !== 'pending' || !receipt)) throw Error('reconciliation-required');
  s.delivery = {status,receipt:receipt || null};
  return s;
}
function notify(previous, fingerprint) {
  return {fingerprint, failures:(previous?.failures || 0)+1, shouldNotify:previous?.fingerprint !== fingerprint};
}
function reviewValid(artifact, review, now) {
  return Boolean(review && review.status === 'accepted' && review.sha256 === artifact.sha256 && review.receipt &&
    review.requestedAt <= review.receivedAt && review.receivedAt <= now);
}
function selectFormal(rows, complete) {
  if (!complete || !Array.isArray(rows)) throw Error('partial-release-coverage');
  const formal = rows.filter(r => !r.draft && !r.prerelease && Number.isFinite(Date.parse(r.published_at)));
  return formal.sort((a,b) => Date.parse(b.published_at)-Date.parse(a.published_at));
}
function dedup(records, platform, postId, owner) {
  const stages = new Set(['candidate','draft','generated','review-pending','delivery-pending','delivered','sent','send-unknown']);
  const owners = ['oss-promotion','x-community'];
  if (!records || records.schemaVersion !== 1 || records.historyStatus !== 'verified' || !Array.isArray(records.entries) || records.coverage?.complete !== true) return 'unknown';
  if (platform !== 'x' || typeof postId !== 'string' || !owners.includes(owner)) return 'unknown';
  if (records.entries.some(r => !r || r.platform !== 'x' || typeof r.postId !== 'string' || !owners.includes(r.owner) || !stages.has(r.stage))) return 'unknown';
  const matches = records.entries.filter(r => r.platform === platform && r.postId === postId);
  if (matches.some(r => r.owner !== owner || r.stage !== 'candidate')) return 'conflict';
  return matches.length ? 'seen' : 'clear';
}
function readPeer(file, platform, postId, owner) {
  try {
    if (!file || !fs.existsSync(file) || fs.statSync(file).size > 16*1024*1024) return 'unknown';
    return dedup(JSON.parse(fs.readFileSync(file,'utf8')),platform,postId,owner);
  } catch { return 'unknown'; }
}

// Candidate evidence is local to one post. Legacy global dedup remains unchanged.
const candidateStages = new Set(['candidate','draft','generated','review-pending','delivery-pending','delivered','sent','send-unknown']);
const candidateOwners = ['oss-promotion','x-community'];
const nonempty = value => typeof value === 'string' && value.trim().length > 0;
const accountKey = value => typeof value === 'string' && /^@?[a-z0-9_]{1,15}$/i.test(value) ? value.replace(/^@/, '').toLowerCase() : null;
function candidateLedger(records, scope) {
  if (!records || !Array.isArray(records.entries)) return 'unknown';
  if (records.account !== undefined && accountKey(records.account) !== scope.account) return 'unknown';
  let unknown = records.schemaVersion !== 1 || !['unknown','verified'].includes(records.historyStatus);
  let seen = false;
  for (const row of records.entries) {
    if (!row || row.platform !== 'x' || typeof row.postId !== 'string' || !/^[1-9][0-9]*$/.test(row.postId)) { unknown = true; continue; }
    if (row.platform !== scope.platform || row.postId !== scope.postId) continue;
    if ((row.account !== undefined && accountKey(row.account) !== scope.account) || !candidateOwners.includes(row.owner) || !candidateStages.has(row.stage)) { unknown = true; continue; }
    if (row.owner !== 'oss-promotion' || row.stage !== 'candidate') return 'conflict';
    seen = true;
  }
  return unknown ? 'unknown' : seen ? 'candidate' : 'absent';
}
function inspectCandidate(proof, ownLedger, peerLedger, now = Date.now()) {
  const scope = { platform: proof?.platform, postId: proof?.postId, account: accountKey(proof?.account) };
  const result = (status, reason) => ({ status, reason, scope, canDraft: ['clear','seen'].includes(status), canPublish: false,
    reuseExistingCandidate: status === 'seen', evidenceFormatOnly: true, globalCoverageUnchanged: true });
  if (proof?.schemaVersion !== 1 || scope.platform !== 'x' || typeof scope.postId !== 'string' || !/^[1-9][0-9]*$/.test(scope.postId) || !scope.account || !Number.isSafeInteger(now) || now < 0) return result('unknown','invalid-candidate-identity');
  const matches = row => row && row.platform === scope.platform && row.postId === scope.postId && accountKey(row.account) === scope.account;
  const states = [candidateLedger(ownLedger, scope), candidateLedger(peerLedger, scope)];
  // Positive conflicts take precedence even when global history or later evidence is unknown.
  if (states.includes('conflict')) return result('conflict','known-ledger-occupancy');
  if ([proof.thread, proof.conversation].some(row => matches(row) && (row.ownReplyFound === true || (Array.isArray(row.ownReplyIds) && row.ownReplyIds.length > 0)))) return result('conflict','account-already-replied');
  if (matches(proof.eligibility) && ['explicitRecommendation','matchesOwnedProject','ownedProject'].some(key => proof.eligibility[key] === false)) return result('ineligible','recommendation-or-project-not-eligible');
  const evidence = row => matches(row) && nonempty(row.sourceRef) && Number.isSafeInteger(row.observedAt) && row.observedAt >= 0 && row.observedAt <= now && now - row.observedAt <= 15 * 60000;
  if (states.includes('unknown')) return result('unknown','unreadable-or-ambiguous-ledger');
  const checks = proof.ledgerChecks;
  if (!Array.isArray(checks) || checks.length !== 2) return result('unknown','both-ledger-checks-required');
  if (nonempty(checks[0]?.sourceRef) && nonempty(checks[1]?.sourceRef) && checks[0].sourceRef.trim() === checks[1].sourceRef.trim()) return result('unknown','independent-ledger-receipts-required');
  for (const [index, owner] of candidateOwners.entries()) {
    const selected = checks.filter(row => row?.owner === owner);
    if (selected.length !== 1) return result('unknown','ledger-owner-ambiguous');
    const row = selected[0];
    let digest;
    try { digest = hash(JSON.stringify(index === 0 ? ownLedger : peerLedger)); } catch { return result('unknown','invalid-ledger-snapshot'); }
    if (!evidence(row) || row.readStatus !== 'ok' || row.ownershipKnown !== true || row.result !== states[index] || row.ledgerDigest !== digest) return result('unknown','ledger-proof-mismatch');
  }
  const eligible = proof.eligibility;
  if (!evidence(eligible) || eligible.explicitRecommendation !== true || eligible.matchesOwnedProject !== true || eligible.ownedProject !== true || !nonempty(eligible.projectId) || !nonempty(eligible.projectRef)) return result('unknown','eligibility-evidence-required');
  const identity = proof.identity;
  let url;
  if (!nonempty(identity?.url) || identity.url !== identity.url.trim()) return result('unknown','account-session-evidence-required');
  try { url = new URL(identity?.url); } catch { return result('unknown','account-session-evidence-required'); }
  if (!evidence(identity) || identity.provider !== 'codex-embedded' || identity.verified !== true || !nonempty(identity.tabId) || url.protocol !== 'https:' || !['x.com','www.x.com'].includes(url.hostname) || !new RegExp('^/[^/]+/status/' + scope.postId + '(?:/|$)').test(url.pathname)) return result('unknown','account-session-evidence-required');
  const thread = proof.thread;
  if (!evidence(thread) || thread.tabId !== identity.tabId || thread.readStatus !== 'ok' || thread.complete !== true || thread.allRepliesExpanded !== true || thread.hasHiddenReplies !== false || thread.truncated !== false || thread.ownReplyFound !== false || !Array.isArray(thread.ownReplyIds) || thread.ownReplyIds.length !== 0) return result('unknown','incomplete-original-thread');
  const conversation = proof.conversation;
  if (!evidence(conversation) || conversation.tabId !== identity.tabId || conversation.readStatus !== 'ok' || conversation.complete !== true || conversation.truncated !== false || conversation.result !== 'none' || conversation.ownReplyFound !== false || conversation.query !== 'from:' + scope.account + ' conversation_id:' + scope.postId) return result('unknown','incomplete-account-conversation');
  return result(states.includes('candidate') ? 'seen' : 'clear','candidate-evidence-complete');
}
function readCandidate(proofFile, ownFile, peerFile, now = Date.now()) {
  const read = file => {
    try {
      if (typeof file !== 'string' || !path.isAbsolute(file) || fs.statSync(file).size > 16 * 1024 * 1024) return null;
      return JSON.parse(fs.readFileSync(file,'utf8'));
    } catch { return null; }
  };
  const proof = read(proofFile), own = read(ownFile), peer = read(peerFile);
  let sameFile = false;
  try {
    const ownStat = fs.statSync(ownFile, {bigint:true}), peerStat = fs.statSync(peerFile, {bigint:true});
    sameFile = fs.realpathSync(ownFile) === fs.realpathSync(peerFile) || (ownStat.ino !== 0n && ownStat.dev === peerStat.dev && ownStat.ino === peerStat.ino);
  } catch { /* Missing or unreadable documents are already represented by null. */ }
  return inspectCandidate(proof, own, sameFile ? null : peer, now);
}
function update(file, transform) {
  if (!path.isAbsolute(file)) throw Error('ABSOLUTE_PRIVATE_PATH_REQUIRED');
  const shared = fs.realpathSync(path.resolve(__dirname, '../../../..'));
  let ancestor = path.resolve(file);
  while (!fs.existsSync(ancestor)) ancestor = path.dirname(ancestor);
  file = path.resolve(fs.realpathSync(ancestor), path.relative(ancestor, path.resolve(file)));
  const relative = path.relative(shared, file);
  if (relative === '' || (!relative.startsWith('..' + path.sep) && relative !== '..' && !path.isAbsolute(relative))) throw Error('PRIVATE_STATE_IN_SHARED_SOURCE');

  fs.mkdirSync(path.dirname(file), {recursive:true});
  const lock = file+'.lock', token = randomUUID();
  const fd = fs.openSync(lock,'wx');
  try {
    fs.writeFileSync(fd,JSON.stringify({pid:process.pid,token}));
    const previous = fs.existsSync(file) ? JSON.parse(fs.readFileSync(file,'utf8')) : null;
    const next = transform(previous);
    const tmp = file+'.'+token+'.tmp';
    fs.writeFileSync(tmp,JSON.stringify(next,null,2)+'\n',{flag:'wx'});
    fs.renameSync(tmp,file);
    return next;
  } finally { fs.closeSync(fd); fs.unlinkSync(lock); }
}
module.exports = {hash,claim,finish,delivery,notify,reviewValid,selectFormal,dedup,readPeer,inspectCandidate,readCandidate,update};
if(require.main === module) {
  const [op,file,encoded,peerFile] = process.argv.slice(2);
  if (!file || !['claim','finish','delivery','inspect','candidate-check'].includes(op)) throw Error('usage: routine-state.cjs claim|finish|delivery|inspect FILE [JSON]; candidate-check PROOF OWN_LEDGER PEER_LEDGER');
  if (op === 'candidate-check') console.log(JSON.stringify(readCandidate(file,encoded,peerFile)));
  else if (op === 'inspect') console.log(fs.existsSync(file)?fs.readFileSync(file,'utf8'):'null');
  else {
    const args = encoded ? JSON.parse(encoded) : {};
    const now = Date.now();
    console.log(JSON.stringify(update(file, s => op === 'claim' ? claim(s,now) :
      op === 'finish' ? finish(s,args.attemptId,args.status,now,args.artifact) : delivery(s,args.status,args.receipt))));
  }
}
