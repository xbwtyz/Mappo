// RC06: isolated opt-in artifact export. No new recovery search or runtime changes.
import {mkdirSync,writeFileSync,readFileSync} from 'node:fs';
import {join,resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import {createHash} from 'node:crypto';
import {execFileSync} from 'node:child_process';
import {performance} from 'node:perf_hooks';
import {replayRoadkillComparison} from './roadkill-replay.mjs';
import {buildAtlasHtml} from './atlas-html.mjs';
export const PILOT_CASES=Object.freeze(['p7:strict:p6-radial-01','p7:strict:p6-organic-05','p7:strict:p6-planned-10','p7:strict:p6-linear-04']);
export function fullRoadkillAtlasIds(){
 const expected={radial:16,organic:5,planned:4,linear:3},ids=[];
 for(const [m,count] of Object.entries(expected)){
  const e=JSON.parse(readFileSync(new URL('../../../../docs/research/evidence/p7-roadkill-groups-46209538230-'+m+'.json',import.meta.url),'utf8'));
  if(e.version!==1||e.source!=='b3725cbebdb8c52d9373640788a264b40a0b3369'||e.runId!==46209538230||e.completenessJob!==141180247200||e.rows.length!==count)throw Error('Full atlas evidence identity mismatch.');
  for(const r of e.rows){
   if(!new RegExp('^p7:strict:p6-'+m+'-\\d{2}createHash('sha256').update(b).digest('hex');
const elapsed=t=>Math.round((performance.now()-t)*1000)/1000;
export function assertAtlasPng(bytes,width,height){
 if(!Buffer.isBuffer(bytes)||bytes.length<33||bytes.subarray(0,8).toString('hex')!=='89504e470d0a1a0a'||bytes.readUInt32BE(8)!==13||bytes.toString('ascii',12,16)!=='IHDR'||bytes.readUInt32BE(16)!==width||bytes.readUInt32BE(20)!==height)throw Error('Invalid PNG signature or dimensions.');
}
export function exportRoadkillAtlas(out,{source,ids=PILOT_CASES,png=true,width=1000,height=800}={}){
 if(!/^[a-f0-9]{40}$/.test(source??'')||!Array.isArray(ids)||!ids.length||ids.length>28||new Set(ids).size!==ids.length||ids.some(id=>!fullRoadkillAtlasIds().includes(id))||typeof png!=='boolean')throw Error('Invalid pilot export request.');
 const start=performance.now(),cases=[],timing={replaySvgMs:0,pngMs:0};
 mkdirSync(out,{recursive:false});
 for(const id of ids){
  const t=performance.now(),r=replayRoadkillComparison(id,{width,height});timing.replaySvgMs+=elapsed(t);
  const key=id.split(':').at(-1),panels=[];
  for(const p of r.panels){
   const base=key+'-'+p.key,svgName=base+'.svg',svgPath=join(out,svgName),svg=Buffer.from(p.svg);
   writeFileSync(svgPath,svg,{flag:'wx'});
   const images=[{file:svgName,bytes:svg.length,sha256:sha(svg)}];
   if(png){
    const name=base+'.png',path=join(out,name),t=performance.now();
    execFileSync('rsvg-convert',['--format=png','--output',path,svgPath],{timeout:30000,stdio:['ignore','ignore','pipe']});
    const bytes=readFileSync(path);assertAtlasPng(bytes,width,height);timing.pngMs+=elapsed(t);
    images.push({file:name,bytes:bytes.length,sha256:sha(bytes)});
   }
   panels.push({key:p.key,title:p.title,stats:p.stats,summary:p.summary,viewport:p.viewport,images});
  }
  cases.push({id:r.id,source:r.source,evidence:r.evidence,offset:r.offset,selectedRoadIds:r.selectedRoadIds,removedRoadIds:r.removedRoadIds,attemptStatus:r.attemptStatus,attemptReason:r.attemptReason,authority:r.authority,panels});
 }
 const reportStart=performance.now();
 const report=Buffer.from(buildAtlasHtml({rendererSource:source,researchRun:46209538230,width,height,cases},image=>{
  const bytes=readFileSync(join(out,image.file));if(sha(bytes)!==image.sha256)throw Error('SVG checksum mismatch.');return bytes.toString('utf8');
 }));
 writeFileSync(join(out,'atlas.html'),report,{flag:'wx'});
 timing.htmlMs=elapsed(reportStart);
 timing.totalMs=elapsed(start);
 const manifest={version:1,rendererSource:source,researchRun:46209538230,mode:png?'svg-and-png':'svg-only',width,height,caseCount:cases.length,panelCount:cases.reduce((n,r)=>n+r.panels.length,0),timing,report:{file:'atlas.html',bytes:report.length,sha256:sha(report)},cases};
 writeFileSync(join(out,'manifest.json'),JSON.stringify(manifest,null,2)+'\n',{flag:'wx'});
 writeFileSync(join(out,'README.txt'),['Royal Cartographer — RK04A diagnostic atlas','These images reconstruct archived experiment geometry, not native editor screenshots or accepted cities.','Red: implicated road/junction; green: selected road; blue: graph-classified protection; orange dashed: removed road.','Original land is contextual only after movement, not reconciled.','Open atlas.html offline to compare the cases with synchronized zoom, pan and layer toggles.','Manifest contains source identity, image checksums, conflict counts and export timings.'].join('\n')+'\n',{flag:'wx'});
 return manifest;
}
if(process.argv[1]&&import.meta.url===pathToFileURL(resolve(process.argv[1])).href){
 if(process.argv.length!==3)throw Error('Usage: node export-roadkill-atlas.mjs OUTPUT_DIRECTORY');
 const source=execFileSync('git',['rev-parse','HEAD'],{encoding:'utf8'}).trim();
 if(source!==process.env.EXPECTED_SOURCE)throw Error('Atlas checkout differs from expected source.');
 const full=process.env.ATLAS_FULL==='true';
 const m=exportRoadkillAtlas(process.argv[2],{source,ids:full?fullRoadkillAtlasIds():PILOT_CASES});
 if(full&&(m.caseCount!==28||m.panelCount!==83))throw Error('Full atlas panel inventory mismatch.');
 console.log('RC_ATLAS '+JSON.stringify({source:m.rendererSource,caseCount:m.caseCount,panelCount:m.panelCount,timing:m.timing,report:m.report,cases:m.cases.map(r=>({id:r.id,panels:r.panels.map(p=>({key:p.key,stats:p.stats,images:p.images}))}))}));
}
).test(r.id)||!['measured','no-eligible-road'].includes(r.status)||r.authority!=='none'||r.delta!==null)throw Error('Full atlas case inventory mismatch.');
   ids.push(r.id);
  }
 }
 if(ids.length!==28||new Set(ids).size!==28||PILOT_CASES.some(id=>!ids.includes(id)))throw Error('Incomplete full atlas inventory.');
 return ids;
}
const sha=b=>createHash('sha256').update(b).digest('hex');
const elapsed=t=>Math.round((performance.now()-t)*1000)/1000;
export function assertAtlasPng(bytes,width,height){
 if(!Buffer.isBuffer(bytes)||bytes.length<33||bytes.subarray(0,8).toString('hex')!=='89504e470d0a1a0a'||bytes.readUInt32BE(8)!==13||bytes.toString('ascii',12,16)!=='IHDR'||bytes.readUInt32BE(16)!==width||bytes.readUInt32BE(20)!==height)throw Error('Invalid PNG signature or dimensions.');
}
export function exportRoadkillAtlas(out,{source,ids=PILOT_CASES,png=true,width=1000,height=800}={}){
 if(!/^[a-f0-9]{40}$/.test(source??'')||!Array.isArray(ids)||!ids.length||ids.length>PILOT_CASES.length||new Set(ids).size!==ids.length||ids.some(id=>!PILOT_CASES.includes(id))||typeof png!=='boolean')throw Error('Invalid pilot export request.');
 const start=performance.now(),cases=[],timing={replaySvgMs:0,pngMs:0};
 mkdirSync(out,{recursive:false});
 for(const id of ids){
  const t=performance.now(),r=replayRoadkillComparison(id,{width,height});timing.replaySvgMs+=elapsed(t);
  const key=id.split(':').at(-1),panels=[];
  for(const p of r.panels){
   const base=key+'-'+p.key,svgName=base+'.svg',svgPath=join(out,svgName),svg=Buffer.from(p.svg);
   writeFileSync(svgPath,svg,{flag:'wx'});
   const images=[{file:svgName,bytes:svg.length,sha256:sha(svg)}];
   if(png){
    const name=base+'.png',path=join(out,name),t=performance.now();
    execFileSync('rsvg-convert',['--format=png','--output',path,svgPath],{timeout:30000,stdio:['ignore','ignore','pipe']});
    const bytes=readFileSync(path);assertAtlasPng(bytes,width,height);timing.pngMs+=elapsed(t);
    images.push({file:name,bytes:bytes.length,sha256:sha(bytes)});
   }
   panels.push({key:p.key,title:p.title,stats:p.stats,summary:p.summary,viewport:p.viewport,images});
  }
  cases.push({id:r.id,source:r.source,evidence:r.evidence,offset:r.offset,selectedRoadIds:r.selectedRoadIds,removedRoadIds:r.removedRoadIds,attemptStatus:r.attemptStatus,attemptReason:r.attemptReason,authority:r.authority,panels});
 }
 const reportStart=performance.now();
 const report=Buffer.from(buildAtlasHtml({rendererSource:source,researchRun:46209538230,width,height,cases},image=>{
  const bytes=readFileSync(join(out,image.file));if(sha(bytes)!==image.sha256)throw Error('SVG checksum mismatch.');return bytes.toString('utf8');
 }));
 writeFileSync(join(out,'atlas.html'),report,{flag:'wx'});
 timing.htmlMs=elapsed(reportStart);
 timing.totalMs=elapsed(start);
 const manifest={version:1,rendererSource:source,researchRun:46209538230,mode:png?'svg-and-png':'svg-only',width,height,caseCount:cases.length,panelCount:cases.reduce((n,r)=>n+r.panels.length,0),timing,report:{file:'atlas.html',bytes:report.length,sha256:sha(report)},cases};
 writeFileSync(join(out,'manifest.json'),JSON.stringify(manifest,null,2)+'\n',{flag:'wx'});
 writeFileSync(join(out,'README.txt'),['Royal Cartographer — RK04A diagnostic pilot','These images reconstruct archived experiment geometry, not native editor screenshots or accepted cities.','Red: implicated road/junction; green: selected road; blue: graph-classified protection; orange dashed: removed road.','Original land is contextual only after movement, not reconciled.','Open atlas.html offline to compare the cases with synchronized zoom, pan and layer toggles.','Manifest contains source identity, image checksums, conflict counts and export timings.'].join('\n')+'\n',{flag:'wx'});
 return manifest;
}
if(process.argv[1]&&import.meta.url===pathToFileURL(resolve(process.argv[1])).href){
 if(process.argv.length!==3)throw Error('Usage: node export-roadkill-atlas.mjs OUTPUT_DIRECTORY');
 const source=execFileSync('git',['rev-parse','HEAD'],{encoding:'utf8'}).trim();
 if(source!==process.env.EXPECTED_SOURCE)throw Error('Atlas checkout differs from expected source.');
 const m=exportRoadkillAtlas(process.argv[2],{source});
 console.log('RC_ATLAS '+JSON.stringify({source:m.rendererSource,caseCount:m.caseCount,panelCount:m.panelCount,timing:m.timing,report:m.report,cases:m.cases.map(r=>({id:r.id,panels:r.panels.map(p=>({key:p.key,stats:p.stats,images:p.images}))}))}));
}
