// Called only after the tier's existing producer-specific reducers. Their
// semantic checks remain mandatory. This layer binds the individual claims.
import assert from 'node:assert/strict';
import {readFileSync,writeFileSync} from 'node:fs';
import {resolve} from 'node:path';
import {createHash} from 'node:crypto';
import {catalogue,keyOf} from './royal-stewardship-rs07-catalogue.mjs';
import {checkParity,digest} from './royal-stewardship-rs07-parity.mjs';

const bytesHash=data=>createHash('sha256').update(data).digest('hex');
const hashFile=file=>bytesHash(readFileSync(file));
const sidecar='artifacts/native-preview/rs07-index.json';
const output=tier=>'artifacts/native-preview/browser-'+(tier==='grand'?'full':'scout')+'-evidence.json';
const receiptKey=r=>r.lane+'/'+r.file;
const matches=(entry,selector)=>Object.entries(selector).every(([k,v])=>entry[k]===v);
export function observation(requirement,receipt){
 let value=receipt,input=receipt.inputSha256;
 for(const selector of requirement.operation){
  if(typeof selector==='string'){
   assert(Object.hasOwn(value,selector),'missing field '+keyOf(requirement)+' '+selector);
   value=value[selector];
  }else{
   const rows=value.filter(x=>typeof x==='object'?matches(x,selector):selector.value===x);
   assert.equal(rows.length,1,'missing or duplicate scenario '+keyOf(requirement));
   value=rows[0];
  }
  if(value?.inputSha256)input=value.inputSha256;
 }
 const {expected,feature,operation}=requirement;
 if(expected==='verified outcome')assert(value!=null&&value!==false,'absent outcome '+keyOf(requirement));
 else if(typeof expected==='object')assert.partialDeepStrictEqual(value,expected,keyOf(requirement));
 else assert.equal(value,expected,keyOf(requirement));
 if(feature==='current-f')input=operation[0]==='workflows'?receipt.baseInputSha256:receipt.mixedInputSha256;
 // Do not mislabel a parameter digest as the hash of an archive.
 const inputKind=input?'producer input':'scenario parameters';
 const inputSha256=input??digest([feature,requirement.scenario,operation]);
 assert.match(inputSha256,/^[a-f0-9]{64}$/);
 // Keep concrete outcomes and the hash of the full selected proof. A
 // verifier-bound aggregate cannot establish any finer-grained claim.
 const observed=typeof value==='object'&&feature!=='rs07-parity'?
  {sha256:digest(value),values:Object.fromEntries(Object.entries(value).filter(([k,v])=>
   ['boolean','number','string'].includes(typeof v)||k==='evidence'))}:value;
 return {inputKind,inputSha256,observed};
}
function readReceipts(directory,requirements,build){
 const {source,sha256,attempt,runId}=build,dirs=new Set(),files=new Map();
 for(const r of requirements){
  const key=receiptKey(r);
  if(files.has(key))continue;
  const dir=resolve(directory,'successor-browser-'+runId+'-'+attempt+'-'+r.lane);
  if(!dirs.has(dir)){
   const m=JSON.parse(readFileSync(resolve(dir,'manifest.json')));
   assert.equal(m.source,source);assert.equal(m.sha256,sha256);
   assert.equal(hashFile(resolve(dir,'mappo-new-world.html')),sha256,'foreign worker HTML');
   dirs.add(dir);
  }
  const bytes=readFileSync(resolve(dir,r.file)),data=JSON.parse(bytes);
  for(const k of ['source','runId','attempt'])assert.equal(data[k],build[k],key+' '+k);
  if(data.manifest)assert.equal(data.manifest.source,source);
  else assert.equal(data.engine,r.engine,key+' engine');
  assert.equal(data.manifest?.sha256??data.sha256??data.artifactSha256??data.candidateSha256,sha256,key+' HTML');
  files.set(key,{data,receiptSha256:bytesHash(bytes)});
 }
 return files;
}

