import {accelerationClock} from './acceleration-clock.js';
// RC-5A: opt-in synchronous research observation only. No validation receipts,
// meter charges, world mutation, persistence or public API. Never enables optimization.
let active=null;
const EVENT_LIMIT=512,SNAPSHOT_LIMIT=262144,RETAIN_LIMIT=4194304;
export function nwCreateRoyalLedger({detail=false}={}){
 let report=null;
 return Object.freeze({
  observe(run){
   if(active)throw Error('Nested Royal Ledger observation');
   const state={events:[],attempts:[],stack:[],detail:detail?new Map():null,snapshots:new Map(),retained:0,dropped:0,skippedSnapshots:0};
   active=state;
   try{return run();}
   finally{
    active=null;
    report=Object.freeze({events:Object.freeze(state.events.map(Object.freeze)),attempts:Object.freeze(state.attempts.map(Object.freeze)),dropped:state.dropped,skippedSnapshots:state.skippedSnapshots,distinctSnapshots:state.snapshots.size,...(state.detail?{detailByKind:Object.freeze(Object.fromEntries([...state.detail].map(([k,v])=>[k,Object.freeze(v)])))}:{})});
    state.snapshots.clear();
   }
  },
  stats(){return report;}
 });
}
// Exact raw JSON equality after successful relationship validation. Not
// canonical equivalence, immutable identity, or interchangeable proof.
// Bounded traversal and retained text; skipped snapshots do not affect validation.
function snapshotId(state,project){
 if(state.retained>=RETAIN_LIMIT){state.skippedSnapshots++;return null;}
 let size=0;
 try{
  const raw=JSON.stringify(project,function(key,value){
   // Bound actual JSON characters (including escapes), not an arbitrary
   // per-node heap estimate. One separator per visited value is conservative;
   // array indices are not serialized keys. Containers contribute delimiters.
   if(typeof value==='string'&&value.length>SNAPSHOT_LIMIT-size)throw Error('ledger snapshot cap');
   size+=1+(Array.isArray(this)?0:JSON.stringify(key).length+1);
   size+=value!==null&&typeof value==='object'?2:JSON.stringify(value).length;
   if(size>SNAPSHOT_LIMIT)throw Error('ledger snapshot cap');
   return value;
  });
  if(typeof raw!=='string'||raw.length>SNAPSHOT_LIMIT)throw Error('ledger snapshot cap');
  if(state.snapshots.has(raw))return state.snapshots.get(raw);
  if(state.retained+raw.length>RETAIN_LIMIT)throw Error('ledger retained cap');
  const id=state.snapshots.size+1;state.snapshots.set(raw,id);state.retained+=raw.length;return id;
 }catch{state.skippedSnapshots++;return null;}
}
function nwAccelerationOriginalnwLedgerMeasure(m,kind,run,project=null){
 const state=active;
 if(!state)return run();
 if(state.events.length>=EVENT_LIMIT){state.dropped++;return run();}
 const event={kind,parent:state.stack.at(-1)??null,work:0,success:false,snapshot:null};
 const index=state.events.length;state.events.push(event);state.stack.push(index);
 const before=m.snapshot().spent;
 try{const result=run();event.success=true;if(project!==null)event.snapshot=snapshotId(state,project);return result;}
 finally{event.work=m.snapshot().spent-before;state.stack.pop();}
}
// Existing strategy accounting at emission; accepted rows can later absorb
// comparison work. Do not add these overlapping rows to stage spans.
export function nwLedgerAttempt(row){
 if(active){
  if(active.attempts.length<EVENT_LIMIT)active.attempts.push({strategy:row.strategy,result:row.result,work:row.work});
  else active.dropped++;
 }
 return row;
}

// Opt-in aggregate inclusive spans. Repeated path/provider checks do not consume
// event slots; nested categories overlap and must NOT be summed together.
// No meter charges or validation authority; record refused calls in finally.
function nwAccelerationOriginalnwLedgerDetail(m,kind,run){
 const detail=active?.detail;
 if(!detail)return run();
 let entry=detail.get(kind);if(!entry){entry={calls:0,failed:0,work:0,elapsedMs:0};detail.set(kind,entry);}
 entry.calls++;const before=m.snapshot().spent,start=performance.now();let success=false;
 try{const result=run();success=true;return result;}
 finally{entry.elapsedMs+=performance.now()-start;entry.work+=m.snapshot().spent-before;if(!success)entry.failed++;}
}

export function nwLedgerMeasure(m,kind,run,...args){return accelerationClock(kind,m,()=>nwAccelerationOriginalnwLedgerMeasure(m,kind,run,...args));}

export function nwLedgerDetail(m,kind,run,...args){return accelerationClock(kind,m,()=>nwAccelerationOriginalnwLedgerDetail(m,kind,run,...args));}
