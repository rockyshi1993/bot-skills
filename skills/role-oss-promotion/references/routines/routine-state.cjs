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
module.exports = {hash,claim,finish,delivery,notify,reviewValid,selectFormal,dedup,readPeer,update};
if(require.main === module) {
  const [op,file,encoded] = process.argv.slice(2);
  if (!file || !['claim','finish','delivery','inspect'].includes(op)) throw Error('usage: routine-state.cjs claim|finish|delivery|inspect FILE [JSON]');
  if (op === 'inspect') console.log(fs.existsSync(file)?fs.readFileSync(file,'utf8'):'null');
  else {
    const args = encoded ? JSON.parse(encoded) : {};
    const now = Date.now();
    console.log(JSON.stringify(update(file, s => op === 'claim' ? claim(s,now) :
      op === 'finish' ? finish(s,args.attemptId,args.status,now,args.artifact) : delivery(s,args.status,args.receipt))));
  }
}
