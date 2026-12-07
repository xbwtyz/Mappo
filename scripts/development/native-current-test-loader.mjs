// Existing behavior regressions execute against the maintained F modules.
// Frozen source/HTML controls remain explicit test data, never the default engine.
import {readFileSync} from 'node:fs';
const root=new URL('../../src/native/',import.meta.url),engine=new URL('engine/',root),names=new Set(JSON.parse(readFileSync(new URL('manifest.json',engine))).modules.map(r=>r.name));
export async function resolve(spec,context,next){const r=await next(spec,context);if(!r.url.startsWith(root.href))return r;const name=r.url.slice(root.href.length);if(!names.has(name))return r;if(name==='world-geometry.js'){const url=new URL(name,engine).href;return {url:'data:text/javascript,'+encodeURIComponent('export * from '+JSON.stringify(url)+';import {nwAccelerationNumbers} from '+JSON.stringify(url)+';export function nwWithGeometryNumbers(run){return nwAccelerationNumbers("reference-compatible",run);}'),shortCircuit:true};}return {...r,url:new URL(name,engine).href};}
