// Derive each expected Palette from the prior accepted state and delivered input.
// This complements archive admission; replaying an observed result alone is not intent proof.
import assert from 'node:assert/strict';
import {rp10Pack,RP10_SLOTS} from './royal-palette-rp10-fixture.mjs';
import {nwPaletteInstall,nwPaletteUpdate,nwPaletteStateDomains,nwPaletteLibraryRecipes,nwPaletteResource} from '../../src/native/engine/world-palette.js';
import {nwPackCityDefaults} from '../../src/native/preview-style-exchange.js';
import {nwTranslatePaintPolygons} from '../../src/native/preview-ground-paint.js';
const copy=x=>JSON.parse(JSON.stringify(x));
export function rp10EquivalentRing(actual,expected){assert.equal(actual.length,expected.length);const equal=(a,b)=>a.x===b.x&&a.y===b.y;assert(actual.some((_,start)=>[1,-1].some(direction=>expected.every((p,i)=>equal(p,actual[(start+direction*i+actual.length)%actual.length])))),'Delivered polygon ring differs');}
export function verifyRp10Intent(id,before,after,c){
 const ref=(libraryKey,recipeKey,slot='ground.fill')=>({slot,libraryKey,recipeKey}),recipe=(library,key)=>nwPaletteLibraryRecipes(library).find(r=>r.key===key);
 if(id==='A01'||id==='A02'){const key=id==='A01'?c.keys.A:c.keys.B,expected=nwPaletteInstall(before??null,[rp10Pack(id==='A01'?'A':'B')],[key],c.project);assert.deepEqual(after,copy(expected));return;}
 let expected=copy(before);const library=key=>expected.libraries.find(l=>l.key===key),layer=key=>expected.paintLayers.find(l=>l.key===key),operation=()=>layer(c.polygonLayer).operations.find(o=>o.key===c.polygonKey);
 const scoped=(rows,key,target,binding)=>{let row=rows.find(r=>r[key]===target);if(!row){row={[key]:target,bindings:[]};rows.push(row);}row.bindings=[...row.bindings.filter(b=>b.slot!==binding.slot),binding].sort((a,b)=>RP10_SLOTS.indexOf(a.slot)-RP10_SLOTS.indexOf(b.slot));};
 const local=(key,recipeKey,change)=>{const l=library(key),r=copy(recipe(l,recipeKey));change(r);l.overrides=[...(l.overrides??[]).filter(row=>row.key!==recipeKey),r];};
 const addStroke=(newLayer=false)=>{const actual=after.paintLayers.find(l=>l.key===c.brushLayer),last=actual.operations.at(-1),oldKeys=new Set(before.paintLayers.flatMap(l=>l.operations.map(o=>o.key)));assert(!oldKeys.has(last.key));const binding=id==='A20'?null:id==='A21'?ref(c.keys.B,'ground.fill'):ref(c.keys.A,'regional-ground'),op={key:last.key,mode:id==='A20'?'erase':'paint',shape:{kind:'stroke',points:c.lastBrush.points,radius:c.lastBrush.radius},binding};if(newLayer){assert(!before.paintLayers.some(l=>l.key===actual.key));expected.paintLayers.push({key:actual.key,name:'RP10 brush',operations:[op]});}else layer(c.brushLayer).operations.push(op);};
 switch(id){
 case 'A03':expected=nwPackCityDefaults(expected,c.keys.A,RP10_SLOTS.map(slot=>({slot,recipeKey:slot}))).state;break;
 case 'A04':local(c.keys.A,'ground.fill',r=>r.opacity=.65);break;
 case 'A05':scoped(expected.regions,'regionId',c.targets.west,ref(c.keys.A,'regional-ground'));break;
 case 'A06':scoped(expected.regions,'regionId',c.targets.east,ref(c.keys.B,'ground.fill'));break;
 case 'A07':expected.regions.reverse();break;
 case 'A08':scoped(expected.regions,'regionId',c.targets.west,ref(c.keys.A,'alternate-road','road.surface'));break;
 case 'A09':scoped(expected.regions,'regionId',c.targets.east,ref(c.keys.B,'water.lake.fill','water.lake.fill'));break;
 case 'A10':case 'A12':scoped(expected.objects,'targetId',c.targets.road,ref(c.keys.B,'road.surface','road.surface'));break;
 case 'A11':expected.objects=expected.objects.filter(r=>r.targetId!==c.targets.road);break;
 case 'A13':{const l=after.paintLayers.find(l=>l.key===c.polygonLayer),o=l.operations[0];assert(!before.paintLayers.some(r=>r.key===l.key));rp10EquivalentRing(o.shape.polygons[0].outer,c.lastTrace);expected.paintLayers.push({key:l.key,name:'Ground paint',operations:[{key:o.key,mode:'paint',shape:{kind:'polygon',polygons:[{outer:o.shape.polygons[0].outer,holes:[]}]},binding:ref(c.keys.A,'ground.fill')}]});break;}
 case 'A14':{const ring=after.paintLayers.find(l=>l.key===c.polygonLayer).operations.find(o=>o.key===c.polygonKey).shape.polygons[0].holes.at(-1);rp10EquivalentRing(ring,c.lastTrace);operation().shape.polygons[0].holes.push(ring);break;}
 case 'A15':{const polygon=after.paintLayers.find(l=>l.key===c.polygonLayer).operations.find(o=>o.key===c.polygonKey).shape.polygons.at(-1);rp10EquivalentRing(polygon.outer,c.lastTrace);assert.deepEqual(polygon.holes,[]);operation().shape.polygons.push(polygon);break;}
 case 'A16':operation().shape.polygons=nwTranslatePaintPolygons(operation().shape.polygons,2,0);break;
 case 'A17':operation().binding=ref(c.keys.B,'ground.fill');break;
 case 'A18':addStroke(true);break;
 case 'A19':case 'A20':case 'A21':addStroke();break;
 case 'A22':expected.paintLayers.reverse();break;
 case 'A23':local(c.keys.B,'road.surface',r=>{r.opacity=.7;r.material.size.x=5;});break;
 case 'A24':expected=nwPaletteUpdate(before,c.keys.A,rp10Pack('A',2),[{key:'ground.fill',decision:'keep'}],c.project).state;break;
 case 'A25':expected=nwPaletteUpdate(before,c.keys.A,rp10Pack('A',3),[{key:'ground.fill',decision:'incoming'}],c.project).state;break;
 case 'A26':expected=nwPaletteUpdate(before,c.keys.A,rp10Pack('A',4),[{key:'ground.fill',decision:'keep'}],c.project).state;break;
 case 'A27':scoped(expected.objects,'targetId',c.targets.stone,ref(c.keys.B,'bridge.stone.deck','bridge.stone.deck'));break;
 case 'A28':{const l=after.libraries.find(l=>!before.libraries.some(p=>p.key===l.key));assert(l,'New independent lake style is required');const r=copy(recipe(library(c.keys.A),'water.lake.fill'));r.opacity=.4;assert.match(l.key,/^style-[a-f0-9]{32}$/);assert.equal(l.key,'style-'+l.pack.lineage);expected.libraries.push({key:l.key,pack:{format:'mappo-style-pack',formatVersion:1,requiredDomains:['mappo.palette/1','mappo.imagery/1','mappo.shared-imagery/1'],lineage:l.pack.lineage,revision:1,name:r.name,metadata:{author:'',description:'',license:''},recipes:[r],resources:[{key:r.material.resourceKey,imagery:nwPaletteResource(library(c.keys.A),r.material.resourceKey).imagery}]}});scoped(expected.objects,'targetId',c.targets.lake,ref(l.key,r.key,'water.lake.fill'));break;}
 case 'A29':{const ring=after.paintLayers.find(l=>l.key===c.polygonLayer).operations.find(o=>o.key===c.polygonKey).shape.polygons[0].outer;rp10EquivalentRing(ring,c.lastTrace);operation().shape={kind:'polygon',polygons:[{outer:ring,holes:[]}]};break;}
 case 'A30':expected.paintLayers=expected.paintLayers.filter(l=>l.key!==c.polygonLayer);break;
 default:throw Error('Unknown RP-10 intent '+id);
 }
 expected={...expected,requiredDomains:nwPaletteStateDomains(expected.libraries,expected.paintLayers)};assert.deepEqual(after,copy(expected),id+' differs from independently derived intent');
}
