// RC-5A: opt-in synchronous research observation only. No validation receipts,
// meter charges, world mutation, persistence or public API. Never enables optimization.
let active=null;
const EVENT_LIMIT=512,SNAPSHOT_LIMIT=262144,RETAIN_LIMIT=4194304;
export function nwCreateRoyalLedger(){
 let report=null;
 return Object.freeze({
  observe(run){
   if(active)throw Error('Nested Royal Ledger observation');
   const state={events:[],attempts:[],stack:[],snapshots:new Map(),retained:0,dropped:0,skippedSnapshots:0};
   active=state;
   try{return run();}
   finally{
    active=null;
    report=Object.freeze({events:Object.freeze(state.events.map(Object.freeze)),attempts:Object.freeze(state.attempts.map(Object.freeze)),dropped:state.dropped,skippedSnapshots:state.skippedSnapshots,distinctSnapshots:state.snapshots.size});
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
  const raw=JSON.stringify(project,(key,value)=>{
   size+=key.length+32+(typeof value==='string'?value.length:0);
   if(size>SNAPSHOT_LIMIT)throw Error('ledger snapshot cap');
   return value;
  });
  if(typeof raw!=='string'||raw.length>SNAPSHOT_LIMIT)throw Error('ledger snapshot cap');
  if(state.snapshots.has(raw))return state.snapshots.get(raw);
  if(state.retained+raw.length>RETAIN_LIMIT)throw Error('ledger retained cap');
  const id=state.snapshots.size+1;state.snapshots.set(raw,id);state.retained+=raw.length;return id;
 }catch{state.skippedSnapshots++;return null;}
}
export function nwLedgerMeasure(m,kind,run,project=null){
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
