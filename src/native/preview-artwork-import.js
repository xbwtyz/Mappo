import {nwPresetCombinedSummary} from './engine/world-preset-updates.js';
import {nwEmptyArtwork,nwCanonicalArtwork,nwValidateArtwork,nwArtworkStructural,NW_ARTWORK_SCHEMA} from './engine/world-artwork.js';
import {nwValidateMatching} from './engine/world-matching.js';
import {nwCreateStructureMeter,NW_IMAGE_LIMITS,NW_LIMITS} from './engine/world-structure.js';
import {nwEncodeCityPaletteValue} from './engine/world-archive.js';
import {nwImageFileInfo,nwImageryFromPixels} from './preview-imagery.js';
import {NwDiagnosticError} from './engine/world-diagnostic.js';
export const NW_ARTWORK_IMPORT_FILES=32;
const nwArtworkImportClone=x=>JSON.parse(JSON.stringify(x)),nwArtworkImportBasename=s=>String(s).split(/[\\/]/).at(-1),nwArtworkImportFail=message=>{throw new NwDiagnosticError('RESOURCE_EXHAUSTED','Artwork import: '+message);};
export function nwReadArtworkHeader(file){return (async()=>{if(file.size>NW_IMAGE_LIMITS.inputBytes)nwArtworkImportFail('Image file exceeds2MiB');return nwImageFileInfo(new Uint8Array(await file.arrayBuffer()));})();}
// A cancelled session's unabortable browser decode must settle and release
// before another bulk session allocates its bitmap/scratch canvas.
let NW_ARTWORK_IMPORT_DECODE_QUEUE=Promise.resolve();
export function nwDecodeArtworkFile(file,header,current,owned,doc=globalThis.document){const run=NW_ARTWORK_IMPORT_DECODE_QUEUE.then(async()=>{
 if(!current())throw Error('Import changed before decode');
 let bitmap=null,canvas=null;try{if(file.size>NW_IMAGE_LIMITS.inputBytes)nwArtworkImportFail('Image file exceeds2MiB');const raw=new Uint8Array(await file.arrayBuffer()),again=nwImageFileInfo(raw);if(again.width!==header.width||again.height!==header.height||again.mime!==header.mime)throw Error('Image changed after header inspection');if(!current())throw Error('Import changed before decode');bitmap=await createImageBitmap(new Blob([raw],{type:header.mime}));owned('bitmap',1);if(!current())throw Error('Import changed during decode');if(bitmap.width!==header.width||bitmap.height!==header.height)throw Error('Decoded dimensions disagree with header');canvas=doc.createElement('canvas');owned('canvas',1);canvas.width=bitmap.width;canvas.height=bitmap.height;const c=canvas.getContext('2d',{willReadFrequently:true});c.drawImage(bitmap,0,0);return nwImageryFromPixels(bitmap.width,bitmap.height,c.getImageData(0,0,bitmap.width,bitmap.height).data);}finally{if(canvas){canvas.width=canvas.height=0;owned('canvas',-1);}if(bitmap){bitmap.close();owned('bitmap',-1);}}
});NW_ARTWORK_IMPORT_DECODE_QUEUE=run.then(()=>undefined,()=>undefined);return run;}
export function nwCreateArtworkImportSession({base,current,readHeader=nwReadArtworkHeader,decode=nwDecodeArtworkFile,onChange=()=>{}}){
 const document=base.document,artwork=document.artwork??nwEmptyArtwork(),m=nwCreateStructureMeter(),baseUsageUntracked=document.matching?nwValidateMatching(document.matching,document.project,m,artwork,document.palette??null,document.scatter??null,document.canvas??null).summary:nwValidateArtwork(artwork,document.project,m,document.palette??null,document.scatter??null,document.canvas??null).summary,baseUsage=nwPresetCombinedSummary(document,m,baseUsageUntracked),keys=new Set([...artwork.resources,...artwork.entries].map(r=>r.key)),stats={bitmap:0,canvas:0,peakBitmap:0,peakCanvas:0,decoded:0,headerReads:0,invalidated:0};let rows=[],version=0,serial=0,closed=false,locked=false,running=null,wanted=false,error='',candidate=null;
 const notify=()=>onChange(),key=prefix=>{let k;do{k=prefix+'-'+(++serial);}while(keys.has(k));keys.add(k);return k;},valid=ticket=>!closed&&version===ticket&&current()===base;
 function owned(kind,delta){stats[kind]+=delta;stats[kind==='bitmap'?'peakBitmap':'peakCanvas']=Math.max(stats[kind==='bitmap'?'peakBitmap':'peakCanvas'],stats[kind]);if(stats[kind]<0||stats[kind]>1)throw Error('Import transient ownership invariant');}
 function invalidate(reason='City or import changed; Cancel and select files again'){
  if(closed)return;closed=true;version++;locked=false;candidate=null;error=reason;stats.invalidated++;for(const row of rows){row.file=null;row.imagery=null;}notify();
 }
 function assertOpen(){if(closed||current()!==base){invalidate();throw new NwDiagnosticError('STALE_REVIEW','Artwork import city/revision changed');}if(locked)throw Error('Cancel the current Review before changing the import');}
 function selected(){return rows.filter(r=>r.included);}
 function preflight(){
  const included=selected();if(!included.length)throw Error('Include at least one image');if(included.some(r=>r.error||!r.header))throw Error('Exclude or correct every included invalid file');if(artwork.resources.length+included.length>256||artwork.entries.length+included.length>256)nwArtworkImportFail('Catalogue entry/resource ceiling reached');const pixels=included.reduce((n,r)=>n+r.header.width*r.header.height,0),records=baseUsage.combinedRecords+included.length*2+(document.artwork?0:1);if(baseUsage.totalDecodedPixels+pixels>NW_IMAGE_LIMITS.worldPixels)nwArtworkImportFail('Combined decoded pixel allowance exceeded');if(records>NW_LIMITS.entities)nwArtworkImportFail('Combined record allowance exceeded');const meter=nwCreateStructureMeter();let invalidMetadata=false;for(const row of included){try{nwArtworkStructural(row.entry,NW_ARTWORK_SCHEMA.$defs.entry,meter);row.metaError='';}catch(e){row.metaError=e.message;invalidMetadata=true;}}if(invalidMetadata)throw Error('Correct every included row’s artwork settings');return {included:included.length,excluded:rows.length-included.length,invalid:rows.filter(r=>r.error).length,addedPixels:pixels,totalDecodedPixels:baseUsage.totalDecodedPixels+pixels,combinedRecords:records};
 }
 function buildCandidate(){
  const counts=preflight(),included=selected();if(included.some(r=>!r.imagery))throw Error('Preparing included images');const meter=nwCreateStructureMeter(),s=nwCanonicalArtwork({...artwork,resources:[...artwork.resources,...included.map(r=>({key:r.resourceKey,imagery:r.imagery}))],entries:[...artwork.entries,...included.map(r=>r.entry)]},meter);if(document.matching)nwValidateMatching(document.matching,document.project,meter,s,document.palette??null,document.scatter??null,document.canvas??null);else nwValidateArtwork(s,document.project,meter,document.palette??null,document.scatter??null,document.canvas??null);
  const before=nwEncodeCityPaletteValue(document.artwork??null,meter),after=nwEncodeCityPaletteValue(s,meter),domains=document.artwork?document.requiredDomains:[...(document.requiredDomains??[]).filter(d=>!['mappo.canvas-preset-updates/1','mappo.canvas-artwork-updates/1'].includes(d)),'mappo.canvas-artwork/1',...(document.presetUpdates?['mappo.canvas-preset-updates/1']:[]),...(document.artworkUpdates?['mappo.canvas-artwork-updates/1']:[])],next={...document,artwork:s,formatVersion:document.artworkUpdates?8:document.presetUpdates?7:document.matching?6:5,requiredDomains:domains};const archiveDeltaBytes=nwEncodeCityPaletteValue({...next,project:null},meter).length-nwEncodeCityPaletteValue({...document,project:null},meter).length;return {state:s,summary:{...counts,canonicalBytes:after.length,historyBytes:before.length+after.length,archiveDeltaBytes,work:meter.snapshot().spent}};
 }
 async function process(ticket){
  candidate=null;error='';for(const row of rows){if(!valid(ticket))return;if(!row.header&&!row.error){row.status='Reading header';notify();try{if(row.file.size>NW_IMAGE_LIMITS.inputBytes)nwArtworkImportFail('Image file exceeds2MiB');const header=await readHeader(row.file);if(!valid(ticket))return;row.header=header;row.status='Header ready';stats.headerReads++;}catch(e){if(!valid(ticket))return;row.error=e.message;row.status='Invalid';}notify();}}
  try{preflight();}catch(e){error=e.message;notify();return;}
  for(const row of selected()){if(!valid(ticket))return;if(row.imagery)continue;row.status='Decoding';notify();try{const image=await decode(row.file,row.header,()=>valid(ticket),owned);if(!valid(ticket)||!row.included)return;row.imagery=image;row.status='Ready';stats.decoded++;}catch(e){if(!valid(ticket))return;row.error=e.message;row.status='Invalid';error=e.message;notify();return;}notify();}
  if(valid(ticket))try{candidate=buildCandidate();}catch(e){error=e.message;}notify();
 }
 function request(){wanted=true;if(running)return running;running=(async()=>{while(wanted&&!closed){wanted=false;await process(version);if(current()!==base)invalidate();}})().finally(()=>{running=null;notify();});return running;}
 function touch(){version++;candidate=null;error='';notify();return request();}
 return Object.freeze({
  async select(files){assertOpen();if(rows.length)throw Error('Apply or Cancel the existing selection first');const list=Array.from(files);if(list.length<1)return;if(list.length>NW_ARTWORK_IMPORT_FILES)nwArtworkImportFail('Select at most32 files; nothing was added');rows=list.map(file=>{const resourceKey=key('resource'),entryKey=key('artwork');return {file,name:nwArtworkImportBasename(file.name),size:file.size,included:true,header:null,imagery:null,error:'',status:'Queued',resourceKey,entry:{key:entryKey,name:nwArtworkImportBasename(file.name).slice(0,256).trim()||'Artwork',resourceKey,nativeWidthMetres:12,nativeDepthMetres:8,anchor:{u:.5,v:.5},quarterTurns:[0,1,2,3],attribution:{author:'',license:''}}};});return touch();},
  include(index,value){assertOpen();const row=rows[index];if(!row||typeof value!=='boolean')throw Error('Invalid queue row');row.included=value;if(!value)row.imagery=null;return touch();},
  update(index,entry){assertOpen();const row=rows[index];if(!row)throw Error('Invalid queue row');row.entry={...nwArtworkImportClone(entry),key:row.entry.key,resourceKey:row.resourceKey};return touch();},
  lock(){assertOpen();if(running||!candidate)throw Error('Finish preparing a valid included selection');locked=true;notify();return candidate;},
  unlock(){if(!closed){locked=false;notify();}},
  cancel(){invalidate('Import cancelled; accepted city unchanged');},
  sync(){if(!closed&&current()!==base)invalidate();},
  snapshot(){return {version,closed,locked,processing:!!running,error,candidate,rows:rows.map(({file,...r})=>({...r,entry:nwArtworkImportClone(r.entry)})),stats:{...stats,normalizedPixels:rows.reduce((n,r)=>n+(r.imagery?r.imagery.width*r.imagery.height:0),0)}};},
  preview(callback){if(closed||running||stats.bitmap||stats.canvas)return;owned('canvas',1);try{return callback();}finally{owned('canvas',-1);}}
 });
}
