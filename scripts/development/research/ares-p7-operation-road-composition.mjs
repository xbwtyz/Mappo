// D-07.2A: operation-bound road composition. No recipe IDs, archives,
// corpus materialization, classification or Apply authority.
// Callers independently bind source and witness; these helpers do not
// authorize execution. Preserve existing shared budget and exact charges.
import {createHash} from 'node:crypto';
import {aresReplayJson} from '../../../src/core/ares-diagnostic-replay.js';
import {rankP7RoadProposals} from './ares-p7-budget-scheduler.mjs';
export function hashP7OperationValue(value,b){
 const json=aresReplayJson(value,b);
 b.spend(Math.max(1,Math.ceil(Buffer.byteLength(json)/64)));
 return createHash('sha256').update(json,'utf8').digest('hex');
}
export function rankP7OperationRoadCandidates(project,operation,source,candidates,b){
 if(hashP7OperationValue(project,b)!==source)throw Error('Scheduling source mismatch.');
 return rankP7RoadProposals(project.city,operation,candidates,b);
}
export {buildP7OperationRoadCandidate} from './ares-p7-operation-road-records.mjs';
