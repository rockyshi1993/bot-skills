'use strict';
const a = require('node:assert/strict');
const fs = require('node:fs'), os=require('node:os'), path=require('node:path');
const r = require('./routine-state.cjs');
let s = r.claim(null,1000,100);
a.throws(()=>r.claim(s,1050),/busy/);
let retry = r.claim(s,1101,100);
a.equal(retry.attempts[0].status,'expired');
a.throws(()=>r.finish(retry,s.attempts[0].id,'no-change',1102),/stale/);
const artifact={path:'isolated-draft.txt',sha256:r.hash('draft-v1')};
retry=r.finish(retry,retry.attempts.at(-1).id,'generated',1102,artifact);
retry=r.delivery(retry,'pending');
a.throws(()=>r.claim(retry,9999),/reconcile/);
a.throws(()=>r.delivery(retry,'delivered'),/receipt/);
retry=r.delivery(retry,'delivered','chat-message:isolated-test');
a.throws(()=>r.claim(retry,10000),/already-delivered/);
a.equal(r.reviewValid(artifact,{status:'accepted',sha256:r.hash('different'),receipt:'r',requestedAt:1,receivedAt:2},3),false);
a.equal(r.reviewValid(artifact,{status:'accepted',sha256:artifact.sha256,receipt:'r',requestedAt:1,receivedAt:2},3),true);
a.equal(r.dedup(null,'x','1','oss-promotion'),'unknown');
a.equal(r.dedup({schemaVersion:1,historyStatus:'verified',coverage:{complete:true},entries:[{platform:'x',postId:'1',owner:'x-community',stage:'draft'}]},'x','1','oss-promotion'),'conflict');
a.equal(r.dedup({schemaVersion:1,historyStatus:'verified',entries:[]},'x','1','oss-promotion'),'unknown');
a.equal(r.notify(r.notify(null,'error'),'error').shouldNotify,false);
a.equal(r.notify(null,'error').shouldNotify,true);
a.throws(()=>r.selectFormal([],false),/partial-release/);
a.equal(r.selectFormal([],true).length,0);
a.deepEqual(r.selectFormal([
  {id:1,tag_name:'v9',published_at:'2026-01-01T00:00:00Z'},
  {id:2,tag_name:'v10',published_at:'2026-02-01T00:00:00Z'},
  {id:3,draft:true,published_at:'2026-03-01T00:00:00Z'},
  {id:4,prerelease:true,published_at:'2026-04-01T00:00:00Z'}
],true).map(x=>x.id),[2,1]);
const tmp=fs.mkdtempSync(path.join(os.tmpdir(),'oss-routine-test-')), file=path.join(tmp,'state.json');
r.update(file,()=>({ok:1}));a.equal(JSON.parse(fs.readFileSync(file)).ok,1);
fs.writeFileSync(file+'.lock','test-lock');
a.throws(()=>r.update(file,()=>({ok:2})),/EEXIST/);a.equal(JSON.parse(fs.readFileSync(file)).ok,1);
fs.unlinkSync(file+'.lock');fs.unlinkSync(file);fs.rmdirSync(tmp);
console.log('PASS: lease expiry, stale writer, crash checkpoints, receipt reconciliation, review hash, cross-owner dedup, failure notification and atomic writer exclusion');
