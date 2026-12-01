// Dedicated development-only offline native artifact; legacy build untouched.
import { readFile,mkdir,writeFile } from 'node:fs/promises';
import { resolve,dirname } from 'node:path';
import { pathToFileURL } from 'node:url';
import { createHash } from 'node:crypto';
const root=resolve(import.meta.dirname,'../..');
const imports=/^\s*import\s+[^;]+?\s+from\s+['"]([^'"]+)['"];?\s*$/gm;
const template='<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>Mappo | New World development</title><style>html,body{margin:0;height:100%;font:14px system-ui,sans-serif;color:#303b32;background:#f2f1e8}body{display:grid;grid-template-rows:auto 1fr auto}header,footer{padding:12px 20px;background:#faf9f3;border-bottom:1px solid #b8c0ac}header{display:flex;flex-wrap:wrap;gap:12px;align-items:center}h1{font-size:18px;margin:0}label{display:flex;gap:6px;align-items:center}input,select,button{font:inherit;padding:7px;border:1px solid #9aa68f;border-radius:4px;background:#fff}button{cursor:pointer;background:#dce4cf}main{position:relative;min-height:0}canvas{width:100%;height:100%;display:block}footer{display:flex;gap:12px;flex-wrap:wrap;border-top:1px solid #b8c0ac;border-bottom:0}#nw-status[data-error=true]{color:#a32620}#nw-identity{font-family:monospace;font-size:11px;color:#566255}.spacer{flex:1}</style></head><body><header><h1>Mappo — New World</h1><label>Name <input id="nw-name" value="First Living City" maxlength="256"></label><label>Seed <input id="nw-seed" value="42" inputmode="numeric"></label><label>Size <select id="nw-preset"><option value="small">Small</option><option value="medium" selected>Medium</option><option value="large">Large</option></select></label><button id="nw-generate">Generate</button><button id="nw-fit">Fit city</button><span class="spacer"></span><button id="nw-save">Save native</button><label>Open native <input id="nw-open" type="file" accept=".json"></label></header><main><canvas id="nw-map" aria-label="Native city map"></canvas></main><footer><strong id="nw-title"></strong><span id="nw-counts"></span><span id="nw-identity"></span><span>Revision <span id="nw-revision"></span></span><span class="spacer"></span><span id="nw-status" role="status"></span></footer><script>/*NATIVE_BUNDLE*/</script></body></html>';
export async function buildNativePreview(){
 const seen=new Set(),parts=[];
 async function visit(file){
  if(seen.has(file))return;seen.add(file);
  if(!file.startsWith(resolve(root,'src/native')+'/'))throw Error('Native preview dependency escapes isolated boundary');
  let source=await readFile(file,'utf8');
  for(const match of source.matchAll(imports)){
   if(!match[1].startsWith('./'))throw Error('Non-native runtime dependency');
   await visit(resolve(dirname(file),match[1]));
  }
  source=source.replace(imports,'').replace(/^export\s+(?=(?:function|class|const|let)\b)/gm,'');
  if(/^\s*(import|export)\s/m.test(source))throw Error('Unsupported native module syntax');
  parts.push(source);
 }
 await visit(resolve(root,'src/native/preview-app.js'));
 const script="(function(){\n'use strict';\n"+parts.join('\n')+"\nnwMountPreview();\n})();";
 return template.replace('/*NATIVE_BUNDLE*/',()=>script.replaceAll('</script','<\\/script'));
}
if(process.argv[1]&&pathToFileURL(resolve(process.argv[1])).href===import.meta.url){
 const html=await buildNativePreview(),dir=resolve(root,'artifacts/native-preview');
 await mkdir(dir,{recursive:true});await writeFile(resolve(dir,'mappo-new-world.html'),html);
 const digest=createHash('sha256').update(html).digest('hex');
 await writeFile(resolve(dir,'manifest.json'),JSON.stringify({source:process.env.GITHUB_SHA||null,sha256:digest,bytes:Buffer.byteLength(html),stage:'NW-03 development preview'},null,2)+'\n');
 console.log('NATIVE_PREVIEW '+JSON.stringify({sha256:digest,bytes:Buffer.byteLength(html)}));
}
