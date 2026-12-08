import test from 'node:test';
import assert from 'node:assert/strict';
import {BRIDGE_MATRIX_SPECS,BRIDGE_MATRIX_FAMILIES,BRIDGE_MATRIX_CASES,runBridgeMatrixCase} from '../scripts/development/royal-bridge-lifecycle-matrix.mjs';
async function checkFamily(family){
 const cases=BRIDGE_MATRIX_CASES.filter(c=>c.family===family),failures=[];let actions=0,refusals=0;
 for(const c of cases)try{const row=await runBridgeMatrixCase(c.spec,c.family);actions+=row.actions.length;refusals+=row.refusals;}catch(e){failures.push({id:c.spec.id,message:e.message,diagnostic:e.diagnostic??null,context:e.matrix??null});}
 assert(cases.length);assert.deepEqual(failures,[]);assert(actions+refusals>0);
}
test('Bridge lifecycle matrix: carrier-cycle',()=>checkFamily('carrier-cycle'));
test('Bridge lifecycle matrix: water-cycle',()=>checkFamily('water-cycle'));
test('Bridge lifecycle matrix: length-cycle',()=>checkFamily('length-cycle'));
test('Bridge lifecycle matrix: junction-cycle',()=>checkFamily('junction-cycle'));
test('Bridge lifecycle matrix: topology-cycle',()=>checkFamily('topology-cycle'));
test('Bridge lifecycle matrix: overlap-cycle',()=>checkFamily('overlap-cycle'));
test('Bridge lifecycle matrix: protected-carrier',()=>checkFamily('protected-carrier'));
test('Bridge lifecycle matrix: protected-water',()=>checkFamily('protected-water'));
test('Bridge lifecycle matrix: narrow-deck',()=>checkFamily('narrow-deck'));
test('Bridge lifecycle matrix: path-bend-cycle',()=>checkFamily('path-bend-cycle'));
test('Bridge lifecycle matrix: path-protection',()=>checkFamily('path-protection'));

test('Bridge lifecycle matrix inventory covers every explicit fixture family pair exactly once',()=>{
 assert.equal(BRIDGE_MATRIX_SPECS.length,24);assert.equal(BRIDGE_MATRIX_FAMILIES.length,11);assert.equal(BRIDGE_MATRIX_CASES.length,224);const keys=BRIDGE_MATRIX_CASES.map(c=>c.spec.id+'/'+c.family);assert.equal(new Set(keys).size,keys.length);for(const spec of BRIDGE_MATRIX_SPECS){const families=BRIDGE_MATRIX_CASES.filter(c=>c.spec.id===spec.id).map(c=>c.family);for(const name of BRIDGE_MATRIX_FAMILIES)assert.equal(families.includes(name),name==='junction-cycle'?spec.legs>1:name.startsWith('path-')?spec.legs===1:true);}
});
test('Bridge matrix browser evidence rejects missing scenarios false recovery exhausted work and foreign identities',async()=>{
 const {bridgeMatrixBrowserIdentity,verifyBridgeMatrixBrowserReceipt}=await import('../scripts/development/royal-bridge-matrix-browser.mjs'),identity=bridgeMatrixBrowserIdentity(),m={...identity,source:'a'.repeat(40),sha256:'b'.repeat(64),engine:'firefox',runId:'1',attempt:'1'},r={...m,version:1,kind:'royal-bridge-lifecycle-browser',offline:true,errors:[],network:[],elapsedMs:1,rows:identity.cases.map(c=>({id:c.id,inputSha256:c.inputSha256,proofs:Array.from({length:c.actions},(_,step)=>({step,review:{success:true,limit:2000000,spent:1},apply:{success:true,limit:4000000,spent:1},independent:{success:true,limit:6000000,spent:1}})),refusals:Array.from({length:c.refusals},()=>({success:false,limit:2000000,spent:1})),preservation:true,cancel:true,history:true,saveOpen:true}))};assert(verifyBridgeMatrixBrowserReceipt(r,m));for(const change of [r=>r.rows.pop(),r=>r.rows.reverse(),r=>r.rows[0].proofs.pop(),r=>r.rows[0].proofs[0].step=9,r=>r.rows[0].history=false,r=>r.rows[0].saveOpen=false,r=>r.rows[0].proofs[0].apply.spent=4000001,r=>r.rows.find(x=>x.refusals.length).refusals[0].success=true,r=>r.source='c'.repeat(40),r=>r.inputSha256='c'.repeat(64),r=>r.network.push('https://invalid.test')]){const bad=structuredClone(r);change(bad);assert.throws(()=>verifyBridgeMatrixBrowserReceipt(bad,m));}
});
test('Wet path terminal admission accepts the canonical sum but rejects a station beyond every exact norm witness',async()=>{
 const {bridgePathMatrixFixture}=await import('../scripts/development/royal-bridge-lifecycle-matrix.mjs'),{nwDecodeNativeDocument}=await import('../src/native/engine/world-archive.js'),{nwRoadSegmentLength}=await import('../src/native/engine/world-geometry.js');const f=bridgePathMatrixFixture(BRIDGE_MATRIX_SPECS.find(s=>s.legs===1&&s.angle===37&&!s.reverse&&s.width===4)),es=f.document.project.world.entities,path=es.find(e=>e.id===f.ids.roads[0]),bridge=es.find(e=>e.id===f.ids.bridge),o=path.geometry.points[0],corner=(x,y)=>{const v=f.vector(x,y);return{x:o.x+v.dx,y:o.y+v.dy};};es.find(e=>e.id===f.ids.water).geometry.polygons=[{outer:[corner(-10,-12),corner(130,-12),corner(130,12),corner(-10,12)],holes:[]}];let canonical=0,direct=0,scaled=0;for(let k=1;k<path.geometry.points.length;k++){const a=path.geometry.points[k-1],b=path.geometry.points[k],x=b.x-a.x,y=b.y-a.y,h=Math.max(Math.abs(x),Math.abs(y));canonical+=nwRoadSegmentLength(a,b);direct+=Math.sqrt(x*x+y*y);scaled+=h*Math.sqrt((x/h)**2+(y/h)**2);}bridge.geometry.intervals=[{carrierId:path.id,fromDistance:0,toDistance:canonical}];nwDecodeNativeDocument(new TextEncoder().encode(JSON.stringify(f.document)));const bits=new DataView(new ArrayBuffer(8));bits.setFloat64(0,Math.max(canonical,direct,scaled));bits.setBigUint64(0,bits.getBigUint64(0)+1n);bridge.geometry.intervals[0].toDistance=bits.getFloat64(0);assert.throws(()=>nwDecodeNativeDocument(new TextEncoder().encode(JSON.stringify(f.document))));
});
