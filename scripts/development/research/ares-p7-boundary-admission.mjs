// D-07.2E1: one historical boundary admission adapter. This is the only
// common path which resolves corpus IDs; computational helpers receive
// operation data, not archive identity. No arbitrary snapshot admission.
import {readFileSync} from 'node:fs';
import {p7TournamentLock,materializeP7TournamentCase} from './ares-p7-tournament-lock.mjs';
import {materializeFreshBoundaryCase} from './ares-p7-fresh-boundary-input.mjs';
const morphs={radial:8,organic:15,planned:14,linear:19};
export function boundaryCorpus(m){
 if(!Object.hasOwn(morphs,m))throw Error('Unknown boundary morphology.');
 const e=JSON.parse(readFileSync(new URL('../../../docs/research/evidence/p7-roadkill-census-46207452494-'+m+'.json',import.meta.url),'utf8'));
 if(e.version!==1||e.source!=='bb2038b4e1dd35cf7e9af538b8095b3d00c3d808'||e.runId!==46207452494||e.completenessJob!==141173751338)throw Error('Boundary census identity mismatch.');
 const rows=e.rows.filter(r=>r.diagnostic?.issues.some(i=>i.code==='boundary-escape'));
 if(rows.length!==morphs[m]||new Set(rows.map(r=>r.id)).size!==rows.length||rows.some(r=>r.authority!=='none'||!r.id.startsWith('p7:strict:p6-'+m+'-')))throw Error('Boundary census inventory mismatch.');
 return rows;
}
export function admitBoundaryResearchSource(id,{fresh,consent,parent,sha,collection,sourceMismatch}){
 const m=typeof id==='string'&&id.match(/^p7:strict:p6-(radial|organic|planned|linear)-\d{2}$/)?.[1];
 if(!fresh&&!m)throw Error('Frozen boundary recipe required.');
 const control=id==='p7:strict:p6-radial-16',historical=fresh?null:boundaryCorpus(m).find(r=>r.id===id);
 if(!fresh&&!historical&&!control)throw Error('Outside frozen boundary corpus.');
 if(consent!==true)return {refusal:{id,status:'permission-refused',authority:'none',delta:null,[collection]:[]}};
 const input=fresh?materializeFreshBoundaryCase(id,parent):materializeP7TournamentCase(id);
 const {project,context}=input,city=project.city,before=sha(project),lock=fresh?input:p7TournamentLock(id);
 if(fresh&&!context)return {refusal:{id,source:before,status:'selection-unavailable',reason:input.reason,authority:'none',delta:null,[collection]:[]}};
 if(before!==lock.source||historical&&historical.source!==before)throw Error(sourceMismatch);
 return {m,control,input,project,context,city,before};
}
