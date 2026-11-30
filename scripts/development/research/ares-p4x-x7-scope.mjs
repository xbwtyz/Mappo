import {readFileSync} from 'node:fs';
import {riFreeze,riCompare} from '../../../src/core/road-impact-model.js';
export const X7_SCOPE=riFreeze(JSON.parse(readFileSync(new URL('../../../tests/fixtures/ares-p4x-x7-minima.json',import.meta.url),'utf8')));
export const X7_IDS=Object.freeze(X7_SCOPE.rows.map(r=>r.id));
const histogram={};
for(const r of X7_SCOPE.rows){
  if(!Number.isInteger(r.minimum)||r.minimum<5||r.minimum>10||r.witness.length!==r.minimum||new Set(r.witness).size!==r.minimum)throw Error('Invalid X7 frozen minimum.');
  histogram[r.minimum]=(histogram[r.minimum]??0)+1;
}
if(X7_IDS.length!==17||new Set(X7_IDS).size!==17||JSON.stringify(histogram)!==JSON.stringify({5:4,6:6,7:2,9:4,10:1}))throw Error('Invalid X7 frozen inventory.');
export function x7Recipe(caseId){
  const r=typeof caseId==='string'&&caseId.startsWith('g:')?X7_SCOPE.rows.find(r=>r.id===caseId.slice(2)):null;
  if(!r)throw Error('Unapproved X7 research case.');
  return r;
}
export function x7Options(caseId){
  const r=x7Recipe(caseId);
  return Object.freeze({mode:'adaptive',maxObjects:10000,maxHops:6,maxCandidates:256,maxNeighbors:r.minimum});
}
export {x7Groups} from './ares-p4-operation-minimum-groups.mjs';
