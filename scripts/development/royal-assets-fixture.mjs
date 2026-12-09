import {nwCreateGeometryIndexContext,nwOpenGeometryReview,nwResetGeometryIndexContext} from '../../src/native/engine/world-geometry.js';
import {nwWithResearchRelationshipGrid} from '../../src/native/engine/world-relationships.js';
import {nwDecodeNativeDocument} from '../../src/native/engine/world-archive.js';
import {nwCreateStructureMeter,nwEmptyProject} from '../../src/native/engine/world-structure.js';
export function royalAssetsFixture(){
 const project=nwEmptyProject('a'.repeat(32),'b'.repeat(32),'Royal Collection'),w=project.world;
 const source={id:'e:'+'b'.repeat(32)+':1',kind:'building',origin:'authored',geometry:{kind:'localArea',polygons:[{outer:[{x:0,y:0},{x:12,y:0},{x:12,y:12},{x:0,y:12}],holes:[[{x:3,y:3},{x:3,y:9},{x:9,y:9},{x:9,y:3}]]},{outer:[{x:16,y:0},{x:20,y:0},{x:18,y:5}],holes:[]}],transform:{x:-40,y:0,z:0,rotation:Math.PI/7}},payload:{functionalClass:'decorative',height:8,ports:[]}};
 w.entities.push(source);w.allocation.namespaces[0].highWater=1;
 return {format:'mappo-project',formatVersion:1,documentId:'d:'+'c'.repeat(32),appVersion:'0.4.0-dev',createdAt:'2026-12-08T00:00:00.000Z',savedAt:'2026-12-08T00:00:00.000Z',project};
}
// Fresh independent full admission; uses the same exact-law indexed mode as
// the retained admitted-2K witnesses, without candidate-owned proof receipts.
export function admitRoyalAssets(bytes){const m=nwCreateStructureMeter(),token=nwCreateGeometryIndexContext(),scope=nwOpenGeometryReview(m,token);try{const result=nwWithResearchRelationshipGrid(m,()=>nwDecodeNativeDocument(bytes,m));return {...result,work:{success:true,limit:6000000,...m.snapshot()}};}finally{scope.close();nwResetGeometryIndexContext(token);}}

// RFS-01: source access belongs to the fixture, never the captured template.
export async function functionalAssetsFixture(){
 const {nwCreateEditorHost}=await import('../../src/native/engine/preview-host.js');const h=nwCreateEditorHost();h.open(new TextEncoder().encode(JSON.stringify(royalAssetsFixture())));
 const accept=(q,road=false)=>{const r=road?h.previewRoad(q):h.previewLand(q);h.applyMove(r,r.effects.map(e=>e.id));};
 accept({operation:'road-draw',nodes:[{x:0,y:0},{x:180,y:0}],width:6},true);
 accept({operation:'building-create',minX:10,minY:15,maxX:22,maxY:27,height:8,frontage:'south'});
 return JSON.parse(new TextDecoder().decode(h.save()));
}

export async function entranceAssetsFixture(){
 const {nwCreateEditorHost}=await import('../../src/native/engine/preview-host.js');const h=nwCreateEditorHost();h.open(new TextEncoder().encode(JSON.stringify(royalAssetsFixture())));const r=h.previewRoad({operation:'road-draw',nodes:[{x:0,y:0},{x:240,y:0}],width:6});h.applyMove(r,r.effects.map(e=>e.id));return JSON.parse(new TextDecoder().decode(h.save()));
}

export async function frontageAssetsFixture(){
 const {nwCreateEditorHost}=await import('../../src/native/engine/preview-host.js');const h=nwCreateEditorHost();h.open(new TextEncoder().encode(JSON.stringify(await functionalAssetsFixture())));const r=h.previewLand({operation:'building-create',minX:112,minY:-34,maxX:120,maxY:-30.5,height:4});h.applyMove(r,r.effects.map(e=>e.id));return JSON.parse(new TextDecoder().decode(h.save()));
}
