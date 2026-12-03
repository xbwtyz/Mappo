// Swift Preview: explicit, independently named preview qualification levels.
import {appendFileSync} from 'node:fs';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
export const PREVIEW_TIERS=Object.freeze(['forge','scout','vanguard','grand']);
export const SCOUT_WITNESSES=Object.freeze(['offline','generation','render','publicApi','review','history','archive','invalidPreserved']);
export function nativePreviewTier(message){
 if(typeof message!=='string')throw Error('Missing native preview commit message');
 const markers=[...message.toLowerCase().matchAll(/\[native-preview-([^\]]+)\]/g)].map(m=>m[1]);
 if(markers.length>1||markers.some(m=>!PREVIEW_TIERS.includes(m)))throw Error('Invalid or ambiguous native preview tier');
 return markers[0]||'scout';
}
export function nativePreviewMode(tier){
 if(!PREVIEW_TIERS.includes(tier))throw Error('Invalid native preview tier');
 return tier==='forge'?'build-only':tier==='scout'?'scout':'full-browser';
}
export function verifyScoutWitnesses(results){
 if(!Array.isArray(results)||results.length!==2||results.map(x=>x?.engine).join(',')!=='chromium,firefox')throw Error('Incomplete Scout browser inventory');
 for(const row of results){
  if(Object.keys(row).sort().join(',')!==['engine',...SCOUT_WITNESSES].sort().join(',')||
     SCOUT_WITNESSES.some(k=>row[k]!==true))throw Error('Incomplete Scout witness: '+row.engine);
 }
 return true;
}
if(process.argv[1]&&import.meta.url===pathToFileURL(resolve(process.argv[1])).href){
 if(process.argv.length!==2||!process.env.GITHUB_OUTPUT)throw Error('Missing preview route context');
 const tier=nativePreviewTier(process.env.PREVIEW_COMMIT_MESSAGE),mode=nativePreviewMode(tier);
 appendFileSync(process.env.GITHUB_OUTPUT,'tier='+tier+'\nmode='+mode+'\n');
 console.log('NATIVE_PREVIEW_ROUTE '+JSON.stringify({tier,mode}));
}
