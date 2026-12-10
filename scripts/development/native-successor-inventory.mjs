// HK-04C1: no-deletion successor inventory, not an execution or retirement gate.
import {execFileSync} from 'node:child_process';
import {pathToFileURL} from 'node:url';
import {resolve} from 'node:path';
import {trackedNodeInventory} from '../ci-node-timing.mjs';

export const LEGACY_ANCHOR='66fbd5bf43e93c5724e9fe5e3dc7a1a8b41fa8f9';
export const LEGACY_TREE='15fe5eded449e8c59d25cdd9b3abfec64c856609';
export const SUCCESSOR_NATIVE=Object.freeze([
  'tests/native-assets.test.js',
  'tests/native-bridge-lifecycle-matrix.test.js',
  'tests/native-browser-tiers.test.js',
  'tests/native-current-engine.test.js',
  'tests/native-current-laws.test.js',
  'tests/native-editor-commands.test.js',
  'tests/native-fireproof.test.js',
  'tests/native-fluency-layouts.test.js',
  'tests/native-fluency-matrix.test.js',
  'tests/native-fluency-session.test.js',
  'tests/native-fluency.test.js',
  'tests/native-functional-assets-2k.test.js',
  'tests/native-hands-on.test.js',
  'tests/native-imagery.test.js',
  'tests/native-law-ii.test.js',
  'tests/native-palette-rp10.test.js',
  'tests/native-palette.test.js',
  'tests/native-preview-diagnostics.test.js',
  'tests/native-preview-handles.test.js',
  'tests/native-preview.test.js',
  'tests/native-public-api-apply.test.js',
  'tests/native-public-api-copy.test.js',
  'tests/native-public-api-discovery.test.js',
  'tests/native-public-api-editor-profile.test.js',
  'tests/native-public-api-history-capacity.test.js',
  'tests/native-public-api-history.test.js',
  'tests/native-public-api-integration.test.js',
  'tests/native-public-api-locality.test.js',
  'tests/native-public-api-memory.test.js',
  'tests/native-public-api-native-two-k.test.js',
  'tests/native-public-api-performance-01.test.js',
  'tests/native-public-api-performance-02.test.js',
  'tests/native-public-api-performance-03.test.js',
  'tests/native-public-api-performance-04.test.js',
  'tests/native-public-api-performance-05.test.js',
  'tests/native-public-api-performance-06.test.js',
  'tests/native-public-api-performance-07.test.js',
  'tests/native-public-api-performance-08.test.js',
  'tests/native-public-api-performance-09.test.js',
  'tests/native-public-api-performance.test.js',
  'tests/native-public-api-roads.test.js',
  'tests/native-public-api-territory.test.js',
  'tests/native-public-api.test.js',
  'tests/native-reality-check.test.js',
  'tests/native-responsiveness.test.js',
  'tests/native-security.test.js',
  'tests/native-successor-inventory.test.js',
  'tests/native-successor-regression.test.js',
  'tests/native-town-generator.test.js',
  'tests/native-useful-diagnostics.test.js',
  'tests/native-waters.test.js',
  'tests/native-workbench.test.js',
  'tests/native-world-access-policy.test.js',
  'tests/native-world-access-recovery-collection.test.js',
  'tests/native-world-access-route-simplicity.test.js',
  'tests/native-world-access-service.test.js',
  'tests/native-world-access-treasury.test.js',
  'tests/native-world-access.test.js',
  'tests/native-world-archive.test.js',
  'tests/native-world-authority.test.js',
  'tests/native-world-cartography.test.js',
  'tests/native-world-clearance.test.js',
  'tests/native-world-connectivity-policy.test.js',
  'tests/native-world-coordinator.test.js',
  'tests/native-world-crossroads.test.js',
  'tests/native-world-diagnostic.test.js',
  'tests/native-world-displacement-large-2026.test.js',
  'tests/native-world-displacement-large-42.test.js',
  'tests/native-world-displacement-medium-2026.test.js',
  'tests/native-world-displacement-medium-42.test.js',
  'tests/native-world-displacement-small-2026.test.js',
  'tests/native-world-displacement-support.test.js',
  'tests/native-world-facts.test.js',
  'tests/native-world-frontage-lifecycle.test.js',
  'tests/native-world-frontage.test.js',
  'tests/native-world-geometry.test.js',
  'tests/native-world-grand-qualification.test.js',
  'tests/native-world-group-clearance.test.js',
  'tests/native-world-group-delta.test.js',
  'tests/native-world-group-host.test.js',
  'tests/native-world-group-intent.test.js',
  'tests/native-world-group-recovery.test.js',
  'tests/native-world-group-rotation.test.js',
  'tests/native-world-group-translation.test.js',
  'tests/native-world-land.test.js',
  'tests/native-world-network-lifecycle.test.js',
  'tests/native-world-qualification-tiers.test.js',
  'tests/native-world-relationships.test.js',
  'tests/native-world-road-edit.test.js',
  'tests/native-world-road-rotation.test.js',
  'tests/native-world-rotated-entrance.test.js',
  'tests/native-world-rotation-alternate.test.js',
  'tests/native-world-rotation-clearance.test.js',
  'tests/native-world-rotation-edit.test.js',
  'tests/native-world-rotation-full-circle.test.js',
  'tests/native-world-rotation-movement.test.js',
  'tests/native-world-rotation-recovery.test.js',
  'tests/native-world-rotation.test.js',
  'tests/native-world-scale-recovery.test.js',
  'tests/native-world-scale.test.js',
  'tests/native-world-structure.test.js',
  'tests/native-world-transform-lifecycle.test.js',
  'tests/native-world-transformation.test.js',
  'tests/native-world-vertices.test.js'
]);
export const SUCCESSOR_SHARED=Object.freeze(['tests/ci-node-timing.test.js']);
const isPath=p=>typeof p==='string'&&/^tests\/[^/]+\.test\.js$/.test(p);
const isSha=s=>typeof s==='string'&&/^[a-f0-9]{40}$/.test(s)&&!/^0+$/.test(s);
function indexRows(rows){
 if(!Array.isArray(rows)||!rows.length)throw Error('Invalid successor inventory');
 const map=new Map();
 for(const row of rows){
  if(!row||!isPath(row.path)||!isSha(row.sha)||row.mode!=='100644'||map.has(row.path))
   throw Error('Invalid or duplicate successor inventory row');
  map.set(row.path,row.sha);
 }
 return map;
}
// Every retained test executes. Legacy tests exist only in the pinned archive.
export function classifySuccessorInventory(current,archive){
 const now=indexRows(current),old=indexRows(archive);
 const native=new Set(SUCCESSOR_NATIVE),shared=new Set(SUCCESSOR_SHARED);
 if([...native].some(p=>shared.has(p)))throw Error('Overlapping successor categories');
 for(const path of [...native,...shared])if(!now.has(path))throw Error('Missing active successor test: '+path);
 for(const path of now.keys())if(!native.has(path)&&!shared.has(path))throw Error('Unclassified active test: '+path);
 return {native:[...native].sort(),shared:[...shared].sort(),historical:[...old.keys()].filter(p=>!now.has(p)).sort()};
}
function git(root,args){
 return execFileSync('git',args,{cwd:root,encoding:'utf8',maxBuffer:16*1024*1024});
}
function readTree(root,ref){
 return git(root,['ls-tree','-r','-z',ref,'--','tests/']).split('\0').filter(Boolean).map(row=>{
  const i=row.indexOf('\t'),path=row.slice(i+1);
  if(!isPath(path))return null;
  const [mode,type,sha]=row.slice(0,i).split(' ');
  if(type!=='blob')throw Error('Non-blob Node test: '+path);
  return {mode,sha,path};
 }).filter(Boolean);
}
export function inspectSuccessorInventory(root=process.cwd(),expectedHead=process.env.GITHUB_SHA){
 const head=git(root,['rev-parse','HEAD']).trim();
 if(!isSha(head)||(expectedHead!==undefined&&head!==expectedHead))throw Error('Successor checkout differs from expected head');
 if(git(root,['rev-parse',LEGACY_ANCHOR+'^{tree}']).trim()!==LEGACY_TREE)throw Error('Legacy archive tree differs');
 if(git(root,['status','--porcelain','--untracked-files=no','--','tests/']).trim())throw Error('Dirty tracked test inventory');
 const current=readTree(root,head),archive=readTree(root,LEGACY_ANCHOR);
 const tracked=trackedNodeInventory(root);
 if(JSON.stringify(current.map(r=>r.path).sort())!==JSON.stringify(tracked))throw Error('Tracked and exact tree inventories differ');
 const inventory=classifySuccessorInventory(current,archive);
 return {version:1,head,legacyAnchor:LEGACY_ANCHOR,legacyTree:LEGACY_TREE,...inventory};
}
if(process.argv[1]&&import.meta.url===pathToFileURL(resolve(process.argv[1])).href){
 if(process.argv.length!==2)throw Error('Unsupported successor inventory arguments');
 console.log('NATIVE_SUCCESSOR_INVENTORY '+JSON.stringify(inspectSuccessorInventory()));
}
