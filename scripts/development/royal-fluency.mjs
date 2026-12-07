// Same-machine paired measurements; never acceptance credit by timing alone.
import assert from 'node:assert/strict';
import {writeFile,mkdir} from 'node:fs/promises';
import {pathToFileURL} from 'node:url';
import {resolve} from 'node:path';
import {createHash} from 'node:crypto';
import {loadFrozenF,FLUENCY_BASELINE} from './native-history-reference.mjs';
import {nwCreateEditorHost} from '../../src/native/engine/preview-host.js';
import {observeAcceleration} from '../../src/native/engine/acceleration-clock.js';
import {coronationFixture,measureCoronationSession} from './native-current-fixtures.mjs';
import {twoThousandOperationCases} from './royal-memory-baseline.mjs';
import {nwGetDiagnostic} from '../../src/native/engine/world-diagnostic.js';
const hash=x=>createHash('sha256').update(x).digest('hex');
export async function fluencyPair({buildings=32,layout='compact',ids=['direct-far','copy-functional','road-width'],repeats=1}={}){
 const baseline=await loadFrozenF(),input=await coronationFixture(layout,{buildings}),rows=[];
 for(let sample=0;sample<repeats;sample++)for(const id of ids)for(const [engine,create]of (sample%2?[['fluency-F',nwCreateEditorHost],['activated-F',baseline.nwCreateEditorHost]]:[['activated-F',baseline.nwCreateEditorHost],['fluency-F',nwCreateEditorHost]])){
  let n=1000000;const h=create({entropy:()=>String(++n).padStart(32,'0'),now:()=> '2026-12-07T00:00:00.000Z'}),times={},clock=(stage,run)=>{const start=performance.now();try{return run();}finally{times[stage]=performance.now()-start;}};
  clock('open',()=>h.open(new TextEncoder().encode(JSON.stringify(input.document))));const spec=twoThousandOperationCases(input).find(x=>x.id===id),before=h.view();let receipt;
  const observation=observeAcceleration(()=>{let r=clock('firstReview',()=>h[spec.method](spec.request,...spec.args));h.cancelMove();assert.equal(h.view(),before);r=clock('repeatReview',()=>h[spec.method](spec.request,...spec.args));receipt=clock('apply',()=>h.applyMove(r,r.effects.map(e=>e.id)));clock('undo',()=>h.undo());assert.deepEqual(h.view().document.project.world.entities,before.document.project.world.entities);clock('redo',()=>h.redo());assert.deepEqual(h.view().document.project,receipt.document.project);});
  const work=h.attemptWork(),history=h.history(),replay=h.historyWork(),archive=clock('save',()=>h.save()),after=h.view().document.project;clock('reopen',()=>h.open(archive));const sorted=p=>({...p,world:{...p.world,entities:[...p.world.entities].sort((a,b)=>a.id<b.id?-1:1),relations:[...p.world.relations].sort((a,b)=>a.id<b.id?-1:1)}});assert.deepEqual(sorted(h.view().document.project),sorted(after));
  rows.push({engine,sample,id,layout,buildings,inputSha256:hash(JSON.stringify(input.document)),productSha256:hash(JSON.stringify(after)),archiveSha256:hash(archive),times,work,history,replay,phases:observation.rows,archiveBytes:archive.length});
 }
 for(let i=0;i<rows.length;i+=2){assert.equal(rows[i].productSha256,rows[i+1].productSha256);assert.equal(rows[i].archiveSha256,rows[i+1].archiveSha256);}
 const {buildPlayable}=await import('./native-playable.mjs'),{buildInactiveFPreview}=await import('./native-inactive-f.mjs'),artifacts={baselineSha256:hash(await buildInactiveFPreview()),candidateSha256:hash(await buildPlayable())};for(const row of rows)row.artifactSha256=row.engine==='fluency-F'?artifacts.candidateSha256:artifacts.baselineSha256;
 return {version:1,baseline:FLUENCY_BASELINE,artifacts,environment:{node:process.version,platform:process.platform,arch:process.arch},scope:'paired counterbalanced local elapsed time; not browser latency or a statistical speed guarantee',rows};
}
export async function fluencySession({buildings=2048}={}){return measureCoronationSession({buildings,runtime:{create:nwCreateEditorHost,diagnostic:nwGetDiagnostic}});}
if(process.argv[1]&&pathToFileURL(resolve(process.argv[1])).href===import.meta.url){const size=process.argv.includes('--2k')?2048:32,r=process.argv.includes('--session')?await fluencySession({buildings:size}):await fluencyPair({buildings:size,layout:process.argv.includes('--sparse')?'sparse':'compact',repeats:process.argv.includes('--repeat')?4:1});await mkdir('artifacts/royal-fluency',{recursive:true});const file='artifacts/royal-fluency/'+(process.argv.includes('--session')?'session':process.argv.includes('--sparse')?'sparse':'paired')+'-'+size+'.json';await writeFile(file,JSON.stringify(r,null,2)+'\n');console.log('ROYAL_FLUENCY '+JSON.stringify({file,rows:r.rows.length,status:r.status??'paired',retained:r.retained}));}