export function indexRows(requirements,build,read){
 const {tier}=build;
 const rows=[],omissions=[];
 for(const requirement of requirements){
  if(requirement.tier!==tier){
   omissions.push({key:keyOf(requirement),reason:'Requires separate '+requirement.tier+' evidence'});
   continue;
  }
  const witness=read(requirement);
  assert(witness,'missing required '+keyOf(requirement));
  assert.match(witness.receiptSha256,/^[a-f0-9]{64}$/);
  assert.match(witness.inputSha256,/^[a-f0-9]{64}$/);
  assert(witness.observed!=null);
  rows.push({...requirement,...build,...witness,historical:false});
 }
 return {version:1,build,requirementsSha256:digest(requirements),rows,omissions,releaseCredit:false};
}

// Expected indices are reconstructed from verified workers, never the upload
// being assessed. Preserve distinct run identities across separately run tiers.
export function verifyIndex(actual,expected){
 assert.deepEqual(actual.build,expected.build,'wrong build, graph or run');
 const seen=new Map();
 for(const row of actual.rows){
  const key=keyOf(row);
  assert(!seen.has(key),'duplicate '+key);
  assert.equal(row.historical,false,'historical '+key);
  seen.set(key,row);
 }
 for(const row of expected.rows){
  const key=keyOf(row);
  assert(seen.has(key),'missing '+key);
  assert.deepEqual(seen.get(key),row,'wrong evidence '+key);
 }
 assert.equal(seen.size,expected.rows.length,'unexpected claims');
 assert.deepEqual(actual.omissions,expected.omissions,'incorrect omission');
 assert.equal(actual.requirementsSha256,expected.requirementsSha256);
 assert.equal(actual.version,1);assert.equal(actual.releaseCredit,false);
}
export function verifyBrowserUnion(requirements,indices,expected){
 assert.deepEqual(indices.map(x=>x.build.tier).sort(),['grand','scout'],'both tiers required');
 const keys=[];
 for(const index of indices){
  verifyIndex(index,expected[index.build.tier]);
  for(const name of ['source','sha256','graphSha256'])assert.equal(index.build[name],indices[0].build[name],'different '+name);
  keys.push(...index.rows.map(keyOf));
 }
 assert.deepEqual(keys.sort(),requirements.map(keyOf).sort(),'incomplete browser union');
 return keys.length;
}
async function fromWorkers(directory,identity,manifest){
 const {source,runId,attempt,tier}=identity;
 const parity=checkParity();
 assert.equal(manifest.source,source);assert.equal(manifest.sha256,parity.graph.htmlSha256,'compiled HTML mismatch');
 const build={source,runId,attempt,tier,sha256:manifest.sha256,graphSha256:parity.graph.graphSha256};
 const requirements=await catalogue(),files=readReceipts(directory,requirements.filter(r=>r.tier===tier),build);
 const index=indexRows(requirements,build,r=>{
  const {data,receiptSha256}=files.get(receiptKey(r));
  if(r.feature==='rs07-parity'){
   assert.equal(data.inputSha256,parity.inputSha256);
   for(const [key,state] of Object.entries(data.states)){
    const {result,...accepted}=parity.profiles.current.results[key];
    assert.deepEqual(state,accepted,key+' browser vs registered loader');
   }
   assert.deepEqual(data.scaleError,parity.profiles.current.scaleError);
  }
  return {receiptSha256,...observation(r,data)};
 });
 const versions={};
 for(const {data} of files.values())if(data.browserVersion)versions[data.engine]=data.browserVersion;
 return {index,parity,versions,browserSha256:hashFile(output(tier))};
}
export async function sealBrowser(directory,identity,manifest){
 const record=await fromWorkers(directory,identity,manifest);
 writeFileSync(sidecar,JSON.stringify(record)+'\n');
 console.log('RS07_BROWSER_INDEX',identity.tier,record.index.rows.length,'verified',record.index.omissions.length,'other tier');
}
export async function verifyBrowserIndex(directory,identity,manifest,browserFile){
 const record=JSON.parse(readFileSync(sidecar)),expected=await fromWorkers(directory,identity,manifest);
 assert.equal(record.browserSha256,hashFile(browserFile));assert.equal(record.browserSha256,expected.browserSha256);
 assert.deepEqual(record.parity,expected.parity);assert.deepEqual(record.versions,expected.versions);
 verifyIndex(record.index,expected.index);
 return expected;
}
