// Build input JSON directly. Passing B through the encoder would hide the original omission.
import {rcv01Fixture} from './royal-canvas-rcv01.mjs';
import {rcv08bInputs} from './royal-canvas-rcv08b.mjs';
import {rcv09c3aFixture} from './royal-canvas-rcv09c3a.mjs';
import {nwEmptyMatching} from '../../src/native/engine/world-matching.js';
import {nwCreateEditorHost} from '../../src/native/engine/preview-host.js';

export function lakeVariants(){
 const B=rcv01Fixture(100,true).document;
 const w=B.project.world,a=w.allocation.namespaces[0],id='e:'+a.namespace+':'+(++a.highWater);
 const outer=[[90000,90000],[90010,90000],[90010,90010],[90000,90010]].map(([x,y])=>({x,y}));
 w.entities.push({id,kind:'waterBody',origin:'authored',geometry:{kind:'area',z:0,polygons:[{outer,holes:[]}]},
  payload:{waterKind:'lake',name:'Witness'}});
 const A=structuredClone(B),C=structuredClone(B);
 A.requiredDomains.unshift('mappo.waters/1');
 C.requiredDomains.unshift('mappo.unknown/1');
 return {A,B,C};
}

// Independent lists in wire order. Never infer expectations from the export under test.
export function envelopeCases(){
 const first=nwCreateEditorHost().generate({preset:'small',seed:42,name:'Portable'}).document;
 const {plain,vegetated}=rcv08bInputs().documents;
 const normal=rcv09c3aFixture(plain).document;
 const base=['mappo.waters/1','mappo.bridges/1','mappo.bridge-appearance/1','mappo.assets/1',
  'mappo.imagery/1','mappo.image-placement/1','mappo.shared-imagery/1'];
 const canvas='mappo.canvas-appearance/1',art='mappo.canvas-artwork/1',preset='mappo.canvas-preset-updates/1';
 const appearance={...plain,formatVersion:4,canvas:normal.canvas,requiredDomains:[...base,canvas]};
 const catalogue={...appearance,formatVersion:5,artwork:normal.artwork,requiredDomains:[...base,canvas,art]};
 const rule={key:'disabled',name:'Disabled',enabled:false,priority:1,seed:1,
  criteria:{shape:'rectangle',minWidthMetres:1,maxWidthMetres:1000,minDepthMetres:1,maxDepthMetres:1000,functionalClass:'any'},
  sizeTolerance:0,variants:[{entryKey:normal.artwork.entries[0].key,weight:1}]};
 return [first,{...plain,requiredDomains:base},{...vegetated,requiredDomains:[...base,'mappo.canvas-scatter/1']},
  appearance,catalogue,{...catalogue,formatVersion:6,matching:{...nwEmptyMatching(),rules:[rule]},
   requiredDomains:[...base,canvas,art,'mappo.canvas-matching/1']},
  {...appearance,formatVersion:7,presetUpdates:normal.presetUpdates,requiredDomains:[...base,canvas,preset]},
  {...normal,requiredDomains:[...base,'mappo.palette-city/1','mappo.palette-updates/1',canvas,art,preset,'mappo.canvas-artwork-updates/1']}];
}
