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
  const bad=structuredClone(base),connection=bad.world.relations.find(r=>r.kind==='connection'),path=bad.world.entities.find(e=>e.id===connection.sourceId);
  const point=connection.payload.sourcePort.end==='end'?path.geometry.points.at(-1):path.geometry.points[0];point.x+=.5;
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
