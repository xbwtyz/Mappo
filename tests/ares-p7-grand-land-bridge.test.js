import test from 'node:test';
import assert from 'node:assert/strict';
import {measureNewLands} from '../scripts/development/research/ares-p7-border-broadening-new-lands.mjs';
import {materializeFreshBoundaryCase} from '../scripts/development/research/ares-p7-fresh-boundary-input.mjs';
import {createLareBudget} from '../src/core/reconciliation-budget.js';
const limits={work:64000000,stateExpansions:262144};
for(const m of ['radial','organic','planned','linear'])test('Grand Tournament fresh road to whole land '+m,{timeout:240000},async()=>{
 const id='p7:fresh:p6-'+m+'-01',source=materializeFreshBoundaryCase(id);
 const parent=createLareBudget(limits,{ceiling:limits});
 const r=await measureNewLands(id,{research:true,unification:true,terminalFrontage:true,terminalAdaptation:true,combinedFrontage:true,optimizedFrontage:true,wholeLand:true,parent});
 assert.equal(r.source,source.source);assert.equal(r.authority,'none');assert.equal(r.delta,null);
 assert.deepEqual(r.stats,parent.snapshot());
 assert.ok(r.stats.work<=limits.work&&r.stats.expansions<=limits.stateExpansions);
 assert.ok(['measured','road-refused','budget-refused','selection-unavailable','protected-movement-held','protected-change-held','unsupported-landscape'].includes(r.status));
 if(m!=='planned'){assert.ok(r.trials.length>0,'Previously verified road must enter land bridge');assert.ok(r.trials.some(t=>t.physicalFingerprint),'Previously verified road must enter physical arrangement');}
 for(const t of r.trials){
  if(t.stats){assert.ok(t.stats.work<=4000000&&t.stats.expansions<=16384);}
  if(t.combinedFrontage?.completeCandidate){assert.equal(t.combinedFrontage.completeCandidate.authority,'none');assert.equal(t.combinedFrontage.completeCandidate.landVerified,false);}
 }
 console.log('P7_GRAND_LAND_BRIDGE '+JSON.stringify({id,source:r.source,status:r.status,reason:r.reason,stats:r.stats,trials:r.trials.map(t=>({strategy:t.strategy,projection:t.projection,axis:t.axis,status:t.status,reason:t.reason,faceCount:t.faceCount,physicalFingerprint:t.physicalFingerprint,combinedStatus:t.combinedFrontage?.status,complete:t.combinedFrontage?.completeCandidate&&{status:t.combinedFrontage.completeCandidate.status,reason:t.combinedFrontage.completeCandidate.reason,counts:t.combinedFrontage.completeCandidate.counts,blockers:t.combinedFrontage.completeCandidate.blockers,landVerified:t.combinedFrontage.completeCandidate.landVerified},stats:t.stats}))}));
});
