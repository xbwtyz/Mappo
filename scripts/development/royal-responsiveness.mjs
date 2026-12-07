import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {writeFile,mkdir,readFile} from 'node:fs/promises';
import {resolve,dirname,basename} from 'node:path';
import {fileURLToPath,pathToFileURL} from 'node:url';
import {frozenPresentationSource,frozenFluencySource,frozenFluencyInventory,loadFrozenFluency,RESPONSIVENESS_BASELINE} from './native-history-reference.mjs';
import {buildNativePreviewGraph} from './native-standalone.mjs';
import {buildPlayable} from './native-playable.mjs';
import {nwCreateEditorHost} from '../../src/native/engine/preview-host.js';
import {observeAcceleration} from '../../src/native/engine/acceleration-clock.js';
import {coronationFixture} from './native-current-fixtures.mjs';
import {twoThousandOperationCases} from './royal-memory-baseline.mjs';
const hash=x=>createHash('sha256').update(x).digest('hex'),root=resolve(fileURLToPath(new URL('../../src/native/',import.meta.url))),overlay=resolve(root,'engine');
export async function buildFrozenFluency(){const names=new Set(frozenFluencyInventory().modules.map(r=>r.name));const html=await buildNativePreviewGraph(file=>dirname(file)===root&&names.has(basename(file))?resolve(overlay,basename(file)):file,file=>dirname(file)===overlay?frozenFluencySource(basename(file)):dirname(file)===root?frozenPresentationSource(RESPONSIVENESS_BASELINE,basename(file)):readFile(file,'utf8'));assert.equal(hash(html),'b8845eae9fc04ec467f633671d46529b9e2362c94bfc3fc066657b540a3be9d4');return html;}
export async function responsivenessPair({buildings=32,repeats=1,layout='compact'}={}){
 const baseline=await loadFrozenFluency(),input=await coronationFixture(layout,{buildings}),rows=[];
 for(let sample=0;sample<repeats;sample++)for(const id of ['direct-far','copy-functional','road-width'])for(const [engine,create]of (sample%2?[['responsive-F',nwCreateEditorHost],['fluency-F',baseline.nwCreateEditorHost]]:[['fluency-F',baseline.nwCreateEditorHost],['responsive-F',nwCreateEditorHost]])){
  let n=2200000;const h=create({entropy:()=>String(++n).padStart(32,'0'),now:()=> '2026-12-07T00:00:00.000Z'});h.open(new TextEncoder().encode(JSON.stringify(input.document)));const before=h.view(),history=h.history(),spec=twoThousandOperationCases(input).find(x=>x.id===id),times={},phases=[];let preparation=null;const clock=(k,f)=>{const t=performance.now();try{const observation=observeAcceleration(f);phases.push(...observation.rows.map(row=>({phase:k,...row})));return observation.value;}finally{times[k]=performance.now()-t;}},o=(()=>{let r=clock('firstReview',()=>h[spec.method](spec.request,...spec.args));preparation=h.preparationWork();h.cancelMove();assert.equal(h.view(),before);assert.deepEqual(h.history(),history);r=clock('repeatReview',()=>h[spec.method](spec.request,...spec.args));const next=clock('apply',()=>h.applyMove(r,r.effects.map(e=>e.id)));clock('undo',()=>h.undo());clock('redo',()=>h.redo());assert.deepEqual(h.view().document.project,next.document.project);})();assert(h.view().revision>before.revision);assert.equal(h.history().undo,1);
  assert(h.attemptWork().review?.success&&h.attemptWork().apply?.success);assert.equal(Object.keys(times).length,5);
  const archive=h.save();rows.push({engine,sample,id,layout,buildings,times,work:h.attemptWork(),preparation,history:h.history(),archiveSha256:hash(archive),productSha256:hash(JSON.stringify(h.view().document.project)),phases});
 }
 for(let i=0;i<rows.length;i+=2){assert.equal(rows[i].productSha256,rows[i+1].productSha256);assert.equal(rows[i].archiveSha256,rows[i+1].archiveSha256);}
 return {version:1,baseline:RESPONSIVENESS_BASELINE,baselineSha256:hash(await buildFrozenFluency()),candidateSha256:hash(await buildPlayable()),environment:{node:process.version,platform:process.platform,arch:process.arch},scope:'counterbalanced same-process local timing; browser evidence separate',rows};
}
if(process.argv[1]&&pathToFileURL(resolve(process.argv[1])).href===import.meta.url){const r=await responsivenessPair({buildings:process.argv.includes('--2k')?2048:32,repeats:process.argv.includes('--repeat')?4:1,layout:process.argv.includes('--sparse')?'sparse':'compact'});await mkdir('artifacts/royal-responsiveness',{recursive:true});await writeFile('artifacts/royal-responsiveness/paired.json',JSON.stringify(r,null,2)+'\n');console.log('RESPONSIVENESS_PAIRED '+JSON.stringify({rows:r.rows.length,sha256:r.candidateSha256}));}
