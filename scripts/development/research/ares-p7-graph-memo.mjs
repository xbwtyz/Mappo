import {utf8Size} from '../../../src/data/project-format.js';
import {aresReplayJson} from '../../../src/core/ares-diagnostic-replay.js';
import {buildP6BudgetedRoadGraph} from './ares-p6-budgeted-graph.mjs';
import {createP7GraphRecordMemo} from './ares-p7-graph-record-memo.mjs';

// Detached search preparation only. Independent graph/stored-city verifiers
// never receive this memo. Keys retain array order, every enumerable field,
// and IEEE -0; a changed record cannot reuse a prior graph.
export const P7_GRAPH_MEMO_LIMITS=Object.freeze({entries:64,keyChars:4000000,entryChars:1000000});
export function createP7GraphMemo({recordReuse=false}={}){
 const recordMemo=recordReuse?createP7GraphRecordMemo():null;
 const rows=new Map();let keyChars=0,hits=0,misses=0,evictions=0,lookupWork=0,grossWorkAvoided=0;
 return Object.freeze({
  build(city,budget){
   const before=budget.snapshot().work;
   let key;
   try{
    key=aresReplayJson({nodes:city.nodes,roads:city.roads},budget);
    budget.spend(Math.max(1,Math.ceil(utf8Size(key)/64)));
   }finally{lookupWork+=budget.snapshot().work-before;}
   const cached=rows.get(key);
   if(cached){hits++;grossWorkAvoided+=cached.work;return cached.graph;}
   misses++;
   const start=budget.snapshot().work;
   const graph=buildP6BudgetedRoadGraph(city,budget,{recordMemo});
   // An interrupted computation never reaches here. A graph's intrinsic work
   // limit also cannot become a reusable claim of completed analysis.
   if(key.length<=P7_GRAPH_MEMO_LIMITS.entryChars&&!graph.issues.some(i=>i.code==='graph-work-limit')){
    while(rows.size>=P7_GRAPH_MEMO_LIMITS.entries||keyChars+key.length>P7_GRAPH_MEMO_LIMITS.keyChars){
     const oldest=rows.keys().next().value;keyChars-=oldest.length;rows.delete(oldest);evictions++;
    }
    rows.set(key,{graph,work:budget.snapshot().work-start});keyChars+=key.length;
   }
   return graph;
  },
  snapshot:()=>Object.freeze({hits,misses,evictions,entries:rows.size,keyChars,lookupWork,grossWorkAvoided,...(recordMemo?recordMemo.snapshot():{})})
 });
}
export function buildP7MemoGraph(city,budget,memo=null){
 return memo?memo.build(city,budget):buildP6BudgetedRoadGraph(city,budget);
}
