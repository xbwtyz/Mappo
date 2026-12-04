// Only called in owner-authorized engine lane 1, never ordinary Scout.
import {cpSync,mkdtempSync,mkdirSync,readFileSync,writeFileSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {spawnSync} from 'node:child_process';
import {mutants} from './royal-inquisition-mutants.mjs';
export function runSensitivity(save){
 const rows=[];
 for(const m of mutants){
  const row={id:m.id,probe:m.probe,path:m.path,status:'inconclusive'};
  let temp;
  try{
   temp=mkdtempSync(join(tmpdir(),'mappo-heresy-'));
   cpSync('src',join(temp,'src'),{recursive:true});
   writeFileSync(join(temp,'package.json'),'{"type":"module"}\n');
   mkdirSync(join(temp,'scripts/development'),{recursive:true});
   for(const file of ['royal-inquisition-witness.mjs','royal-inquisition-mutant-probe.mjs'])cpSync('scripts/development/'+file,join(temp,'scripts/development',file));
   const path=join(temp,m.path),original=readFileSync(path,'utf8');
   if(original.split(m.from).length!==2)throw Error('Mutation anchor missing or ambiguous');
   const run=()=>{
    const r=spawnSync(process.execPath,[join(temp,'scripts/development/royal-inquisition-mutant-probe.mjs'),m.probe],{cwd:temp,encoding:'utf8',timeout:12000,maxBuffer:256*1024,env:{PATH:process.env.PATH??'',HOME:temp}});
    return {exit:r.status,signal:r.signal,error:r.error?.message??null,output:(r.stdout??'').slice(-4000),stderr:(r.stderr??'').slice(-2000)};
   };
   row.baseline=run();
   if(row.baseline.exit!==0||!row.baseline.output.includes('MUTANT_PROBE_PASSED'))throw Error('Unmutated control failed');
   writeFileSync(path,original.replace(m.from,m.to));
   row.mutated=run();
   if(row.mutated.exit===20&&row.mutated.output.includes('MUTANT_PROBE_REJECTED'))row.status='detected-by-assertion';
   else if(row.mutated.exit===21&&row.mutated.output.includes('MUTANT_PROBE_REJECTED'))row.status='detected-by-engine-rejection';
   else if(row.mutated.exit===0&&row.mutated.output.includes('MUTANT_PROBE_PASSED'))row.status='survived';
   else row.reason='Unexpected process failure, not counted as detection';
  }catch(e){row.reason=String(e.message).slice(0,1000);}
  finally{if(temp)rmSync(temp,{recursive:true,force:true});rows.push(row);save(rows);}
 }
 return rows;
}
export const isDetected=r=>['detected-by-assertion','detected-by-engine-rejection'].includes(r.status);
