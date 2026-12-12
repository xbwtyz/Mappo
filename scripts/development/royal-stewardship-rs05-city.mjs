import {rp10Fixture,rp10Pack,RP10_SLOTS,rp10Bytes} from './royal-palette-rp10-fixture.mjs';
import {nwPaletteStateDomains,nwPaletteInstall} from '../../src/native/engine/world-palette.js';
import {nwPackCityDefaults} from '../../src/native/preview-style-exchange.js';
import {nwCreateEditorHost} from '../../src/native/engine/preview-host.js';

import {nwImagePlacement,nwImageFramePoint,nwResolveImagery,nwCreateStructureMeter} from '../../src/native/engine/world-structure.js';
import assert from 'node:assert/strict';
import {nwCreateScatterSource} from '../../src/native/preview-scatter-editor.js';

export function rs05Illustrated(){
 const {document:d,targets:t}=rp10Fixture('connected'),w=d.project.world,entities=new Map(w.entities.map(e=>[e.id,e])),roof=entities.get(t.artwork);
 d.workspace.view.camera={x:13,y:12,zoom:4};
 const p=nwImagePlacement(roof,nwCreateStructureMeter(),nwResolveImagery(roof,entities));
 const ring=r=>r.map(v=>{const a=nwImageFramePoint(p,v);return {...a,y:a.y-.05}});
 roof.payload.imagePlacement={...p,warp:{polygons:roof.geometry.polygons.map(q=>({outer:ring(q.outer),holes:q.holes.map(ring)}))}};
 d.requiredDomains.push('mappo.image-warp/1');
 const h=nwCreateEditorHost({now:()=>d.savedAt});h.open(rp10Bytes(d));
 const palette=nwPackCityDefaults(nwPaletteInstall(null,[rp10Pack()],['rs05'],d.project),'rs05',RP10_SLOTS.map(slot=>({slot,recipeKey:slot}))).state;
 palette.regions=[{regionId:t.west,bindings:[{slot:'ground.fill',libraryKey:'rs05',recipeKey:'regional-ground'}]}];
 palette.paintLayers=[{key:'lawn',name:'Lawn',operations:[{key:'fill',mode:'paint',shape:{kind:'polygon',polygons:[{outer:[{x:-120,y:-100},{x:-20,y:-100},{x:-20,y:100},{x:-120,y:100}],holes:[]}]},binding:{slot:'ground.fill',libraryKey:'rs05',recipeKey:'ground.fill'}}]}];
 palette.requiredDomains=nwPaletteStateDomains(palette.libraries,palette.paintLayers);
 h.applyPalette(h.previewPalette(JSON.stringify(palette),h.view()));
 const s=nwCreateScatterSource('grove');s.operations=[{key:'trees',mode:'paint',shape:{kind:'stroke',points:[{x:-75,y:45}],radius:32}}];
 const state={format:'mappo-scatter-state',formatVersion:1,requiredDomains:['mappo.canvas-scatter/1'],sources:[s]};
 const review=h.previewScatter({text:JSON.stringify(state),expectedRevision:h.view().revision});
 h.applyMove(review,[]);
 const out=h.save(),history=h.history(),work=h.attemptWork();
 assert.equal(w.entities.filter(e=>e.kind==='building'&&e.payload.functionalClass==='access-required').length,2048);
 assert.equal(w.entities.filter(e=>e.kind==='bridgeSpan').length,6);
 assert.equal(review.scatter.instances,26);
 h.open(out);assert.deepEqual(h.save(),out);
 console.log('Illustrated',JSON.stringify({entities:w.entities.length,relations:w.relations.length,bytes:out.length,
  records:review.scatter.jointSummary.combinedRecords,pixels:review.scatter.jointSummary.totalDecodedPixels,
  instances:review.scatter.instances,history,review:work.review.spent,apply:work.apply.spent}));
 return {bytes:Buffer.from(out),roofId:t.artwork};
}
