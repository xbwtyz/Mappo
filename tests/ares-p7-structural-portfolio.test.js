import test from 'node:test';
import assert from 'node:assert/strict';
import {treasuryStructuralPortfolio,treasuryPhases} from '../scripts/development/research/ares-p7-treasury-reform.mjs';
const complete={requested:true,research:true,fresh:true,exact:true,schema11Screen:true,treasuryReform:true,physicalDemolitionBridge:true,structuralTransport:true,structuralBlocks:true,structuralAssembly:true,structuralVerification:true};
test('Virtual diagnostic portfolio remains default and explicit structural-only mode requires every qualification condition',()=>{
 assert.equal(treasuryStructuralPortfolio(),false);
 assert.equal(treasuryStructuralPortfolio({...complete,requested:false}),false);
 assert.equal(treasuryStructuralPortfolio(complete),true);
 for(const flag of Object.keys(complete).filter(k=>k!=='requested')){
  assert.throws(()=>treasuryStructuralPortfolio({...complete,[flag]:false}),/complete exact physical qualification/,flag);
  assert.throws(()=>treasuryStructuralPortfolio({...complete,[flag]:'yes'}),/complete exact physical qualification/,flag);
 }
 assert.throws(()=>treasuryStructuralPortfolio({...complete,requested:'yes'}),/Invalid structural portfolio option/);
 assert.deepEqual(treasuryPhases(true),['physical','virtual']);
});
