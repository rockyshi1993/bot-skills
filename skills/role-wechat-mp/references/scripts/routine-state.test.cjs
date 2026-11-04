'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { change } = require('./routine-state.cjs');
test('ownership, waiting resume, delivery receipts and old history preservation', () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'wechat-state-'));
  try {
    const file = path.join(dir, 'state.json');
    fs.writeFileSync(file, JSON.stringify({schemaVersion:1, priorPublicationRecords:null, runs:{}}));
    const input = {taskKey:'weekly-review',periodKey:'2026-11-09',plannedAt:'2026-11-09T09:30:00+08:00',now:'2026-11-09T09:30:00+08:00'};
    const first = change(file,'claim',input);
    assert.equal(change(file,'claim',input).reason,'BUSY');
    assert.throws(()=>change(file,'record',{...input,ownerToken:'wrong',stage:'completed'}),/OWNER/);
    change(file,'record',{...input,ownerToken:first.run.ownerToken,stage:'waiting-scan'});
    const next = change(file,'claim',input);
    assert.equal(next.run.resumeFrom,'waiting-scan');
    assert.equal(next.run.platformReconciliationRequired,true);
    change(file,'record',{...input,ownerToken:next.run.ownerToken,stage:'completed'});
    assert.throws(()=>change(file,'record',{...input,ownerToken:next.run.ownerToken,stage:'delivered'}),/RECEIPT/);
    change(file,'record',{...input,ownerToken:next.run.ownerToken,stage:'delivered',receipt:{messageId:'fixture',artifactHash:'fixture'}});
    assert.equal(change(file,'claim',input).reason,'DELIVERED');
    assert.equal(JSON.parse(fs.readFileSync(file)).priorPublicationRecords,null);
    fs.writeFileSync(file+'.lock','fixture');
    assert.throws(()=>change(file,'claim',input),/EEXIST/);
    fs.unlinkSync(file+'.lock');
  } finally { fs.rmSync(dir,{recursive:true,force:true}); }
});
test('expired owner cannot commit and recovery requires reconciliation',()=>{
  const dir=fs.mkdtempSync(path.join(os.tmpdir(),'wechat-state-'));
  try {
    const file=path.join(dir,'state.json');
    const input={taskKey:'daily-prepare',periodKey:'2026-11-09',plannedAt:'2026-11-09T08:30:00+08:00',now:'2026-11-09T08:30:00+08:00'};
    const run=change(file,'claim',input).run;
    const late={...input,now:'2026-11-09T09:00:00+08:00'};
    assert.throws(()=>change(file,'record',{...late,ownerToken:run.ownerToken,stage:'completed'}),/EXPIRED/);
    assert.equal(change(file,'claim',late).run.platformReconciliationRequired,true);
  } finally {fs.rmSync(dir,{recursive:true,force:true});}
});
