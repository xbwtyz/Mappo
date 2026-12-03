// HK-05C1B: historical-output-only permit, dormant until separately authorized.
// Not a production gate exemption or authorization to delete.
// Owner explicitly authorized this exact five-file pilot after full native qualification.
export const PILOT_APPROVAL='8319348fb47f8ea38adba91a87bb19788c12565c';
export const PILOT_ARCHIVE='66fbd5bf43e93c5724e9fe5e3dc7a1a8b41fa8f9';
export const PILOT_ARCHIVE_TREE='15fe5eded449e8c59d25cdd9b3abfec64c856609';
export const PILOT_FILES=Object.freeze({
 'dist/mappo-0.1-dev.1.html':'fa3b24870202f5350f73608d8b143a6699faeae7',
 'dist/mappo-0.1-dev.2.html':'953b5f382104d5bfdfcc6034569196e412dad357',
 'dist/mappo-0.1-dev.3a.html':'30332331863a1564e29894862d0349b2019b84ad',
 'dist/mappo-0.1-dev.3a1.html':'731f36fffa21eda371cbfa1147f878ae241c9eff',
 'dist/mappo-0.1-dev.3a2.html':'ce8014962a9f52a44534ac47b79a3d75692b2174'
});
const files=Object.keys(PILOT_FILES).sort();
const catalog=new Set(['docs/plans/0.4x/housekeeping-retirement-decree.md','docs/plans/0.4x/operation-housekeeping.md']);
const sha=x=>typeof x==='string'&&/^[a-f0-9]{40}$/.test(x)&&!/^0+$/.test(x);
export function exactPilotPaths(paths){
 return Array.isArray(paths)&&paths.length===files.length&&JSON.stringify([...paths].sort())===JSON.stringify(files);
}
export function parseRetirementDiff(raw){
 if(typeof raw!=='string')throw Error('Malformed retirement diff');
 if(raw==='')return [];
 if(!raw.endsWith('\0'))throw Error('Malformed retirement diff');
 const tokens=raw.slice(0,-1).split('\0'),rows=[];
 if(tokens.length%2)throw Error('Malformed retirement diff');
 for(let i=0;i<tokens.length;i+=2){
  if(!/^[DT]$/.test(tokens[i])||!tokens[i+1])throw Error('Unexpected destructive diff status');
  rows.push({status:tokens[i],path:tokens[i+1]});
 }
 if(new Set(rows.map(r=>r.path)).size!==rows.length)throw Error('Duplicate destructive path');
 return rows;
}
const deletes=rows=>Array.isArray(rows)&&rows.every(r=>r?.status==='D')&&exactPilotPaths(rows.map(r=>r.path));
const present=x=>x&&files.every(p=>x[p]===PILOT_FILES[p]);
const absent=x=>x&&files.every(p=>Object.hasOwn(x,p)&&x[p]===null);
export function verifyPilotRetirement(e){
 if(!e||!sha(e.approval)||e.approvalAncestor!==true||e.branch!=='feature/new-world-native-foundation'||
    e.archiveTree!==PILOT_ARCHIVE_TREE||!present(e.archive)||!present(e.approvedTree)||
    !absent(e.current)||!deletes(e.cumulative)||!Array.isArray(e.push)||
    !Array.isArray(e.pushPaths)||new Set(e.pushPaths).size!==e.pushPaths.length)return null;
 if(present(e.before)){
  if(e.singleParent!==true||!deletes(e.push)||
     !exactPilotPaths(e.pushPaths.filter(p=>Object.hasOwn(PILOT_FILES,p)))||
     e.pushPaths.some(p=>!Object.hasOwn(PILOT_FILES,p)&&!catalog.has(p)))return null;
 }else if(absent(e.before)){
  if(e.push.length||e.pushPaths.some(p=>Object.hasOwn(PILOT_FILES,p)))return null;
 }else return null;
 return [...files];
}
function readPilot(git,ref){
 const map={};
 for(const path of files){
  const line=git(['ls-tree',ref,'--',path]).trim();
  if(!line){map[path]=null;continue;}
  const m=/^100644 blob ([a-f0-9]{40})\t(.+)$/.exec(line);
  if(!m||m[2]!==path)throw Error('Invalid pilot blob identity');
  map[path]=m[1];
 }
 return map;
}
export function inspectPilotRetirement({git,ancestor,branch,head,base,pushPaths,baseline}){
 if(PILOT_APPROVAL===null||!sha(base)||!sha(head)||baseline!==PILOT_ARCHIVE)return null;
 const diff=from=>parseRetirementDiff(git(['diff','--no-renames','--diff-filter=DT','--name-status','-z',from,head,'--']));
 const parents=git(['show','-s','--format=%P',head]).trim().split(/\s+/);
 return verifyPilotRetirement({approval:PILOT_APPROVAL,approvalAncestor:ancestor(PILOT_APPROVAL,base),branch,
  archiveTree:git(['rev-parse',PILOT_ARCHIVE+'^{tree}']).trim(),archive:readPilot(git,PILOT_ARCHIVE),
  approvedTree:readPilot(git,PILOT_APPROVAL),before:readPilot(git,base),current:readPilot(git,head),
  cumulative:diff(baseline),push:diff(base),pushPaths,singleParent:parents.length===1&&parents[0]===base});
}
