import test from 'node:test';import assert from 'node:assert/strict';
import {auditRealityEngine,auditRealityFocus,auditRealityChain,realityCases,REALITY_ANGLES} from '../scripts/development/royal-reality-check.mjs';
import {buildUnitedCityDocument} from '../scripts/development/royal-connected-fixture.mjs';
import {verifyRealityReceipt,realityFixture} from '../scripts/development/royal-reality-browser.mjs';
test('Reality audit declares twenty-two editing trials and executes complete small lifecycles',()=>{
 const input=buildUnitedCityDocument(4,{columns:4,capacityAudit:true}),cases=realityCases(input);assert.equal(cases.length,22);assert.equal(new Set(cases.map(c=>c.id)).size,22);assert.deepEqual(cases.slice(0,10).map(c=>c.request.angleDegrees),REALITY_ANGLES);const r=auditRealityEngine();assert.equal(r.rows.length,22);assert(r.rows.every(x=>x.status==='passed'&&x.cancel&&x.exactReplay));
});
test('Reality reproduces the distant pending-Review focus defect on the actual 2K render plan',()=>{assert.equal(auditRealityFocus().buildings,2048);});
test('Reality browser evidence cannot omit actual controls or substitute source, build, trial or camera',()=>{
 const m={source:'a'.repeat(40),runId:'42',attempt:'1',engine:'firefox',sha256:'b'.repeat(64),inputSha256:'c'.repeat(64)},r=realityFixture(m);assert(verifyRealityReceipt(r,m));
 for(const mutate of [x=>x.source='d'.repeat(40),x=>x.sha256='d'.repeat(64),x=>x.trials.pop(),x=>x.trials[0].status='refused',x=>x.controls.keyboardApply=false,x=>x.controls.focusExpected.x++,x=>x.controls.buildings=32,x=>x.errors.push('failure'),x=>x.controls.reviewAtomic=false]){const x=structuredClone(r);mutate(x);assert.throws(()=>verifyRealityReceipt(x,m));}
});

test('Reality copy move rotate resize chain replays every edit and branches safely',()=>{const r=auditRealityChain();assert.equal(r.rows.length,4);assert.equal(r.replays,8);assert(r.branch&&r.reopened);});
