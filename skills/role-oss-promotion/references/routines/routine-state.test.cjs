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

const {test} = require('node:test');
function candidateFixture() {
  const now = Date.parse('2026-11-04T10:00:00+08:00');
  const own = {schemaVersion:1,historyStatus:'unknown',coverage:null,entries:[]};
  const peer = structuredClone(own);
  const base = {platform:'x',postId:'123',account:'fixture_user',tabId:'fixture-tab',observedAt:now,sourceRef:'isolated-fixture-not-production'};
  const proof = {schemaVersion:1,platform:'x',postId:'123',account:'fixture_user',
    eligibility:{...base,explicitRecommendation:true,matchesOwnedProject:true,ownedProject:true,projectId:'fixture/tool',projectRef:'isolated-project-evidence'},
    identity:{...base,provider:'codex-embedded',verified:true,url:'https://x.com/fixture_author/status/123'},
    thread:{...base,readStatus:'ok',complete:true,allRepliesExpanded:true,hasHiddenReplies:false,truncated:false,ownReplyFound:false,ownReplyIds:[]},
    conversation:{...base,readStatus:'ok',complete:true,truncated:false,result:'none',ownReplyFound:false,query:'from:fixture_user conversation_id:123'},
    ledgerChecks:['oss-promotion','x-community'].map(owner=>({...base,owner,sourceRef:'isolated-ledger-'+owner,readStatus:'ok',ownershipKnown:true,result:'absent',ledgerDigest:r.hash(JSON.stringify(own))}))};
  return {proof,own,peer,now};
}
const decide = f => r.inspectCandidate(f.proof,f.own,f.peer,f.now);

