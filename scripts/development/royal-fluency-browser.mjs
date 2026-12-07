// Actual mounted API session: forty mixed edits followed by all retained replay.
import assert from 'node:assert/strict';
import {twoThousandOperationCases,breakthroughPublicRequest} from './royal-memory-baseline.mjs';
import {buildUnitedCityDocument} from './royal-connected-fixture.mjs';
import {createHash} from 'node:crypto';
export async function runFluencyBrowserSession(a,input,cases,publicRequest,decode){
 const stable=v=>JSON.stringify(v,(_,x)=>x&&typeof x==='object'&&!Array.isArray(x)?Object.fromEntries(Object.keys(x).sort().map(k=>[k,x[k]])):x),check=(v,s)=>{if(!v)throw Error('Fluency session: '+s);},snapshot=()=>a.world.getSnapshot().project,states=[JSON.stringify(snapshot())],rows=[],proofs=[],replays=[];
 const initialWorld=snapshot().world,buildingCount=initialWorld.entities.filter(e=>e.kind==='building').length;check(buildingCount===2048&&initialWorld.entities.length===8191&&initialWorld.relations.length===8448,'initial fixture counts');
 const initial=['group-buildings-8','rotate-parcel-15','resize-parcel','vertex-parcel','split-local','road-width','road-bend','junction-create','road-draw','land-create','move-region','move-settlement','container-create','copy-functional','direct-far'],tail=['direct-far','move-region','vertex-parcel','road-width','container-create'];
 const clock=(times,k,f)=>{const t=performance.now();try{return f();}finally{times[k]=performance.now()-t;}},refuse=(f,code,before,history)=>{let error;try{f();}catch(e){error=e;}check(error?.diagnostic?.code===code,code);check(stable(snapshot())===before&&JSON.stringify(a.edit.history())===history,'refusal atomicity');};
 for(let i=0;i<40;i++){
  const id=i<15?initial[i]:tail[(i-15)%5],spec=cases({...input,document:a.world.getSnapshot()}).find(x=>x.id===id),q=spec.request,offset=i<15?10000+i*1000:50000+i*1000;
  if(['land-create','container-create'].includes(id))Object.assign(q,{minX:offset,minY:offset,maxX:offset+10,maxY:offset+10});if(id==='junction-create')Object.assign(q,{x:offset,y:offset});if(id==='road-draw')q.nodes=[{x:offset,y:offset},{x:offset+40,y:offset}];if(i>=15){const sign=Math.floor((i-15)/5)%2?-1:1;if(id==='direct-far'){q.dx=0;q.dy=sign;}if(id==='move-region'){q.dx=sign;q.dy=0;}if(id==='vertex-parcel'){q.dx=sign*.125;q.dy=0;}if(id==='road-width')q.width+=sign<0?-.5:0;}
  const before=stable(snapshot()),history=JSON.stringify(a.edit.history()),times={},preview=()=>a.edit.preview(publicRequest(spec),spec.method==='previewVertex'?a.edit.vertexReference():undefined);
  let r=clock(times,'firstReview',preview);check(stable(snapshot())===before,'Review atomicity');a.edit.cancel(r.reviewId);refuse(()=>a.edit.apply(r.reviewId,r.effects.map(e=>e.id)),'STALE_REVIEW',before,history);r=clock(times,'repeatReview',preview);refuse(()=>a.edit.apply(r.reviewId,[]),'CONSENT_REQUIRED',before,history);r=preview();const applied=clock(times,'apply',()=>a.edit.apply(r.reviewId,r.effects.map(e=>e.id)));
  states.push(JSON.stringify(snapshot()));rows.push({step:i+1,id,status:'passed',cancel:true,consent:true,stale:true,work:applied.work,history:a.edit.history(),times});
  if(i%5===4){const raw=JSON.parse(a.world.exportArchive());raw.project=snapshot();const proof=decode(new TextEncoder().encode(JSON.stringify(raw)));check(stable(proof.project)===stable(raw.project),'independent law');proofs.push({step:i+1,status:'passed',work:proof.work});await new Promise(resolve=>setTimeout(resolve,0));}
 }
 const retained=a.edit.history().undo,allocation=snapshot().world.allocation;check(retained===32,'retained depth');
 for(const direction of ['undo','redo'])for(let i=0;i<retained;i++){
  const t=performance.now();a.edit[direction]();const index=direction==='undo'?states.length-2-i:states.length-retained+i,expected=JSON.parse(states[index]);expected.world.allocation=allocation;check(stable(snapshot())===stable(expected),'exact '+direction);replays.push({direction,step:i+1,exact:true,elapsedMs:performance.now()-t});
 }
 check(stable(snapshot().world.allocation)===stable(allocation),'allocation preservation');
 const prior=stable(snapshot()),history=JSON.stringify(a.edit.history());refuse(()=>a.world.importArchive({text:JSON.stringify({format:999}),replace:true}),'INVALID_INPUT',prior,history);
 const archive=a.world.exportArchive(),after=snapshot();a.world.importArchive({text:archive,replace:true});const sorted=p=>({...p,world:{...p.world,entities:[...p.world.entities].sort((a,b)=>a.id<b.id?-1:1),relations:[...p.world.relations].sort((a,b)=>a.id<b.id?-1:1)}});check(stable(sorted(snapshot()))===stable(sorted(after)),'save/reopen');check(a.edit.history().undo===0&&a.edit.history().redo===0,'history reset');
 return {version:1,status:'passed',buildings:buildingCount,rows,proofs,retained,replays,consumedAllocation:true,invalidImport:true,reopened:true,archiveBytes:new TextEncoder().encode(archive).length};
}
export function verifyFluencySession(r){
 assert.equal(r.version,1);assert.equal(r.status,'passed');assert.equal(r.buildings,2048);assert.equal(r.rows.length,40);assert.equal(r.retained,32);assert.equal(r.replays.length,64);assert.equal(r.proofs.length,8);for(const k of ['consumedAllocation','invalidImport','reopened'])assert.equal(r[k],true);assert(Number.isSafeInteger(r.archiveBytes)&&r.archiveBytes>0&&r.archiveBytes<=20971520);
 const first=['group-buildings-8','rotate-parcel-15','resize-parcel','vertex-parcel','split-local','road-width','road-bend','junction-create','road-draw','land-create','move-region','move-settlement','container-create','copy-functional','direct-far'],tail=['direct-far','move-region','vertex-parcel','road-width','container-create'];
 for(const [i,x]of r.rows.entries()){assert.equal(x.step,i+1);assert.equal(x.id,i<15?first[i]:tail[(i-15)%5]);assert.equal(x.status,'passed');for(const k of ['cancel','consent','stale'])assert.equal(x[k],true);for(const [k,limit]of [['review',2000000],['apply',4000000]]){assert.equal(x.work[k].limit,limit);assert.equal(x.work[k].success,true);assert(Number.isSafeInteger(x.work[k].spent)&&x.work[k].spent>=0&&x.work[k].spent<=limit);}assert.equal(x.history.limit,32);assert.equal(x.history.byteLimit,16777216);assert.equal(x.history.undo,Math.min(i+1,32));assert.equal(x.history.redo,0);assert(Number.isSafeInteger(x.history.bytes)&&x.history.bytes>=0&&x.history.bytes<=16777216);for(const k of ['firstReview','repeatReview','apply'])assert(Number.isFinite(x.times[k])&&x.times[k]>=0);}
 for(const [i,x]of r.proofs.entries()){assert.equal(x.step,(i+1)*5);assert.equal(x.status,'passed');assert.equal(x.work.limit,6000000);assert(Number.isSafeInteger(x.work.spent)&&x.work.spent>=0&&x.work.spent<=6000000);}
 for(const [i,x]of r.replays.entries()){assert.equal(x.direction,i<32?'undo':'redo');assert.equal(x.step,i%32+1);assert.equal(x.exact,true);assert(Number.isFinite(x.elapsedMs)&&x.elapsedMs>=0);}return true;
}
export async function qualifyFluencySession(page){
 const input=buildUnitedCityDocument(256,{columns:4,capacityAudit:true}),inputSha256=createHash('sha256').update(JSON.stringify(input.document)).digest('hex');await page.evaluate(text=>window.Mappo.world.importArchive({text,replace:true}),JSON.stringify(input.document));
 const r=await page.evaluate(async({input,code,cases,request})=>(0,eval)('('+code+')')(window.Mappo,input,(0,eval)('('+cases+')'),(0,eval)('('+request+')'),window.__nwInactiveFOracle),{input:{requests:input.requests,bridges:input.bridges},code:runFluencyBrowserSession.toString(),cases:twoThousandOperationCases.toString(),request:breakthroughPublicRequest.toString()});verifyFluencySession(r);return {...r,inputSha256};
}
