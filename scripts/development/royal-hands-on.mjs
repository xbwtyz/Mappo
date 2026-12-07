import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {readFile} from 'node:fs/promises';
import {resolve,dirname,basename} from 'node:path';
import {fileURLToPath} from 'node:url';
import {createHash} from 'node:crypto';
import {buildNativePreviewGraph} from './native-standalone.mjs';
export const HANDS_ON_BASELINE='7cfbed53d493a655af1598655b1c797726250843';
export async function buildHandsOnBaseline(){
 const root=resolve(fileURLToPath(new URL('../../src/native/',import.meta.url))),overlay=resolve(root,'engine'),cache=new Map(),hash=x=>createHash('sha256').update(x).digest('hex'),source=p=>{if(!cache.has(p))cache.set(p,execFileSync('git',['show',HANDS_ON_BASELINE+':src/native/'+p],{encoding:'utf8',maxBuffer:8*1024*1024}));return cache.get(p);};
 const m=JSON.parse(source('engine/manifest.json')),names=new Set(m.modules.map(x=>x.name));for(const row of m.modules)assert.equal(hash(source('engine/'+row.name)),row.sha256);
 const html=await buildNativePreviewGraph(file=>dirname(file)===root&&names.has(basename(file))?resolve(overlay,basename(file)):file,file=>dirname(file)===overlay?source('engine/'+basename(file)):dirname(file)===root?source(basename(file)):readFile(file,'utf8'));assert.equal(hash(html),'d0588683fea4a1288431ae68a57ffd234d610cbabf7fb80c56d4d6334cf4241e');return html;
}