test('complete single-post evidence permits only a draft while global history remains unknown',()=>{
  const f=candidateFixture(), before=JSON.stringify(f);
  a.equal(r.dedup(f.own,'x','123','oss-promotion'),'unknown');
  a.equal(decide(f).status,'clear');a.equal(decide(f).canDraft,true);a.equal(decide(f).canPublish,false);
  a.equal(decide(f).evidenceFormatOnly,true);a.equal(JSON.stringify(f),before);
});
test('positive ledger occupancy wins over unknown history, malformed earlier entries and stale proof',()=>{
  for(const owner of ['oss-promotion','x-community']) for(const stage of ['draft','generated','review-pending','delivery-pending','delivered','sent','send-unknown']){
    const f=candidateFixture();f.own.entries.push(null,{platform:'twitter',postId:'123',owner:'x-community',stage:'sent'},{platform:'x',postId:'123',owner,stage});
    f.proof.identity.observedAt=0;
    a.equal(decide(f).status,'conflict',owner+'/'+stage);a.equal(decide(f).canDraft,false);
  }
  const f=candidateFixture();f.peer.entries.push({platform:'x',postId:'123',owner:'x-community',stage:'candidate'});
  a.equal(decide(f).status,'conflict');
});
test('a missing own ledger cannot conceal a known peer conflict',()=>{
  const f=candidateFixture();f.own=null;f.peer.entries.push({platform:'x',postId:'123',owner:'x-community',stage:'sent'});
  a.equal(decide(f).status,'conflict');
});
test('an own candidate can be reused without creating a second candidate',()=>{
  const f=candidateFixture();f.own.entries.push({platform:'x',postId:'123',owner:'oss-promotion',stage:'candidate'});
  f.proof.ledgerChecks[0].result='candidate';f.proof.ledgerChecks[0].ledgerDigest=r.hash(JSON.stringify(f.own));
  a.equal(decide(f).status,'seen');a.equal(decide(f).reuseExistingCandidate,true);
});
test('known other posts are separate; unknown platforms and noncanonical keys stay unknown',()=>{
  const f=candidateFixture();f.own.entries.push({platform:'x',postId:'456',owner:'x-community',stage:'sent'});
  f.proof.ledgerChecks[0].ledgerDigest=r.hash(JSON.stringify(f.own));
  a.equal(decide(f).status,'clear');
  f.proof.platform='unsupported-platform';a.equal(decide(f).status,'unknown');
  for(const platform of ['twitter','another-platform',null]){
    const invalid=candidateFixture();invalid.own.entries.push({platform,postId:'123',owner:'x-community',stage:'sent'});
    invalid.proof.ledgerChecks[0].ledgerDigest=r.hash(JSON.stringify(invalid.own));a.equal(decide(invalid).status,'unknown');
  }
  for(const postId of ['',null,123,' 123 ','00123','0','123-invalid']){
    const invalid=candidateFixture();invalid.own.entries.push({platform:'x',postId,owner:'x-community',stage:'sent'});
    invalid.proof.ledgerChecks[0].ledgerDigest=r.hash(JSON.stringify(invalid.own));a.equal(decide(invalid).status,'unknown');
  }
});
test('unknown per-post record ownership or stage cannot be cleared by platform evidence',()=>{
  for(const row of [{platform:'x',postId:'123',owner:'unresolved',stage:'draft'},
    {platform:'x',postId:'123',owner:'x-community',stage:'unknown'},
    {platform:'x',postId:'123',account:'another_user',owner:'oss-promotion',stage:'candidate'}]){
    const f=candidateFixture();f.peer.entries.push(row);a.equal(decide(f).status,'unknown');
  }
});
test('same-account positive reply evidence blocks drafts even when ledgers are empty',()=>{
  for(const section of ['thread','conversation']){
    const f=candidateFixture();f.proof[section].ownReplyFound=true;a.equal(decide(f).status,'conflict');
  }
  const f=candidateFixture();f.proof.thread.ownReplyIds=['reply'];a.equal(decide(f).status,'conflict');
});
test('zero search results alone are insufficient',()=>{
  const f=candidateFixture();delete f.proof.thread;a.equal(decide(f).status,'unknown');a.equal(decide(f).canDraft,false);
});
test('unexpanded, hidden, truncated and failed thread reads remain unknown',()=>{
  for(const [key,value] of [['complete',false],['allRepliesExpanded',false],['hasHiddenReplies',true],['truncated',true],['readStatus','failed'],['ownReplyFound',undefined],['ownReplyIds',undefined]]){
    const f=candidateFixture();f.proof.thread[key]=value;a.equal(decide(f).status,'unknown',key);
  }
});
test('failed, partial, wrong-query or unverified account conversation reads remain unknown',()=>{
  for(const [key,value] of [['complete',false],['truncated',true],['readStatus','failed'],['result','unknown'],['query','from:another_user conversation_id:123'],['query','from:fixture_user conversation_id:456']]){
    const f=candidateFixture();f.proof.conversation[key]=value;a.equal(decide(f).status,'unknown',key);
  }
});
test('all evidence is bound to the original platform, post, account and fresh observation time',()=>{
  for(const section of ['eligibility','identity','thread','conversation']) for(const [key,value] of [
    ['platform','another-platform'],['postId','456'],['account','another_user'],['observedAt',0],
    ['observedAt',Date.parse('2026-11-04T10:01:00+08:00')],['observedAt','not-a-time'],['sourceRef','   ']]){
    const f=candidateFixture();f.proof[section][key]=value;a.equal(decide(f).status,'unknown',section+'/'+key);
  }
});
test('both current ledger snapshots need matching digests and unambiguous read receipts',()=>{
  for(const index of [0,1]) for(const [key,value] of [['owner','unresolved'],['readStatus','failed'],['ownershipKnown',false],
    ['ledgerDigest','0'.repeat(64)],['result','unknown'],['account','another_user'],['observedAt',0]]){
    const f=candidateFixture();f.proof.ledgerChecks[index][key]=value;a.equal(decide(f).status,'unknown',index+'/'+key);
  }
  const f=candidateFixture();f.proof.ledgerChecks[1]=f.proof.ledgerChecks[0];a.equal(decide(f).status,'unknown');
  const duplicate=candidateFixture();duplicate.proof.ledgerChecks[1].sourceRef=duplicate.proof.ledgerChecks[0].sourceRef;a.equal(decide(duplicate).status,'unknown');
});
test('unreadable, malformed or unsupported ledger snapshots never mean an empty history',()=>{
  for(const ledger of [null,{schemaVersion:2,historyStatus:'unknown',entries:[]},
    {schemaVersion:1,historyStatus:'unknown',entries:null},{schemaVersion:1,historyStatus:'unknown',entries:[null]},
    {schemaVersion:1,account:'another_user',historyStatus:'unknown',entries:[]}]){
    const f=candidateFixture();f.peer=ledger;a.equal(decide(f).status,'unknown');
  }
});
test('recommendation requests and owned matching projects are mandatory',()=>{
  for(const key of ['explicitRecommendation','matchesOwnedProject','ownedProject']){
    const f=candidateFixture();f.proof.eligibility[key]=false;a.equal(decide(f).status,'ineligible');a.equal(decide(f).canDraft,false);
  }
  const f=candidateFixture();delete f.proof.eligibility.projectRef;a.equal(decide(f).status,'unknown');
});
test('ineligible candidates can be skipped without repairing global historical coverage',()=>{
  const f=candidateFixture();f.proof.eligibility.matchesOwnedProject=false;f.peer=null;
  a.equal(decide(f).status,'ineligible');a.equal(f.own.historyStatus,'unknown');a.equal(f.own.coverage,null);
});
test('a logged-in account alone is insufficient without the same original X post',()=>{
  for(const [key,value]of [['verified',false],['provider','external-browser'],['tabId',''],['url','https://x.com/home'],
    ['url','https://example.com/fixture_author/status/123'],['url','https://x.com/fixture_author/status/456'],
    ['url',['https://x.com/fixture_author/status/123']],['url',' https://x.com/fixture_author/status/123 ']]){
    const f=candidateFixture();f.proof.identity[key]=value;a.equal(decide(f).status,'unknown',key);
  }
});
test('thread and conversation observations must use the same embedded tab',()=>{
  for(const section of ['thread','conversation']){
    const f=candidateFixture();f.proof[section].tabId='another-tab';a.equal(decide(f).status,'unknown');
  }
});
test('the candidate CLI is read-only and corrupt peer files stay unknown',t=>{
  const {spawnSync}=require('node:child_process'), f=candidateFixture();
  const dir=fs.mkdtempSync(path.join(os.tmpdir(),'candidate-readonly-'));
  t.after(()=>fs.rmSync(dir,{recursive:true,force:true}));
  const files=['proof.json','own.json','peer.json'].map(name=>path.join(dir,name));
  [f.proof,f.own,f.peer].forEach((value,index)=>fs.writeFileSync(files[index],JSON.stringify(value)));
  const before=files.map(file=>fs.readFileSync(file));
  a.equal(r.readCandidate(...files,f.now).status,'clear');
  a.equal(r.readCandidate(files[0],files[1],files[1],f.now).status,'unknown');
  const alias=path.join(dir,'same-ledger-hardlink.json');fs.linkSync(files[1],alias);
  a.equal(r.readCandidate(files[0],files[1],alias,f.now).status,'unknown');
  files.forEach((file,index)=>a.deepEqual(fs.readFileSync(file),before[index]));
  const fresh=Date.now();
  for(const section of ['eligibility','identity','thread','conversation']) f.proof[section].observedAt=fresh;
  for(const row of f.proof.ledgerChecks) row.observedAt=fresh;
  fs.writeFileSync(files[0],JSON.stringify(f.proof));
  const command=[__filename.replace(/\.test\.cjs$/,'.cjs'),'candidate-check',...files];
  const clear=spawnSync(process.execPath,command,{encoding:'utf8',windowsHide:true});
  a.equal(clear.status,0,clear.stderr);a.equal(JSON.parse(clear.stdout).status,'clear');a.equal(JSON.parse(clear.stdout).canPublish,false);
  fs.writeFileSync(files[2],'{invalid');
  const child=spawnSync(process.execPath,command,{encoding:'utf8',windowsHide:true});
  a.equal(child.status,0,child.stderr);a.equal(JSON.parse(child.stdout).status,'unknown');
  a.equal(fs.readFileSync(files[2],'utf8'),'{invalid');
  a.equal(r.readCandidate(files[0],files[1],path.join(dir,'missing'),f.now).status,'unknown');
  const huge=path.join(dir,'oversized');fs.writeFileSync(huge,'');fs.truncateSync(huge,16*1024*1024+1);
  a.equal(r.readCandidate(files[0],files[1],huge,f.now).status,'unknown');
});
