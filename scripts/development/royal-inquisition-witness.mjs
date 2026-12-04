// Independent numerical oracle: no imports from production geometry or validation.
import assert from 'node:assert/strict';
const point=(p,t)=>t?{x:t.x+p.x*Math.cos(t.rotation)-p.y*Math.sin(t.rotation),y:t.y+p.x*Math.sin(t.rotation)+p.y*Math.cos(t.rotation)}:{x:p.x,y:p.y};
const near=(a,b,label)=>assert(Number.isFinite(a)&&Number.isFinite(b)&&Math.abs(a-b)<=1e-7+1e-11*Math.max(Math.abs(a),Math.abs(b)),label+': expected '+a+', got '+b);
function samePoint(expected,actual,label){near(expected.x,actual.x,label+' x');near(expected.y,actual.y,label+' y');}
function angleNear(expected,actual,label){near(0,Math.atan2(Math.sin(actual-expected),Math.cos(actual-expected)),label);}
export function expectedPoint(p,q){
 if(q.operation==='group-translate'||q.operation==='translate')return {x:p.x+q.dx,y:p.y+q.dy};
 const dx=p.x-q.pivot.x,dy=p.y-q.pivot.y;
 if(q.operation==='rotate'){const a=q.angleDegrees*Math.PI/180;return {x:q.pivot.x+dx*Math.cos(a)-dy*Math.sin(a),y:q.pivot.y+dx*Math.sin(a)+dy*Math.cos(a)};}
 if(q.operation==='scale'&&['group','resize'].includes(q.mode))return {x:q.pivot.x+dx*(q.factorX??q.factor),y:q.pivot.y+dy*(q.factorY??q.factor)};
 throw Error('Unsupported independent witness operation');
}
export function verifyRequestedGeometry(before,after,q,ids){
 assert.equal(after.world.entities.length,before.world.entities.length,'unexpected entity count');
 const selected=new Set(ids),byId=new Map(after.world.entities.map(e=>[e.id,e]));
 assert.equal(byId.size,after.world.entities.length,'duplicate entity ID');
 for(const e of before.world.entities){
  const n=byId.get(e.id);assert(n,'missing entity '+e.id);
  if(!selected.has(e.id)){assert.deepEqual(n,e,'unselected entity changed '+e.id);continue;}
  assert.equal(n.kind,e.kind);const g=e.geometry,h=n.geometry;
  assert.equal(h.kind,g.kind);
  assert(['area','localArea'].includes(g.kind),'unsupported witness geometry '+g.kind);
  const local=g.kind==='localArea';
  if(local){
   samePoint(expectedPoint(g.transform,q),h.transform,e.id+' origin');
   angleNear(g.transform.rotation+(q.operation==='rotate'?q.angleDegrees*Math.PI/180:0),h.transform.rotation,e.id+' orientation');
   assert.equal(h.transform.z,g.transform.z);
   const {ports:oldPorts,...oldPayload}=e.payload,{ports:newPorts,...newPayload}=n.payload;
   assert.deepEqual(newPayload,oldPayload);
   assert.equal(newPorts.length,oldPorts.length);
   for(let i=0;i<oldPorts.length;i++){
    const {point:oldPoint,...oldMeta}=oldPorts[i],{point:newPoint,...newMeta}=newPorts[i];
    assert.deepEqual(newMeta,oldMeta);samePoint(expectedPoint(point(oldPoint,g.transform),q),point(newPoint,h.transform),e.id+' port '+i);
   }
  }else assert.deepEqual(n.payload,e.payload);
  assert.equal(h.polygons.length,g.polygons.length);
  for(let i=0;i<g.polygons.length;i++){
   const old=g.polygons[i],next=h.polygons[i];
   assert.equal(next.holes.length,old.holes.length);
   const oldRings=[old.outer,...old.holes],newRings=[next.outer,...next.holes];
   for(let j=0;j<oldRings.length;j++){
    assert.equal(newRings[j].length,oldRings[j].length);
    for(let k=0;k<oldRings[j].length;k++)samePoint(expectedPoint(point(oldRings[j][k],local?g.transform:null),q),point(newRings[j][k],local?h.transform:null),e.id+' polygon '+i+' ring '+j+' vertex '+k);
   }
  }
 }
 assert.deepEqual(after.world.relations,before.world.relations);
 assert.deepEqual(after.world.policies,before.world.policies);
 assert.deepEqual(after.world.allocation,before.world.allocation);
}
