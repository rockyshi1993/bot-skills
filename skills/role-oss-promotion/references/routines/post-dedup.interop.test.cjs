'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),os=require('node:os'),path=require('node:path');
const local=require('./routine-state.cjs');
if(!process.argv[2]) throw Error('Pass explicit peer module path; no platform or production ledger is accessed.');
const peer=require(path.resolve(process.argv[2]));
const ledger=entries=>({schemaVersion:1,historyStatus:'verified',coverage:{complete:true},entries});
const entry=(owner,stage)=>({platform:'x',postId:'123',owner,stage,artifactHash:null,receipt:null});
let checked=0;
function check(value,id,owner,expected){
  assert.equal(local.dedup(value,'x',id,owner),expected);
  assert.equal(peer.inspect(value,'x',id,owner),expected);
  checked++;
}
for(const value of [null,{schemaVersion:1,historyStatus:'unknown',coverage:{complete:true},entries:[]},
 {schemaVersion:1,historyStatus:'verified',entries:[]},
 {schemaVersion:1,historyStatus:'verified',coverage:{complete:false},entries:[]},
 {schemaVersion:2,historyStatus:'verified',coverage:{complete:true},entries:[]}]){
 check(value,'123','oss-promotion','unknown');
}
for(const owner of ['oss-promotion','x-community']){
 for(const stage of ['candidate','draft','generated','review-pending','delivery-pending','delivered','sent','send-unknown']){
  check(ledger([entry(owner,stage)]),'123',owner,stage==='candidate'?'seen':'conflict');
  check(ledger([entry(owner,stage)]),'123',owner==='oss-promotion'?'x-community':'oss-promotion','conflict');
  check(ledger([entry(owner,stage)]),'456',owner,'clear');
 }
}
check(ledger([entry('bad-owner','candidate')]),'123','oss-promotion','unknown');
check(ledger([entry('oss-promotion','published')]),'123','oss-promotion','unknown');
check(ledger([entry('oss-promotion','not-a-stage')]),'123','oss-promotion','unknown');
check(ledger([]),'123','invalid-owner','unknown');
const tmp=fs.mkdtempSync(path.join(os.tmpdir(),'oss-peer-dedup-'));
try {
 const file=path.join(tmp,'peer.json'),missing=path.join(tmp,'not-created.json');
 assert.equal(local.readPeer(missing,'x','123','oss-promotion'),'unknown');
 assert.equal(peer.readPeer(missing,'x','123','oss-promotion'),'unknown');
 for(const value of [ledger([entry('x-community','generated')]),{schemaVersion:1,historyStatus:'unknown',entries:null}]){
  fs.writeFileSync(file,JSON.stringify(value));
  const before=fs.readFileSync(file,'utf8');
  assert.equal(local.readPeer(file,'x','123','oss-promotion'),peer.readPeer(file,'x','123','oss-promotion'));
  assert.equal(fs.readFileSync(file,'utf8'),before);checked++;
 }
 fs.writeFileSync(file,'{broken');
 assert.equal(local.readPeer(file,'x','123','oss-promotion'),'unknown');
 assert.equal(peer.readPeer(file,'x','123','oss-promotion'),'unknown');
} finally {
 const file=path.join(tmp,'peer.json');if(fs.existsSync(file))fs.unlinkSync(file);fs.rmdirSync(tmp);
}
console.log(JSON.stringify({status:'PASS',pairedCases:checked,peerReadOnly:true,productionLedgerCreated:false,atomicCrossBotClaimVerified:false,
 malformedPeerBehavior:'both=unknown;caller-records-diagnostics'}));
