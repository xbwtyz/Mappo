// Run only in a disposable source copy under owner-authorized Inquisition.
import assert from 'node:assert/strict';
import {nwCreateEditorHost} from '../../src/native/preview-host.js';
import {nwCanonicalWorldBytes} from '../../src/native/world-archive.js';
import {nwValidateRelationships} from '../../src/native/world-relationships.js';
import {nwCreateStructureMeter} from '../../src/native/world-structure.js';
import {verifyRequestedGeometry} from './royal-inquisition-witness.mjs';
function run(probe){
 const h=nwCreateEditorHost();h.generate({preset:'small',seed:42,name:'Mutation witness'});
 const project=()=>h.view().document.project;
 const apply=r=>h.applyMove(r,r.effects.map(e=>e.id));
 const create=q=>{const r=h.previewLand(q);apply(r);return r.effects.find(e=>e.action==='create'&&['building','region'].includes(e.kind)).id;};
 if(probe==='station'){
  const base=project();nwValidateRelationships(base,nwCreateStructureMeter());
  // Change only the declared station along the same straight segment. The
  // actual corridor, entrance, approach direction and road remain unchanged.
  // Independently locate a station with enough margin for a 0.5 m offset.
  const bad=structuredClone(base),byId=new Map(bad.world.entities.map(e=>[e.id,e]));
  let witness=null;
  for(const connection of bad.world.relations){
   if(connection.kind!=='connection')continue;
   const road=byId.get(connection.targetId),path=byId.get(connection.sourceId),loc=connection.payload.targetPort;
   if(road?.kind!=='road'||path?.kind!=='accessPath'||loc.kind!=='roadStation')continue;
   const points=[byId.get(road.payload.startId).geometry.position,...road.geometry.interior,byId.get(road.payload.endId).geometry.position];
   let left=loc.distance;
   for(let i=1;i<points.length;i++){
    const a=points[i-1],b=points[i],len=Math.hypot(b.x-a.x,b.y-a.y);
    if(left>0&&left<len){
     const shift=left+.5<len-.01?.5:left-.5>.01?-.5:0;
     if(shift){
      const ux=(b.x-a.x)/len,uy=(b.y-a.y)/len,radius=road.payload.width/2,side=loc.side==='left'?1:-1;
      const at=d=>({x:a.x+ux*d-uy*radius*side,y:a.y+uy*d+ux*radius*side});
      const endpoint=connection.payload.sourcePort.end==='end'?path.geometry.points.at(-1):path.geometry.points[0];
      assert(Math.hypot(endpoint.x-at(left).x,endpoint.y-at(left).y)<=.001001,'Control station must coincide');
      assert(Math.hypot(endpoint.x-at(left+shift).x,endpoint.y-at(left+shift).y)>.49,'Corrupted station must independently disagree');
      witness={loc,shift};break;
     }
    }
    left-=len;
   }
   if(witness)break;
  }
  assert(witness,'No interior station available for controlled locator corruption');
  witness.loc.distance+=witness.shift;
  assert.throws(()=>nwValidateRelationships(bad,nwCreateStructureMeter()),e=>e?.diagnostic?.code==='RELATIONSHIP_CONFLICT');
  return;
 }
 const build={operation:'building-create',minX:1000,minY:1000,maxX:1010,maxY:1010,height:3};
 const building=create(build),region=create({operation:'container-create',containerKind:'region',minX:990,minY:990,maxX:1050,maxY:1050});
 const ids=[building,region],pivot={x:1020,y:1020},move={operation:'group-translate',targetIds:ids,dx:8,dy:6};
 const before=h.view(),history=h.history();
 const reject=(fn,code)=>{assert.throws(fn,e=>e?.diagnostic?.code===code);assert.equal(h.view(),before);assert.deepEqual(h.history(),history);};
 if(probe==='collision'){
  assert.throws(()=>h.previewLand(build),e=>['GEOMETRIC_CONFLICT','RELATIONSHIP_CONFLICT','CANDIDATE_UNAVAILABLE','NO_VERIFIED_CANDIDATE'].includes(e?.diagnostic?.code));
  assert.equal(h.view(),before);assert.deepEqual(h.history(),history);return;
 }
 if(probe==='lock'){
  apply(h.previewPolicy({operation:'policy',kind:'lock',targetId:region,aspect:'pose',enabled:true}));
  const locked=h.view();assert.throws(()=>h.previewGroup(move,false,true),e=>e?.diagnostic?.code==='AUTHORITY_RESTRICTION');assert.equal(h.view(),locked);return;
 }
 if(probe==='consent'){const r=h.previewGroup(move,false,true);reject(()=>h.applyMove(r,[]),'CONSENT_REQUIRED');return;}
 if(probe==='stale'){const r=h.previewGroup(move,false,true);h.cancelMove();reject(()=>apply(r),'STALE_REVIEW');return;}
 const q=probe==='rotate'?{operation:'rotate',targetIds:ids,angleDegrees:37,pivot}:probe==='scale'?{operation:'scale',mode:'group',targetIds:ids,factorX:1.25,factorY:.75,pivot}:move;
 const r=probe==='rotate'?h.previewRotation(q,false):probe==='scale'?h.previewScale(q):h.previewGroup(q,false,true);
 assert.equal(h.view(),before);const after=apply(r).document.project;
 verifyRequestedGeometry(before.document.project,after,q,ids);
 if(probe==='undo'){h.undo();assert.deepEqual(nwCanonicalWorldBytes(project()),nwCanonicalWorldBytes(before.document.project));h.redo();assert.deepEqual(nwCanonicalWorldBytes(project()),nwCanonicalWorldBytes(after));}
}
try{run(process.argv[2]);console.log('MUTANT_PROBE_PASSED');}
catch(e){
 console.log('MUTANT_PROBE_REJECTED '+JSON.stringify({name:e.name,code:e.diagnostic?.code??null,message:String(e.message).slice(0,2000)}));
 process.exitCode=e.code==='ERR_ASSERTION'?20:e.diagnostic?.code?21:22;
}
