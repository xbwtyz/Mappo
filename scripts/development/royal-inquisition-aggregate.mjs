// Same-run coverage gate; missing, duplicate or incomplete lane evidence fails closed.
import {mkdir,readFile,writeFile,readdir,copyFile} from 'node:fs/promises';
import {join} from 'node:path';
import {plan,seedFor,presetFor} from './royal-inquisition-plan.mjs';
import {mutants} from './royal-inquisition-mutants.mjs';
import {urbanTrials} from './royal-inquisition-urban.mjs';
import {pointerTrials,pointerMutation} from './royal-inquisition-pointer-plan.mjs';
import {writeErrorAtlas} from './royal-inquisition-atlas.mjs';
import {multiplicationCases,multiplicationKey} from './royal-multiplication-plan.mjs';
import {multiplicationII,multiplicationIIKey} from './royal-multiplication-ii-plan.mjs';
import {NW_LIMITS} from '../../src/native/world-structure.js';
import {jurisdictionCohorts,jurisdictionKinds,jurisdictionKey,jurisdictionExpected} from './royal-jurisdiction-tournament.mjs';
const profile=process.env.MAPPO_INQUISITION_PROFILE,source=process.env.GITHUB_SHA,run=process.env.GITHUB_RUN_ID,attempt=process.env.GITHUB_RUN_ATTEMPT;
const p=plan(profile),dir='artifacts/royal-inquisition',root='inquisition-lanes';
if(!/^[a-f0-9]{40}$/.test(source??'')||!/^\d+$/.test(run??'')||attempt!=='1')throw Error('Exact hosted investigation required');
await mkdir(dir,{recursive:true});
const errors=[],engine={version:3,source,profile,plannedScenarios:p.count,randomStepsPerScenario:p.steps,chainStepsPerScenario:p.steps/2,cases:[],failures:[],refusals:[],work:[],sensitivity:[],urban:[],coverage:{reversible:{},chain:{},network:{},presets:{}},lanes:[]};
const browser={version:3,source,profile,plannedCases:p.browserCount*2,keyTrialsPerCase:p.keyTrials,cases:[],lanes:[]};
const fail=(label,message)=>errors.push({label,message}),seen=new Set(),equal=(a,b)=>JSON.stringify(a)===JSON.stringify(b),sum=(rows,key)=>rows.reduce((n,r)=>n+(r[key]??0),0);
for(const [kind,lanes] of [['engine',p.engine],['browser',p.browsers]]){
 for(const lane of lanes){
  const label=kind+'-'+lane.lane,folder=join(root,'inquisition-'+run+'-'+attempt+'-'+label),dest=kind==='engine'?engine:browser;
  let names=[];
  try{names=await readdir(folder);}catch{fail(label,'Artifact unavailable');continue;}
  try{
   const exit=(await readFile(join(folder,'exit-status.txt'),'utf8')).trim();
   if(exit!=='0')fail(label,'Process exit '+exit);
   const r=JSON.parse(await readFile(join(folder,kind+'-report.json'),'utf8'));
   if(r.source!==source||r.profile!==profile||r.lane!==lane.lane||!equal(r.assignedCases,lane.cases))throw Error('Report identity differs from plan');
   if(kind==='browser'&&r.engine!==lane.engine)throw Error('Browser identity differs from plan');
   if(!Array.isArray(r.cases))throw Error('Missing case records');
   const cases=new Set();
   for(const row of r.cases){
    if(!lane.cases.includes(row.case)||cases.has(row.case)||!['passed','failed'].includes(row.status))throw Error('Invalid or duplicate case');
    cases.add(row.case);
    if(kind==='engine'&&(row.seed!==seedFor(row.case)||row.preset!==presetFor(row.case)))throw Error('Case seed/preset differs from plan');
    if(kind==='browser'&&(row.engine!==lane.engine||row.seed!==42+row.case*7919))throw Error('Mounted case identity differs');
   }
   if(cases.size!==lane.cases.length||!r.summary)fail(label,'Incomplete cases or final summary');
   if(r.cases.some(x=>x.status!=='passed'))fail(label,'One or more cases failed');
   dest.cases.push(...r.cases);
   const info={lane:lane.lane,assigned:lane.cases,exit,completed:cases.size,summary:r.summary??null};
   if(kind==='engine'){
    try{info.progress=JSON.parse(await readFile(join(folder,'engine-progress.json'),'utf8'));}catch{}
    engine.failures.push(...r.failures);engine.refusals.push(...r.refusals);engine.work.push(...r.work);
    if(Array.isArray(r.urban)){const keys=new Set();for(const u of r.urban){const key=u.case+'|'+u.trial;if(!lane.cases.includes(u.case)||!urbanTrials.includes(u.trial)||keys.has(key)||u.seed!==seedFor(u.case)||u.preset!==presetFor(u.case))throw Error('Urban evidence identity mismatch');keys.add(key);engine.urban.push(u);}if(keys.size!==lane.cases.length*urbanTrials.length)fail(label,'Urban coverage incomplete');}else fail(label,'Urban evidence absent');
    if(lane.lane===1){
      if(Array.isArray(r.sensitivity))engine.sensitivity.push(...r.sensitivity);else fail(label,'Mutation evidence missing');
      if(profile==='deep'){
       try{
        const report=JSON.parse(await readFile(join(folder,'replication-trials.json'),'utf8')),sizes=[8,16,32,64,128,256,512,1024],cohorts=['decorative','disconnected'];
        const expected=cohorts.flatMap(c=>sizes.map(n=>c+':'+n));
        if(report.source!==source||!equal(report.sizes,sizes)||!Array.isArray(report.rows)||!equal(report.rows.map(x=>x.cohort+':'+x.count),expected))throw Error('Replication trial coverage differs from plan');
        for(const row of report.rows){
         if(row.offset!==250||!['accepted','resource-refusal'].includes(row.status)||!Number.isFinite(row.elapsedMs)||row.elapsedMs<0)throw Error('Invalid replication outcome');
         if(row.status==='accepted'&&(row.created!==row.count||row.work?.review?.success!==true||row.work?.apply?.success!==true))throw Error('Incomplete successful replication evidence');
         if(row.status==='resource-refusal'&&(row.count<=16||row.code!=='RESOURCE_EXHAUSTED'||!['fixture','review','apply'].includes(row.phase)))throw Error('Unexpected replication refusal');
        }
        engine.replication={planned:expected.length,observed:report.rows.length,accepted:report.rows.filter(x=>x.status==='accepted').length,resourceRefusals:report.rows.filter(x=>x.status==='resource-refusal').length,rows:report.rows};
        await copyFile(join(folder,'replication-trials.json'),join(dir,'replication-trials.json'));
       }catch(e){fail('engine replication',String(e.message));}
      }
     }
    else if(r.sensitivity!==undefined)fail(label,'Unexpected mutation lane');
    if(profile==='deep'&&lane.lane===2){
     try{
      const study=JSON.parse(await readFile(join(folder,'multiplication-study.json'),'utf8'));
      if(study.source!==source||!Array.isArray(study.rows)||!equal(study.rows.map(multiplicationKey),multiplicationCases.map(multiplicationKey)))throw Error('Multiplication case coverage differs');
      for(const row of study.rows){
       if(!['accepted','resource-refusal'].includes(row.status)||row.offset!==250||!row.review?.geometryCalls||!row.geometry?.scan||!row.geometry?.adaptive||!equal(row.geometry.scan.admission,row.geometry.adaptive.admission))throw Error('Invalid multiplication witness');
       if(row.status==='accepted'&&(row.work?.review?.success!==true||row.work?.apply?.success!==true))throw Error('Incomplete accepted transaction');
       if(row.status==='resource-refusal'&&(!['review','apply'].includes(row.phase)||row.work?.[row.phase]?.success!==false))throw Error('Unverified resource refusal');
      }
      engine.multiplication={planned:multiplicationCases.length,observed:study.rows.length,accepted:study.rows.filter(x=>x.status==='accepted').length,resourceRefusals:study.rows.filter(x=>x.status==='resource-refusal').length};
      await copyFile(join(folder,'multiplication-study.json'),join(dir,'multiplication-study.json'));
     }catch(e){fail('engine multiplication',String(e.message));}
    }
    if(profile==='deep'&&lane.lane===3){
     try{
      const study=JSON.parse(await readFile(join(folder,'multiplication-ii.json'),'utf8'));
      if(study.source!==source||!Array.isArray(study.rows)||!equal(study.rows.map(multiplicationIIKey),multiplicationII.map(multiplicationIIKey)))throw Error('Multiplication II case coverage differs');
      const allowed=['accepted','resource-refusal','semantic-refusal'];
      for(const row of study.rows){
       if(row.status!=='observed'||!allowed.includes(row.reference?.status)||!allowed.includes(row.indexed?.status)||!allowed.includes(row.reclaimed?.status)||!allowed.includes(row.crown?.status)||!allowed.includes(row.thousand?.status)||!allowed.includes(row.immortal?.status)||!allowed.includes(row.living?.status))throw Error('Invalid transaction outcome');
       for(const side of [row.reference,row.indexed,row.reclaimed,row.crown,row.thousand,row.immortal,row.living]){
        if(side.status==='accepted'&&(side.work?.review?.success!==true||side.work?.apply?.success!==true||!['passed','resource-refusal'].includes(side.oracle)||!['passed','undo-resource-refusal','redo-resource-refusal'].includes(side.history)))throw Error('Incomplete accepted outcome');
        if(side.status!=='accepted'&&(!['review','apply'].includes(side.phase)||side.work?.[side.phase]?.success!==false))throw Error('Incomplete refusal');
       }
       if(row.reference.status==='accepted'&&(row.indexed.status!=='accepted'||row.parity!=='exact'))throw Error('Reference acceptance regression');
       if(row.reference.status==='semantic-refusal'&&(row.indexed.status!=='semantic-refusal'||row.reference.code!==row.indexed.code||row.parity!=='same-refusal'))throw Error('Semantic refusal mismatch');
       if(row.indexed.status==='accepted'&&!(row.indexed.work.indexReview?.proofCalls>0&&row.indexed.work.indexApply?.calls>0))throw Error('Indexed proof coverage missing');
       if(row.reclaimed.status!==row.indexed.status||row.reclaimed.code!==row.indexed.code||!equal(row.reclaimed.work.review,row.indexed.work.review)||!equal(row.reclaimed.work.apply,row.indexed.work.apply))throw Error('History contender changed transaction admission');
       if(row.crown.status!==row.reclaimed.status||row.crown.code!==row.reclaimed.code||!equal(row.crown.work.review,row.reclaimed.work.review)||!equal(row.crown.work.apply,row.reclaimed.work.apply))throw Error('Canonical contender changed transaction admission');
       if(row.kind==='census'||row.kind==='capacity'&&[768,1024].includes(row.count)){
        const phases=row.crown.status==='accepted'||row.crown.phase==='apply'?['review','apply']:['review'];
        for(const phase of phases){
         const ledger=row.crown.accounting?.[phase],meter=row.crown.work?.[phase];
         if(!ledger||!meter||!Number.isSafeInteger(ledger.events)||ledger.events<1||!ledger.exclusiveByKind||!Object.values(ledger.exclusiveByKind).every(n=>Number.isSafeInteger(n)&&n>=0)||sum(Object.values(ledger.exclusiveByKind).map(n=>({n})),'n')!==ledger.observedWork||ledger.observedWork>meter.spent)throw Error('Census exclusive work evidence missing or inconsistent');
        }
       }
       if(row.crown.status==='accepted'&&(row.thousand.status!=='accepted'||row.crown.history==='passed'&&row.thousand.history!=='passed'))throw Error('Thousand regression');
       if(row.crown.status==='semantic-refusal'&&(row.thousand.status!=='semantic-refusal'||row.crown.code!==row.thousand.code)||row.crown.status==='resource-refusal'&&row.thousand.status==='semantic-refusal')throw Error('Thousand semantic refusal mismatch');
       if(row.immortal.status!==row.thousand.status||row.immortal.code!==row.thousand.code||!equal(row.immortal.work.review,row.thousand.work.review)||!equal(row.immortal.work.apply,row.thousand.work.apply))throw Error('Immortal changed transaction admission');
       if(row.living.status!==row.immortal.status||row.living.code!==row.immortal.code||!equal(row.living.work.review,row.immortal.work.review)||!equal(row.living.work.apply,row.immortal.work.apply))throw Error('Living changed transaction admission');
       if(row.living.status==='accepted'){
        if(row.living.oracle!=='passed'||row.immortal.history==='passed'&&row.living.history!=='passed')throw Error('Living oracle or history regression');
        const directions=row.living.history==='passed'?['undo','redo']:row.living.history.startsWith('redo')?['undo','redo']:['undo'];
        for(const d of directions){
         const m=row.living.historyWork?.[d],success=row.living.history!==d+'-resource-refusal';
         if(!m||m.success!==success||m.direction!==d||m.limit!==4000000||!Number.isSafeInteger(m.spent)||m.spent>m.limit||!Array.isArray(m.scopes))throw Error('Living history meter evidence missing');
         if(success){
          const law=m.scopes.some(v=>v.kind==='live-base-law'),fallback=m.scopes.some(v=>v.kind==='expected-live'),bound=m.scopes.some(v=>v.kind==='allocation-encoding-bound');
          if(law&&fallback||!equal(m.scopes.map(v=>v.kind),['stored-expected','stored-target','expected-live-exact',...(bound?['allocation-encoding-bound']:[]),law?'live-base-law':'live-base',...(fallback?['expected-live']:[]),'target-law'])||m.scopes.some(v=>!v.success||(['expected-live-exact','allocation-encoding-bound'].includes(v.kind)?v.index!==null:v.index?.completed!==1)))throw Error('Living history proof coverage missing');
         }
        }
        if(row.kind==='capacity'&&[256,1024].includes(row.count)){
         const life=row.living.endurance;
         if(!life||!['passed','blocked-by-history','edit-resource-refusal'].includes(life.status))throw Error('Living endurance result absent');
         if(life.status==='blocked-by-history'){if(row.living.history==='passed')throw Error('Invalid Living endurance block');}
         else{
          const steps=row.count===256?['second-paste','undo-second','undo-first','redo-first','redo-second','save-open']:['repeat-undo','repeat-redo','save-open'];
          if(!equal(life.steps,[...steps,...(life.status==='passed'?['subsequent-edit']:[])])||!Number.isSafeInteger(life.saveBytes)||life.saveBytes<1)throw Error('Incomplete Living endurance witness');
         }
        }
       }
       if(row.immortal.status==='accepted'){
        if(row.immortal.oracle!=='passed'||row.thousand.history==='passed'&&row.immortal.history!=='passed')throw Error('Immortal oracle or history regression');
        const archive=row.immortal.archive;
        if(!archive||!Number.isSafeInteger(archive.committed?.bytes)||archive.committed.bytes<1||archive.committed.byteLimit!==16777216||archive.final?.bytes!==archive.committed.bytes||archive.committed.bytes>archive.committed.byteLimit)throw Error('Archive storage evidence invalid');
        for(const stage of ['before','committed','afterHistory'])if(!['heapUsed','rss','arrayBuffers'].every(k=>Number.isSafeInteger(archive.memory?.[stage]?.[k])&&archive.memory[stage][k]>=0))throw Error('Memory sample absent');
        const directions=row.immortal.history==='passed'?['undo','redo']:row.immortal.history.startsWith('redo')?['undo','redo']:['undo'];
        for(const d of directions){
         const m=row.immortal.historyWork?.[d],success=row.immortal.history!==d+'-resource-refusal';
         if(!m||m.success!==success||m.direction!==d||m.limit!==4000000||!Number.isSafeInteger(m.spent)||m.spent>m.limit||!Array.isArray(m.scopes))throw Error('Immortal history meter evidence missing');
         if(success){
          const law=m.scopes.some(v=>v.kind==='live-base-law'),fallback=m.scopes.some(v=>v.kind==='expected-live');
          if(law&&fallback||!equal(m.scopes.map(v=>v.kind),['stored-expected','stored-target','expected-live-exact',law?'live-base-law':'live-base',...(fallback?['expected-live']:[]),'target-law'])||m.scopes.some(v=>!v.success||(v.kind==='expected-live-exact'?v.index!==null:v.index?.completed!==1)))throw Error('Immortal history proof coverage missing');
         }
        }
        if(row.kind==='capacity'&&[256,1024].includes(row.count)){
         const life=row.immortal.endurance;
         if(!life||!['passed','blocked-by-history','edit-resource-refusal'].includes(life.status))throw Error('Endurance result absent');
         if(life.status==='blocked-by-history'){if(row.immortal.history==='passed')throw Error('Invalid endurance block');}
         else{
          const steps=row.count===256?['second-paste','undo-second','undo-first','redo-first','redo-second','save-open']:['repeat-undo','repeat-redo','save-open'];
          if(!equal(life.steps,[...steps,...(life.status==='passed'?['subsequent-edit']:[])])||!Number.isSafeInteger(life.saveBytes)||life.saveBytes<1)throw Error('Incomplete endurance witness');
         }
        }
       }
       if(row.thousand.status==='accepted'){
        if(row.thousand.oracle!=='passed')throw Error('Thousand independent oracle missing');
        if(row.count*2+row.background>=64&&!(row.thousand.work.sealReview===true&&row.thousand.work.sealApply===true))throw Error('Thousand seal coverage missing');
        const directions=row.thousand.history==='passed'?['undo','redo']:row.thousand.history.startsWith('redo')?['undo','redo']:['undo'];
        for(const d of directions){
         const m=row.thousand.historyWork?.[d],success=row.thousand.history!==d+'-resource-refusal';
         if(!m||m.success!==success||m.direction!==d||m.limit!==4000000||!Number.isSafeInteger(m.spent)||m.spent>m.limit||!Array.isArray(m.scopes))throw Error('Thousand history meter evidence missing');
         if(success){
          const law=m.scopes.some(v=>v.kind==='live-base-law'),fallback=m.scopes.some(v=>v.kind==='expected-live');
          if(law&&fallback||!equal(m.scopes.map(v=>v.kind),['stored-expected','stored-target','expected-live-exact',law?'live-base-law':'live-base',...(fallback?['expected-live']:[]),'target-law'])||m.scopes.some(v=>!v.success||(v.kind==='expected-live-exact'?v.index!==null:v.index?.completed!==1)))throw Error('Thousand history proof coverage missing');
         }
        }
       }
       if(row.kind==='census'||row.kind==='capacity'&&[768,1024].includes(row.count)){
        const phases=row.thousand.status==='accepted'||row.thousand.phase==='apply'?['review','apply']:['review'];
        for(const phase of phases){
         const ledger=row.thousand.accounting?.[phase],meter=row.thousand.work?.[phase];
         if(!ledger||!meter||!Number.isSafeInteger(ledger.events)||ledger.events<1||!ledger.exclusiveByKind||!Object.values(ledger.exclusiveByKind).every(n=>Number.isSafeInteger(n)&&n>=0)||sum(Object.values(ledger.exclusiveByKind).map(n=>({n})),'n')!==ledger.observedWork||ledger.observedWork>meter.spent)throw Error('Thousand exclusive work evidence missing or inconsistent');
        }
       }
       if(row.crown.status==='accepted'){
        if(row.reclaimed.history==='passed'&&row.crown.history!=='passed')throw Error('Canonical history regression');
        if(row.crown.oracle!==row.reclaimed.oracle)throw Error('Canonical oracle mismatch');
        const directions=row.crown.history==='passed'?['undo','redo']:row.crown.history.startsWith('redo')?['undo','redo']:['undo'];
        for(const d of directions){
         const m=row.crown.historyWork?.[d],success=row.crown.history!==d+'-resource-refusal';
         if(!m||m.success!==success||m.direction!==d||m.limit!==4000000||!Number.isSafeInteger(m.spent)||m.spent>m.limit||!Array.isArray(m.scopes))throw Error('Canonical history meter evidence missing');
         if(success){
          const fallback=m.scopes.some(v=>v.kind==='expected-live');
          if(!equal(m.scopes.map(v=>v.kind),['stored-expected','stored-target','live-base','expected-live-exact',...(fallback?['expected-live']:[]),'target-law'])||m.scopes.some(v=>!v.success||(v.kind==='expected-live-exact'?v.index!==null:v.index?.completed!==1)))throw Error('Canonical history proof coverage missing');
         }
        }
       }
       if(row.reclaimed.status==='accepted'){
        if(row.indexed.history==='passed'&&row.reclaimed.history!=='passed')throw Error('History regression');
        const directions=row.reclaimed.history==='passed'?['undo','redo']:row.reclaimed.history.startsWith('redo')?['undo','redo']:['undo'];
        for(const d of directions){
         const m=row.reclaimed.historyWork?.[d],success=row.reclaimed.history!==d+'-resource-refusal';
         if(!m||m.success!==success||m.direction!==d||m.limit!==4000000||!Number.isSafeInteger(m.spent)||m.spent>m.limit||!Array.isArray(m.scopes))throw Error('History meter evidence missing');
         if(success&&(m.scopes.length!==5||m.scopes.some(v=>!v.success||v.index?.completed!==1)))throw Error('Fresh history validation coverage missing');
        }
       }
      }
      engine.multiplicationII={planned:multiplicationII.length,observed:study.rows.length,referenceAccepted:study.rows.filter(r=>r.reference.status==='accepted').length,indexedAccepted:study.rows.filter(r=>r.indexed.status==='accepted').length,exact:study.rows.filter(r=>r.parity==='exact').length,indexedOnly:study.rows.filter(r=>r.parity==='indexed-only').length,historyRefusals:study.rows.filter(r=>r.indexed.status==='accepted'&&r.indexed.history!=='passed').length,oracleRefusals:study.rows.filter(r=>r.indexed.status==='accepted'&&r.indexed.oracle!=='passed').length,historyReclaimed:study.rows.filter(r=>r.historyParity==='reclaimed').length,historyRemaining:study.rows.filter(r=>r.historyParity==='remaining-refusal').length,historyPassed:study.rows.filter(r=>r.reclaimed.status==='accepted'&&r.reclaimed.history==='passed').length};
      engine.multiplicationIV={planned:multiplicationII.length,observed:study.rows.length,historyReclaimed:study.rows.filter(r=>r.crownParity==='reclaimed').length,historyRemaining:study.rows.filter(r=>r.crownParity==='remaining-refusal').length,historyPassed:study.rows.filter(r=>r.crown.status==='accepted'&&r.crown.history==='passed').length,exactReplayDirections:study.rows.flatMap(r=>Object.values(r.crown.historyWork??{})).filter(m=>m.success&&m.scopes.some(v=>v.kind==='expected-live-exact')&&!m.scopes.some(v=>v.kind==='expected-live')).length};
      const census=study.rows.filter(r=>r.kind==='census'||r.kind==='capacity'&&[768,1024].includes(r.count));
      engine.census={planned:18,observed:census.length,cohorts:Object.fromEntries(['decorative','disconnected'].map(cohort=>{
       const rows=census.filter(r=>r.cohort===cohort),max=predicate=>Math.max(0,...rows.filter(predicate).map(r=>r.count));
       return [cohort,{largestAccepted:max(r=>r.crown.status==='accepted'),largestReversible:max(r=>r.crown.history==='passed'),rows:rows.map(r=>({count:r.count,status:r.crown.status,phase:r.crown.phase??null,history:r.crown.history??null,review:r.crown.work.review?.spent??null,apply:r.crown.work.apply?.spent??null,undo:r.crown.historyWork?.undo?.spent??null,redo:r.crown.historyWork?.redo?.spent??null,accounting:r.crown.accounting}))}];
      }))};
      if(engine.census.observed!==engine.census.planned)throw Error('Census coverage incomplete');
      engine.thousand={planned:multiplicationII.length,observed:study.rows.length,accepted:study.rows.filter(r=>r.thousand.status==='accepted').length,reversible:study.rows.filter(r=>r.thousand.history==='passed').length,historyRefusals:study.rows.filter(r=>r.thousand.status==='accepted'&&r.thousand.history!=='passed').length,historyReclaimed:study.rows.filter(r=>r.thousandParity==='history-reclaimed').length,newReversible:study.rows.filter(r=>r.thousandParity==='new-reversible').length,sealPairs:study.rows.filter(r=>r.thousand.work?.sealReview&&r.thousand.work?.sealApply).length,liveLawDirections:study.rows.flatMap(r=>Object.values(r.thousand.historyWork??{})).filter(m=>m.success&&m.scopes.some(v=>v.kind==='live-base-law')).length,cohorts:Object.fromEntries(['decorative','disconnected'].map(cohort=>{
       const rows=census.filter(r=>r.cohort===cohort),max=predicate=>Math.max(0,...rows.filter(predicate).map(r=>r.count));
       return [cohort,{largestAccepted:max(r=>r.thousand.status==='accepted'),largestReversible:max(r=>r.thousand.history==='passed'),rows:rows.map(r=>({count:r.count,status:r.thousand.status,phase:r.thousand.phase??null,history:r.thousand.history??null,review:r.thousand.work.review?.spent??null,apply:r.thousand.work.apply?.spent??null,undo:r.thousand.historyWork?.undo?.spent??null,redo:r.thousand.historyWork?.redo?.spent??null,accounting:r.thousand.accounting}))}];
      }))};
      engine.immortal={planned:multiplicationII.length,observed:study.rows.length,accepted:study.rows.filter(r=>r.immortal.status==='accepted').length,reversible:study.rows.filter(r=>r.immortal.history==='passed').length,historyReclaimed:study.rows.filter(r=>r.immortalParity==='reclaimed').length,historyRemaining:study.rows.filter(r=>r.immortalParity==='remaining-refusal').length,largestHistoryBytes:Math.max(0,...study.rows.map(r=>r.immortal.archive?.committed?.bytes??0)),endurance:study.rows.filter(r=>r.immortal.endurance).map(r=>({key:multiplicationIIKey(r),...r.immortal.endurance})),cohorts:Object.fromEntries(['decorative','disconnected'].map(cohort=>{
       const rows=census.filter(r=>r.cohort===cohort),max=predicate=>Math.max(0,...rows.filter(predicate).map(r=>r.count));
       return [cohort,{largestAccepted:max(r=>r.immortal.status==='accepted'),largestReversible:max(r=>r.immortal.history==='passed'),rows:rows.map(r=>({count:r.count,status:r.immortal.status,history:r.immortal.history??null,undo:r.immortal.historyWork?.undo?.spent??null,redo:r.immortal.historyWork?.redo?.spent??null,undoExact:r.immortal.historyWork?.undo?.scopes.find(s=>s.kind==='expected-live-exact')?.work??null,redoExact:r.immortal.historyWork?.redo?.scopes.find(s=>s.kind==='expected-live-exact')?.work??null,archive:r.immortal.archive??null}))}];
      }))};
      engine.living={planned:multiplicationII.length,observed:study.rows.length,accepted:study.rows.filter(r=>r.living.status==='accepted').length,reversible:study.rows.filter(r=>r.living.history==='passed').length,historyReclaimed:study.rows.filter(r=>r.livingParity==='reclaimed').length,historyRemaining:study.rows.filter(r=>r.livingParity==='remaining-refusal').length,allocationBoundDirections:study.rows.flatMap(r=>Object.values(r.living.historyWork??{})).filter(m=>m.success&&m.scopes.some(v=>v.kind==='allocation-encoding-bound')&&m.scopes.some(v=>v.kind==='live-base-law')).length,endurance:study.rows.filter(r=>r.living.endurance).map(r=>({key:multiplicationIIKey(r),...r.living.endurance})),cohorts:Object.fromEntries(['decorative','disconnected'].map(cohort=>{
       const rows=census.filter(r=>r.cohort===cohort),max=predicate=>Math.max(0,...rows.filter(predicate).map(r=>r.count));
       return [cohort,{largestAccepted:max(r=>r.living.status==='accepted'),largestReversible:max(r=>r.living.history==='passed'),rows:rows.map(r=>({count:r.count,status:r.living.status,history:r.living.history??null,undo:r.living.historyWork?.undo?.spent??null,redo:r.living.historyWork?.redo?.spent??null}))}];
      }))};
      await copyFile(join(folder,'multiplication-ii.json'),join(dir,'multiplication-ii.json'));
     }catch(e){fail('engine multiplication II',String(e.message));}
    }
    if(profile==='deep'&&lane.lane===4){
     try{
      const study=JSON.parse(await readFile(join(folder,'living-cities.json'),'utf8'));
      const expected=[128,256,512,1024,2048,4096].flatMap(population=>['move','copy'].flatMap(operation=>['reference','research','locality'].map(contender=>({population,operation,contender}))));
      if(study.source!==source||!Array.isArray(study.rows)||!equal(study.rows.map(({population,operation,contender})=>({population,operation,contender})),expected))throw Error('Living city coverage mismatch');
      const validTiming=(row,phases)=>{for(const phase of phases){const ms=row?.[phase+'Ms'];if(!Number.isFinite(ms)||ms<0)throw Error('Missing or invalid elapsed timing: '+phase);}};
      const validReplayTiming=replay=>validTiming(replay,replay.status==='passed'||replay.phase==='redo'?['undo','redo']:['undo']);
      const validDetail=row=>{for(const [phase,ledger] of Object.entries(row.accounting??{})){if(!ledger.detailByKind||typeof ledger.detailByKind!=='object')throw Error('Missing cost census');for(const [kind,v] of Object.entries(ledger.detailByKind)){if(!kind||!Number.isSafeInteger(v.calls)||v.calls<1||!Number.isSafeInteger(v.failed)||v.failed<0||v.failed>v.calls||!Number.isSafeInteger(v.work)||v.work<0||v.work>row.work?.[phase]?.spent||!Number.isFinite(v.elapsedMs)||v.elapsedMs<0)throw Error('Invalid cost census: '+kind);}}};
      const validRowTiming=row=>{const phases=['fixture','open','review','apply'];validTiming(row,phases.slice(0,phases.indexOf(row.phase)+1));if(row.status==='accepted')validTiming(row,['oracle']);};
      if(study.timing?.version!==1||study.timing.unit!=='ms'||study.timing.clock!=='performance.now'||study.timing.scope!=='synchronous-engine-call'||study.timing.reviewApply!=='ledger-instrumented')throw Error('Living Cities timing metadata missing');
      for(const row of study.rows){
       validRowTiming(row);validDetail(row);
       if(!['accepted','resource-refusal'].includes(row.status)||!['fixture','open','review','apply'].includes(row.phase))throw Error('Invalid Living city outcome');
       if(row.status==='accepted'&&(row.phase!=='apply'||row.work?.review?.success!==true||row.work?.apply?.success!==true||!['passed','resource-refusal'].includes(row.oracle)))throw Error('Incomplete Living city transaction');
       if(row.status==='resource-refusal'&&['review','apply'].includes(row.phase)&&row.work?.[row.phase]?.success!==false)throw Error('Living city atomic refusal evidence absent');
       if(row.contender==='locality'&&row.status==='accepted'&&(row.oracle!=='passed'||!(row.work.indexReview?.localCalls>0)||!(row.work.indexApply?.localCalls>0)))throw Error('Locality independent proof or oracle missing');
       if(row.accounting)for(const [phase,ledger] of Object.entries(row.accounting)){
        if(!row.work?.[phase]||!Number.isSafeInteger(ledger.observedWork)||ledger.observedWork<0||ledger.observedWork>row.work[phase].spent||Object.values(ledger.exclusiveByKind).some(n=>!Number.isSafeInteger(n)||n<0)||Object.values(ledger.exclusiveByKind).reduce((n,x)=>n+x,0)!==ledger.observedWork)throw Error('Invalid Living city ledger');
       }
      }
      for(const row of study.rows.filter(r=>r.contender==='locality')){
       const prior=study.rows.filter(r=>r.population===row.population&&r.operation===row.operation&&r.contender!=='locality');
       if(prior.some(r=>r.status==='accepted')&&(row.status!=='accepted'||row.parity!=='exact'))throw Error('Locality parity regression');
      }
      const enduranceRows=study.rows.filter(r=>r.contender==='locality'&&[1024,2048].includes(r.population)&&r.status==='accepted');
      for(const row of enduranceRows){
       const life=row.endurance;
       if(!life||!['passed','resource-refusal'].includes(life.replay?.status)||!['passed','resource-refusal'].includes(life.persistence?.status))throw Error('Living city endurance evidence missing');
       const replay=life.replay,p=life.persistence,local=life.localReplay;
       if(!local||!['passed','resource-refusal'].includes(local.status)||replay.status==='passed'&&local.status!=='passed')throw Error('History Locality evidence or parity missing');
       validReplayTiming(replay);validReplayTiming(local);
       const persistencePhases=['save','open','review','apply','oracle'];validTiming(p,p.status==='passed'?persistencePhases:persistencePhases.slice(0,persistencePhases.indexOf(p.phase)+1));
       if(local.status==='passed'&&(!equal(local.steps,['undo','redo'])||[local.undo,local.redo].some(w=>w?.success!==true||!w.scopes?.some(s=>s.index?.localCalls>0)||w.scopes.filter(s=>s.index).some(s=>!(s.index.localCalls>0)))))throw Error('History Locality replay proof missing');
       if(local.status==='resource-refusal'&&(!['undo','redo'].includes(local.phase)||local.refusalWork?.success!==false||!equal(local.steps,local.phase==='undo'?[]:['undo'])))throw Error('Invalid History Locality replay refusal');
       if(replay.status==='passed'&&(!equal(replay.steps,['undo','redo'])||replay.undo?.success!==true||replay.redo?.success!==true))throw Error('Incomplete Living city replay');
       if(replay.status==='resource-refusal'&&(!['undo','redo'].includes(replay.phase)||replay.refusalWork?.success!==false||!equal(replay.steps,replay.phase==='undo'?[]:['undo'])))throw Error('Invalid Living city replay refusal');
       if(p.status==='passed'&&(!equal(p.steps,['encode','open','subsequent-copy','oracle'])||p.editWork?.review?.success!==true||p.editWork?.apply?.success!==true))throw Error('Incomplete Living city persistence');
       if(p.status==='resource-refusal'&&!['save','open','review','apply','oracle'].includes(p.phase))throw Error('Invalid Living city persistence refusal');
      }
      engine.livingCities={timing:study.timing,planned:expected.length,observed:study.rows.length,accepted:study.rows.filter(r=>r.status==='accepted').length,localAccepted:study.rows.filter(r=>r.contender==='locality'&&r.status==='accepted').length,endurance:{planned:4,observed:enduranceRows.length,replayPassed:enduranceRows.filter(r=>r.endurance.replay.status==='passed').length,localReplayPassed:enduranceRows.filter(r=>r.endurance.localReplay.status==='passed').length,persistencePassed:enduranceRows.filter(r=>r.endurance.persistence.status==='passed').length},rows:study.rows};
      await copyFile(join(folder,'living-cities.json'),join(dir,'living-cities.json'));
      const connected=JSON.parse(await readFile(join(folder,'united-neighborhoods.json'),'utf8'));
      const connectedKeys=[1,4,16,32].flatMap(tiles=>['move','copy','split'].flatMap(operation=>(operation==='copy'?['reference','research','connected-locality','radius-25','radius-50','radius-100','radius-200']:operation==='split'?['reference','research','highway-grid','highway-proof-grid']:['reference','research']).map(contender=>({tiles,buildings:tiles*8,operation,contender}))));
      if(connected.source!==source||!Array.isArray(connected.rows)||!equal(connected.rows.map(({tiles,buildings,operation,contender})=>({tiles,buildings,operation,contender})),connectedKeys))throw Error('United Neighborhoods coverage mismatch');
      if(!equal(connected.timing,study.timing))throw Error('Connected timing metadata mismatch');
      for(const row of connected.rows){
       validRowTiming(row);validDetail(row);
       if(!['accepted','semantic-refusal','resource-refusal'].includes(row.status)||!['fixture','open','review','apply'].includes(row.phase))throw Error('Invalid neighborhood outcome');
       if(row.phase!=='fixture'&&(row.counts?.buildings!==row.buildings||row.counts?.accessPaths!==row.buildings))throw Error('Neighborhood population mismatch');
       if(row.status==='accepted'){
        if(row.phase!=='apply'||row.work?.review?.success!==true||row.work?.apply?.success!==true||!['passed','resource-refusal'].includes(row.oracle)||!['passed','resource-refusal'].includes(row.replay?.status))throw Error('Incomplete neighborhood proof');
        const replay=row.replay;validReplayTiming(replay);
        if(replay.status==='passed'&&(!equal(replay.steps,['undo','redo'])||replay.undo?.success!==true||replay.redo?.success!==true))throw Error('Incomplete neighborhood replay');
        if(replay.status==='resource-refusal'&&(!['undo','redo'].includes(replay.phase)||replay.refusalWork?.success!==false))throw Error('Invalid neighborhood replay refusal');
       }else if(['review','apply'].includes(row.phase)&&row.work?.[row.phase]?.success!==false)throw Error('Neighborhood atomic refusal evidence missing');
       if(row.contender!=='reference'&&row.radius===undefined){
        const prior=connected.rows.find(v=>v.tiles===row.tiles&&v.operation===row.operation&&v.contender==='reference');
        if(prior.status==='accepted'&&(row.status!=='accepted'||row.parity!=='exact'))throw Error('Neighborhood parity regression');
        if(prior.replay?.status==='passed'&&row.replay?.status!=='passed')throw Error('Neighborhood replay regression');
       }
       const highwayScope=row.accounting?.review?.detailByKind?.['research-relationship-grid'];
       const highwayApply=row.accounting?.apply?.detailByKind?.['research-relationship-grid'];
       if(row.contender!=='highway-proof-grid'&&highwayApply)throw Error('Highway grid candidate scope leaked into Apply');
       if(['highway-grid','highway-proof-grid'].includes(row.contender)){
        const prior=connected.rows.find(v=>v.tiles===row.tiles&&v.operation===row.operation&&v.contender==='research');
        if(row.contender==='highway-grid'&&['review','apply'].includes(row.phase)&&highwayScope?.calls!==1)throw Error('Highway grid scope evidence missing');
        if(row.contender==='highway-proof-grid'){
         const control=connected.rows.find(v=>v.tiles===row.tiles&&v.operation===row.operation&&v.contender==='highway-grid');
         if(['review','apply'].includes(row.phase)&&(!(highwayScope?.calls>=1)||highwayScope.calls>3))throw Error('Highway proof Review scope evidence missing');
         if(row.phase==='apply'&&(highwayScope?.calls!==3||highwayScope.failed!==0||row.work?.sealReview!==false))throw Error('Highway proof Review phase coverage missing');
         if(highwayApply&&(!(highwayApply.calls>=1)||highwayApply.calls>4))throw Error('Invalid Highway proof Apply scope count');
         if(row.status==='accepted'&&(highwayApply?.calls!==4||highwayApply.failed!==0||row.work?.sealApply!==false))throw Error('Highway proof Apply phase coverage missing');
         if(control.status==='accepted'&&(row.status!=='accepted'||row.highwayParity!=='exact'))throw Error('Highway proof grid parity regression');
         if(control.replay?.status==='passed'&&row.replay?.status!=='passed')throw Error('Highway proof grid replay regression');
         if(control.status==='semantic-refusal'&&row.status!=='resource-refusal'&&(row.status!==control.status||row.code!==control.code||row.highwayParity!=='semantic'))throw Error('Highway proof grid semantic parity regression');
        }
        if(prior.status==='accepted'&&(row.status!=='accepted'||row.researchParity!=='exact'))throw Error('Highway grid parity regression');
        if(prior.replay?.status==='passed'&&row.replay?.status!=='passed')throw Error('Highway grid replay regression');
        if(prior.status==='semantic-refusal'&&row.status!=='resource-refusal'&&(row.status!==prior.status||row.code!==prior.code||row.researchParity!=='semantic'))throw Error('Highway grid semantic parity regression');
        if(row.status==='accepted'&&row.oracle!=='passed')throw Error('Highway grid independent oracle missing');
       }else if(highwayScope)throw Error('Unexpected Highway grid scope');
       const scope=row.accounting?.review?.detailByKind?.['research-route-bounds'];
       if(row.contender==='connected-locality'){
        const prior=connected.rows.find(v=>v.tiles===row.tiles&&v.operation===row.operation&&v.contender==='research');
        if(['review','apply'].includes(row.phase)&&scope?.calls!==1)throw Error('Connected Locality scope evidence missing');
        if(row.accounting?.apply?.detailByKind?.['research-route-bounds'])throw Error('Candidate research leaked into Apply');
        if(prior.status==='accepted'&&(row.status!=='accepted'||row.researchParity!=='exact'))throw Error('Connected Locality parity regression');
        if(prior.replay?.status==='passed'&&row.replay?.status!=='passed')throw Error('Connected Locality replay regression');
        if(prior.status==='semantic-refusal'&&row.status!=='resource-refusal'&&(row.status!==prior.status||row.code!==prior.code||row.researchParity!=='semantic'))throw Error('Connected Locality semantic parity regression');
        if(row.status==='accepted'&&row.oracle!=='passed')throw Error('Connected Locality independent oracle missing');
       }else if(row.contender.startsWith('radius-')){
        if(row.radius!==Number(row.contender.slice(7))||![25,50,100,200].includes(row.radius))throw Error('Invalid radius contender');
        if(['review','apply'].includes(row.phase)&&scope?.calls!==1)throw Error('Radius scope evidence missing');
        if(row.accounting?.apply?.detailByKind?.['research-route-bounds'])throw Error('Candidate filtering leaked into Apply');
        if(row.status==='accepted'&&(row.oracle!=='passed'||!Number.isFinite(row.serviceDistance)||row.serviceDistance>row.radius||typeof row.providerId!=='string'))throw Error('Radius acceptance proof missing');
        if(!['fixture','open'].includes(row.phase)){
         const control=connected.rows.find(v=>v.tiles===row.tiles&&v.operation===row.operation&&v.contender==='connected-locality');
         if(row.controlStatus!==control.status||!(control.status==='accepted'?(row.status==='accepted'?['exact','changed-result']:['lost-accepted-control']):(row.status==='accepted'?['new-acceptance']:['both-refused'])).includes(row.controlComparison))throw Error('Missing radius control comparison');
        }
       }else if(scope)throw Error('Unexpected Connected Locality scope');
      }
      const refusalCopy=connected.rows.find(r=>r.buildings===256&&r.operation==='copy'&&r.contender==='research');
      if(!(refusalCopy?.accounting?.review?.detailByKind?.['replication-route']?.calls>0)||!(refusalCopy?.accounting?.review?.detailByKind?.['replication-provider']?.calls>0))throw Error('Functional replication route census missing');
      const split=connected.rows.find(r=>r.buildings===128&&r.operation==='split'&&r.contender==='research');
      if(!(split?.accounting?.review?.detailByKind?.['relationship-building-obstruction']?.calls>0)||!(split?.accounting?.review?.detailByKind?.['relationship-road-obstruction']?.calls>0))throw Error('Relationship obstruction census missing');
      engine.unitedNeighborhoods={timing:connected.timing,planned:connectedKeys.length,observed:connected.rows.length,accepted:connected.rows.filter(r=>r.status==='accepted').length,oraclePassed:connected.rows.filter(r=>r.oracle==='passed').length,reversible:connected.rows.filter(r=>r.replay?.status==='passed').length,rows:connected.rows};
      await copyFile(join(folder,'united-neighborhoods.json'),join(dir,'united-neighborhoods.json'));
      const treasury=JSON.parse(await readFile(join(folder,'royal-treasury.json'),'utf8'));
      const treasuryKeys=[16,32].flatMap(tiles=>Object.entries({move:['research'],copy:['research','connected-locality','radius-100'],split:['research','highway-proof-grid']}).flatMap(([operation,cs])=>cs.map(contender=>({tiles,buildings:tiles*8,operation,contender,budgetFactor:2}))));
      if(treasury.source!==source||!equal(treasury.timing,connected.timing)||!Array.isArray(treasury.rows)||!equal(treasury.rows.map(({tiles,buildings,operation,contender,budgetFactor})=>({tiles,buildings,operation,contender,budgetFactor})),treasuryKeys))throw Error('Treasury coverage mismatch');
      for(const row of treasury.rows){
       validRowTiming(row);validDetail(row);
       const control=connected.rows.find(v=>v.tiles===row.tiles&&v.operation===row.operation&&v.contender===row.contender);
       if(row.controlStatus!==control.status||row.radius!==control.radius||!equal(row.counts,control.counts))throw Error('Treasury control mismatch');
       if(!['accepted','semantic-refusal','resource-refusal'].includes(row.status)||!['fixture','open','review','apply'].includes(row.phase))throw Error('Invalid Treasury outcome');
       for(const [phase,limit] of [['review',4000000],['apply',8000000]]){const w=row.work?.[phase];if(w&&(!Number.isSafeInteger(w.spent)||w.limit!==limit||w.spent<0||w.spent>limit||w.remaining!==limit-w.spent))throw Error('Treasury meter mismatch');}
       if(['review','apply'].includes(row.phase)&&row.work?.review?.limit!==4000000)throw Error('Treasury Review allowance missing');
       if(row.phase==='apply'&&row.work?.apply?.limit!==8000000)throw Error('Treasury Apply allowance missing');
       if(row.status==='accepted'){
        if(row.phase!=='apply'||row.work?.review?.success!==true||row.work?.apply?.success!==true||!['passed','resource-refusal'].includes(row.oracle)||!['passed','resource-refusal'].includes(row.replay?.status))throw Error('Incomplete Treasury acceptance');
        validReplayTiming(row.replay);for(const w of [row.replay.undo,row.replay.redo,row.replay.refusalWork].filter(Boolean))if(w.limit!==8000000)throw Error('Treasury history allowance mismatch');
        if(row.replay.status==='passed'&&(!equal(row.replay.steps,['undo','redo'])||row.replay.undo?.success!==true||row.replay.redo?.success!==true))throw Error('Treasury replay proof missing');
        if(row.replay.status==='resource-refusal'&&row.replay.refusalWork?.success!==false)throw Error('Treasury replay refusal proof missing');
       }else if(['review','apply'].includes(row.phase)&&row.work?.[row.phase]?.success!==false)throw Error('Treasury atomic refusal missing');
       if(control.status==='accepted'&&(row.status!=='accepted'||row.controlComparison!=='exact'))throw Error('Treasury admission or parity regression');
       if(control.replay?.status==='passed'&&row.replay?.status!=='passed')throw Error('Treasury replay regression');
       const expected=control.status==='accepted'?'exact':row.status==='accepted'?'new-acceptance':'both-refused';if(row.controlComparison!==expected)throw Error('Treasury outcome comparison missing');
      }
      engine.treasury={planned:treasuryKeys.length,observed:treasury.rows.length,rows:treasury.rows};
      await copyFile(join(folder,'royal-treasury.json'),join(dir,'royal-treasury.json'));
      const united=JSON.parse(await readFile(join(folder,'united-kingdom.json'),'utf8'));
      const unitedSizes=[16,32,64,128],unitedContenders={move:['reference','research'],copy:['reference','research','radius-100'],split:['reference','research','highway-proof-grid'],'connector-split':['reference','highway-proof-grid']};
      const unitedKeys=unitedSizes.flatMap(tiles=>Object.entries(unitedContenders).filter(([operation])=>tiles!==128||operation==='move').flatMap(([operation,cs])=>cs.map(contender=>({tiles,buildings:tiles*8,operation,contender}))));
      if(united.source!==source||!equal(united.timing,connected.timing)||!Array.isArray(united.rows)||!equal(united.rows.map(({tiles,buildings,operation,contender})=>({tiles,buildings,operation,contender})),unitedKeys))throw Error('United Kingdom coverage mismatch');
      if(!Array.isArray(united.preparation)||!equal(united.preparation.map(v=>v.tiles),unitedSizes))throw Error('United Kingdom fixture coverage mismatch');
      const validNetwork=(v,buildings)=>v&&v.components===1&&v.buildings===buildings&&v.servedBuildings===buildings&&v.accessPaths===buildings&&v.reachableJunctions===v.junctions&&Number.isSafeInteger(v.junctions)&&v.junctions>0&&Number.isSafeInteger(v.roads)&&v.roads>=v.junctions-1;
      for(const p of united.preparation){
       validTiming(p,['fixture']);
       if(p.buildings!==p.tiles*8||!['prepared','resource-refusal'].includes(p.status))throw Error('United Kingdom fixture result mismatch');
       if(p.status==='prepared'&&(!validNetwork(p.counts,p.buildings)||p.counts.entities!==p.tiles*32-1||p.counts.junctions!==p.tiles*3||p.counts.roads!==p.tiles*3-1))throw Error('United Kingdom fixture network proof missing');
       if(p.status==='resource-refusal'&&p.code!=='RESOURCE_EXHAUSTED')throw Error('United Kingdom fixture refusal mismatch');
      }
      for(const row of united.rows){
       validRowTiming(row);validDetail(row);
       const p=united.preparation.find(v=>v.tiles===row.tiles);
       if(row.connected!==true||row.fixtureMs!==p.fixtureMs||!['accepted','semantic-refusal','resource-refusal'].includes(row.status)||!['fixture','open','review','apply'].includes(row.phase))throw Error('Invalid United Kingdom outcome');
       if(p.status==='resource-refusal'&&(row.phase!=='fixture'||row.status!=='resource-refusal'||row.code!=='RESOURCE_EXHAUSTED'))throw Error('United Kingdom fixture refusal lost');
       if(p.status==='prepared'&&(row.phase==='fixture'||!equal(row.counts,p.counts)))throw Error('United Kingdom fixture identity mismatch');
       if(row.work?.review&&row.work.review.limit!==2000000||row.work?.apply&&row.work.apply.limit!==4000000)throw Error('United Kingdom allowance changed');
       if(row.status==='accepted'){
        if(row.phase!=='apply'||row.work?.review?.success!==true||row.work?.apply?.success!==true||!['passed','resource-refusal'].includes(row.oracle)||!['passed','resource-refusal'].includes(row.replay?.status))throw Error('Incomplete United Kingdom acceptance');
        if(!validNetwork(row.network,row.buildings+(row.operation==='copy'?1:0)))throw Error('United Kingdom committed connectivity proof missing');
        const delta=row.operation.includes('split')?1:0;
        if(row.network.roads!==p.counts.roads+delta||row.network.junctions!==p.counts.junctions+delta)throw Error('United Kingdom topology delta mismatch');
        validReplayTiming(row.replay);
        if(row.replay.status==='passed'&&(!equal(row.replay.steps,['undo','redo'])||row.replay.undo?.success!==true||row.replay.redo?.success!==true))throw Error('United Kingdom exact replay missing');
        if(row.replay.status==='resource-refusal'&&(!['undo','redo'].includes(row.replay.phase)||row.replay.refusalWork?.success!==false))throw Error('United Kingdom replay refusal proof missing');
       }else if(['review','apply'].includes(row.phase)&&row.work?.[row.phase]?.success!==false)throw Error('United Kingdom atomic refusal evidence missing');
       const prior=c=>united.rows.find(v=>v.tiles===row.tiles&&v.operation===row.operation&&v.contender===c);
       const parity=(control,key)=>{
        if(!control)return;
        if(control.status==='accepted'&&(row.status!=='accepted'||row[key]!=='exact'))throw Error('United Kingdom parity regression');
        if(control.replay?.status==='passed'&&row.replay?.status!=='passed')throw Error('United Kingdom replay regression');
        if(control.status==='semantic-refusal'&&row.status!=='resource-refusal'&&(row.status!==control.status||row.code!==control.code||row[key]!=='semantic'))throw Error('United Kingdom semantic parity regression');
       };
       if(row.contender==='radius-100'){
        const control=prior('research');
        if(row.radius!==100||row.controlStatus!==control.status||!(control.status==='accepted'?(row.status==='accepted'?['exact','changed-result']:['lost-accepted-control']):(row.status==='accepted'?['new-acceptance']:['both-refused'])).includes(row.controlComparison))throw Error('United Kingdom radius comparison missing');
        if(row.status==='accepted'&&(!Number.isFinite(row.serviceDistance)||row.serviceDistance>100))throw Error('United Kingdom radius exceeded');
       }else if(row.contender!=='reference'){parity(prior('reference'),'parity');if(row.contender==='highway-proof-grid')parity(prior('research'),'researchParity');}
       const grid=row.accounting?.review?.detailByKind?.['research-relationship-grid'],applyGrid=row.accounting?.apply?.detailByKind?.['research-relationship-grid'];
       if(row.contender==='highway-proof-grid'){
        if(['review','apply'].includes(row.phase)&&(!(grid?.calls>=1)||grid.calls>3))throw Error('United Kingdom proof scope missing');
        if(row.phase==='apply'&&(grid?.calls!==3||grid.failed!==0||row.work?.sealReview!==false))throw Error('United Kingdom Review proof incomplete');
        if(row.status==='accepted'&&(applyGrid?.calls!==4||applyGrid.failed!==0||row.work?.sealApply!==false))throw Error('United Kingdom Apply proof incomplete');
       }else if(grid||applyGrid)throw Error('Unexpected United Kingdom proof-grid scope');
      }
      engine.unitedKingdom={planned:unitedKeys.length,observed:united.rows.length,accepted:united.rows.filter(r=>r.status==='accepted').length,oraclePassed:united.rows.filter(r=>r.oracle==='passed').length,reversible:united.rows.filter(r=>r.replay?.status==='passed').length,preparation:united.preparation,rows:united.rows};
      await copyFile(join(folder,'united-kingdom.json'),join(dir,'united-kingdom.json'));
      const gatehouse=JSON.parse(await readFile(join(folder,'royal-gatehouse.json'),'utf8'));
      const gatehouseKeys=[16,32,64,128].flatMap(tiles=>['encode','decode'].flatMap(phase=>['scan','grid'].map(contender=>({tiles,buildings:tiles*8,phase,contender}))));
      if(gatehouse.source!==source||!equal(gatehouse.timing,connected.timing)||!Array.isArray(gatehouse.rows)||!equal(gatehouse.rows.map(({tiles,buildings,phase,contender})=>({tiles,buildings,phase,contender})),gatehouseKeys))throw Error('Royal Gatehouse coverage mismatch');
      if(!Array.isArray(gatehouse.preparation)||!equal(gatehouse.preparation.map(v=>v.tiles),[16,32,64,128]))throw Error('Royal Gatehouse fixture coverage mismatch');
      for(const p of gatehouse.preparation){
       validTiming(p,['fixture']);if(p.buildings!==p.tiles*8||!validNetwork(p.counts,p.buildings)||p.counts.entities!==p.tiles*32-1||p.counts.roads!==p.tiles*3-1||p.counts.junctions!==p.tiles*3)throw Error('Royal Gatehouse fixture proof missing');
      }
      for(const row of gatehouse.rows){
       const find=(phase,contender)=>gatehouse.rows.find(r=>r.tiles===row.tiles&&r.phase===phase&&r.contender===contender);
       const scanEncode=find('encode','scan'),gridEncode=find('encode','grid'),sourceRow=scanEncode.status==='accepted'?scanEncode:gridEncode.status==='accepted'?gridEncode:null;
       if(row.status==='blocked'){
        if(row.phase!=='decode'||sourceRow||row.reason!=='no-encoded-archive'||row.work!==undefined)throw Error('Invalid Royal Gatehouse blocked outcome');
        continue;
       }
       if(!['accepted','resource-refusal'].includes(row.status))throw Error('Invalid Royal Gatehouse outcome');
       validTiming(row,['admission']);
       const w=row.work;if(w?.limit!==6000000||!Number.isSafeInteger(w.spent)||w.spent<0||w.spent>w.limit||w.remaining!==w.limit-w.spent)throw Error('Royal Gatehouse work evidence invalid');
       if(row.status==='resource-refusal'&&row.code!=='RESOURCE_EXHAUSTED')throw Error('Royal Gatehouse refusal invalid');
       if(row.phase==='decode'||row.status==='accepted'){
        if(!Number.isSafeInteger(row.bytes)||row.bytes<=0||! /^[a-f0-9]{64}$/.test(row.sha256??''))throw Error('Royal Gatehouse archive evidence missing');
       }
       if(row.phase==='decode'){
        if(!sourceRow||row.encodedBy!==sourceRow.contender||row.bytes!==sourceRow.bytes||row.sha256!==sourceRow.sha256)throw Error('Royal Gatehouse decoder input mismatch');
        if(row.status==='accepted'&&(row.sourceParity!=='exact'||!equal(row.network,gatehouse.preparation.find(p=>p.tiles===row.tiles).counts)))throw Error('Royal Gatehouse decoded source proof missing');
       }
       if(row.contender==='grid'){
        const scan=find(row.phase,'scan');
        if(scan.status==='accepted'&&(row.status!=='accepted'||row.parity!=='exact'||row.sha256!==scan.sha256||row.bytes!==scan.bytes))throw Error('Royal Gatehouse scan parity regression');
       }
      }
      engine.gatehouse={planned:gatehouseKeys.length,observed:gatehouse.rows.length,accepted:gatehouse.rows.filter(r=>r.status==='accepted').length,preparation:gatehouse.preparation,rows:gatehouse.rows};
      await copyFile(join(folder,'royal-gatehouse.json'),join(dir,'royal-gatehouse.json'));
      const live=JSON.parse(await readFile(join(folder,'royal-live-gatehouse.json'),'utf8'));
      const liveKeys=[16,32,64,128].flatMap(tiles=>['reference','live-grid'].map(contender=>({tiles,buildings:tiles*8,contender})));
      if(live.source!==source||!equal(live.timing,connected.timing)||!Array.isArray(live.rows)||!equal(live.rows.map(({tiles,buildings,contender})=>({tiles,buildings,contender})),liveKeys))throw Error('Live Gatehouse coverage mismatch');
      for(const row of live.rows){
       const archive=gatehouse.rows.filter(r=>r.tiles===row.tiles),encoded=archive.find(r=>r.phase==='encode'&&r.status==='accepted'),decoded=archive.find(r=>r.phase==='decode'&&r.status==='accepted'),p=gatehouse.preparation.find(v=>v.tiles===row.tiles);
       if(!Array.isArray(row.steps))throw Error('Live Gatehouse steps missing');
       if(!encoded||!decoded){if(row.status!=='blocked'||row.steps.length||row.reason!==(encoded?'no-decoded-archive':'no-encoded-archive'))throw Error('Live Gatehouse blocked outcome mismatch');continue;}
       if(row.bytes!==encoded.bytes||row.sha256!==encoded.sha256||!['accepted','resource-refusal'].includes(row.status))throw Error('Live Gatehouse archive identity mismatch');
       const phases=['open','save','reopen'],at=phases.indexOf(row.phase);
       if(at<0)throw Error('Live Gatehouse phase invalid');
       validTiming(row,phases.slice(0,at+1));
       if(row.status==='accepted'){
        if(at!==2||!equal(row.steps,phases)||row.exactRoundTrip!==true)throw Error('Live Gatehouse exact replay missing');
       }else if(!equal(row.steps,phases.slice(0,at))||row.code!=='RESOURCE_EXHAUSTED'||row.atomic!==true)throw Error('Live Gatehouse atomic refusal missing');
       const bounded=v=>Number.isSafeInteger(v)&&v>0&&v<=6000000;
       if(row.steps.includes('open')){
        if(!bounded(row.adoptionWork)||!equal(row.network,p.counts)||row.renderPlan?.roads!==p.counts.roads||row.renderPlan?.paths!==p.counts.accessPaths||row.renderPlan?.junctions!==p.counts.junctions||row.renderPlan?.areas!==p.counts.entities-p.counts.roads-p.counts.accessPaths-p.counts.junctions)throw Error('Live Gatehouse adoption proof missing');
       }
       if(row.steps.includes('save')&&row.savedSha256!==row.sha256)throw Error('Live Gatehouse archive replay changed');
       if(row.steps.includes('reopen')&&!bounded(row.reopenWork))throw Error('Live Gatehouse readoption evidence missing');
       if(row.contender==='live-grid'){
        const control=live.rows.find(v=>v.tiles===row.tiles&&v.contender==='reference');
        if(control.status==='accepted'&&(row.status!=='accepted'||row.parity!=='exact'))throw Error('Live Gatehouse reference parity regression');
        if(control.steps.includes('open')&&!row.steps.includes('open'))throw Error('Live Gatehouse open regression');
       }
      }
      engine.liveGatehouse={planned:liveKeys.length,observed:live.rows.length,opened:live.rows.filter(r=>r.steps.includes('open')).length,accepted:live.rows.filter(r=>r.status==='accepted').length,rows:live.rows};
      await copyFile(join(folder,'royal-live-gatehouse.json'),join(dir,'royal-live-gatehouse.json'));
      const march=JSON.parse(await readFile(join(folder,'royal-march.json'),'utf8'));
      const marchStudy={move:['research','movement-bounds','movement-candidate-grid','movement-proof-grid','movement-discovery-bounds','movement-discovery-grid','movement-combined','movement-seal-bounds','movement-seal-grid','movement-vanguard-bounds','movement-vanguard-grid','movement-vanguard-grid-8','movement-vanguard-grid-32'],copy:['radius-100','radius-100-seal','radius-100-seal-history'],split:['highway-proof-grid','highway-grid-seal','highway-grid-seal-history'],'connector-split':['highway-proof-grid','highway-grid-seal','highway-grid-seal-history']};
      const marchKeys=[16,32,64,128].flatMap(tiles=>Object.entries(marchStudy).flatMap(([operation,cs])=>cs.map(contender=>({tiles,buildings:tiles*8,operation,contender}))));
      if(march.source!==source||!equal(march.timing,connected.timing)||!Array.isArray(march.rows)||!equal(march.rows.map(({tiles,buildings,operation,contender})=>({tiles,buildings,operation,contender})),marchKeys))throw Error('Royal March coverage mismatch');
      for(const row of march.rows){
        if(row.status==='accepted'&&march.rows.slice(0,march.rows.indexOf(row)).some(v=>v.tiles===row.tiles&&v.operation===row.operation&&v.status==='accepted')&&row.acceptedParity!=='exact')throw Error('Royal March accepted contender parity missing');
       const p=gatehouse.preparation.find(v=>v.tiles===row.tiles),encoded=gatehouse.rows.find(v=>v.tiles===row.tiles&&v.phase==='encode'&&v.status==='accepted');
       const capacityBlocked=!!encoded&&row.operation!=='move'&&p.counts.entities+2>NW_LIMITS.entities;
       if(capacityBlocked){
        validTiming(row,['fixture']);
        if(row.status!=='capacity-blocked'||row.phase!=='capacity'||row.connected!==true||row.liveAdmission!==true||!equal(row.counts,p.counts)||row.fixtureMs!==p.fixtureMs||row.archiveSha256!==encoded.sha256||!equal(row.capacity,{entities:p.counts.entities,added:2,limit:NW_LIMITS.entities})||row.work!==undefined||row.accounting!==undefined||row.openMs!==undefined||row.reviewMs!==undefined||row.applyMs!==undefined||row.oracle!==undefined||row.replay!==undefined||row.capacityRegression!==undefined)throw Error('Royal March structural capacity preflight evidence invalid');
        continue;
       }
       validRowTiming(row);validDetail(row);
       if(row.connected!==true||row.liveAdmission!==true||!equal(row.counts,p.counts)||row.fixtureMs!==p.fixtureMs||!['accepted','semantic-refusal','resource-refusal'].includes(row.status)||!['fixture','open','review','apply'].includes(row.phase))throw Error('Royal March outcome invalid');
       if(encoded?(row.phase==='fixture'||row.archiveSha256!==encoded.sha256):(row.phase!=='fixture'||row.status!=='resource-refusal'))throw Error('Royal March fixture identity mismatch');
       if(row.work?.review&&row.work.review.limit!==2000000||row.work?.apply&&row.work.apply.limit!==4000000)throw Error('Royal March allowance changed');
       if(row.status==='accepted'){
        if(row.phase!=='apply'||row.work?.review?.success!==true||row.work?.apply?.success!==true||!['passed','resource-refusal'].includes(row.oracle)||!['passed','resource-refusal'].includes(row.replay?.status))throw Error('Royal March incomplete acceptance');
        if(!validNetwork(row.network,row.buildings+(row.operation==='copy'?1:0)))throw Error('Royal March connectivity proof missing');
        const delta=row.operation.includes('split')?1:0;
        if(row.network.roads!==p.counts.roads+delta||row.network.junctions!==p.counts.junctions+delta)throw Error('Royal March topology delta mismatch');
        if(row.oracle==='resource-refusal'){
         validTiming(row,['gridOracle']);
         if(!['passed','resource-refusal'].includes(row.gridOracle)||!Number.isSafeInteger(row.gridOracleWork)||row.gridOracleWork<0||row.gridOracleWork>6000000)throw Error('Royal March separate grid oracle missing');
        }else if(row.gridOracle!==undefined)throw Error('Royal March unexpected grid oracle');
        validReplayTiming(row.replay);
        if(row.contender.endsWith('-history')&&[row.replay.undo,row.replay.redo,row.replay.refusalWork].filter(Boolean).some(v=>v.limit!==4000000))throw Error('Royal March history allowance changed');
         if(row.replay.status==='passed'&&(!equal(row.replay.steps,['undo','redo'])||row.replay.undo?.success!==true||row.replay.redo?.success!==true))throw Error('Royal March exact replay missing');
        if(row.replay.status==='resource-refusal'&&(!['undo','redo'].includes(row.replay.phase)||row.replay.refusalWork?.success!==false))throw Error('Royal March replay refusal evidence missing');
        if(['radius-100','radius-100-seal','radius-100-seal-history'].includes(row.contender)&&(row.radius!==100||!Number.isFinite(row.serviceDistance)||row.serviceDistance>100))throw Error('Royal March radius exceeded');
       }else if(['review','apply'].includes(row.phase)&&row.work?.[row.phase]?.success!==false)throw Error('Royal March atomic refusal missing');
       if(row.operation==='move'&&row.contender!=='research'||row.contender.includes('-seal')){
        const expectedControl=/^movement-vanguard-grid-(8|32)$/.test(row.contender)?'movement-vanguard-grid':row.contender.startsWith('movement-vanguard-')?row.contender.replace('vanguard','seal'):row.contender.endsWith('-history')?row.contender.slice(0,-8):row.operation==='copy'?'radius-100':row.operation!=='move'?'highway-proof-grid':row.contender==='movement-bounds'?'research':row.contender==='movement-candidate-grid'?'movement-bounds':row.contender==='movement-seal-bounds'?'movement-discovery-bounds':row.contender==='movement-seal-grid'?'movement-combined':'movement-candidate-grid';
        if(row.comparedTo!==expectedControl)throw Error('Royal March movement comparator mismatch');
        const control=march.rows.find(v=>v.tiles===row.tiles&&v.operation===row.operation&&v.contender===expectedControl);
        const cellTrial=/^movement-vanguard-grid-(8|32)$/.test(row.contender);
        const editResourceRegression=cellTrial&&control.status==='accepted'&&row.status==='resource-refusal'&&row.code==='RESOURCE_EXHAUSTED'&&['review','apply'].includes(row.phase)&&row.work?.[row.phase]?.success===false;
        const historyResourceRegression=cellTrial&&control.replay?.status==='passed'&&row.status==='accepted'&&row.replay?.status==='resource-refusal'&&['undo','redo'].includes(row.replay.phase)&&row.replay.refusalWork?.success===false&&row.replay.refusalWork.limit===4000000;
        if(row.capacityRegression!==(editResourceRegression?'edit':historyResourceRegression?'history':undefined))throw Error('Royal March experimental capacity regression marker mismatch');
        if(editResourceRegression)continue;
        if(control.oracle==='passed'&&row.oracle!=='passed')throw Error('Royal March movement scan oracle regression');
         if(control.gridOracle==='passed'&&row.gridOracle!=='passed')throw Error('Royal March grid oracle regression');
         if(row.contender.endsWith('-history')&&control.status==='accepted'&&!equal(row.work,control.work))throw Error('Royal March history-only edit work changed');
         if(['movement-vanguard-bounds','movement-vanguard-grid'].includes(row.contender)&&control.status==='accepted'&&!equal(row.work.apply,control.work.apply))throw Error('Royal March preflight Apply work changed');
        if(['movement-candidate-grid','movement-discovery-bounds','movement-discovery-grid'].includes(row.contender)&&control.status==='accepted'&&!equal(row.work?.apply,control.work?.apply))throw Error('Royal discovery-only Apply work changed');
        if(control.status==='accepted'&&(row.status!=='accepted'||row.parity!=='exact'))throw Error('Royal March movement parity regression');
        if(control.replay?.status==='passed'&&row.replay?.status!=='passed'&&!historyResourceRegression)throw Error('Royal March movement replay regression');
        if(control.status==='semantic-refusal'&&row.status!=='resource-refusal'&&(row.status!==control.status||row.code!==control.code||row.parity!=='semantic'))throw Error('Royal March movement semantic parity regression');
       }
      }
      engine.march={planned:marchKeys.length,observed:march.rows.length,capacityBlocked:march.rows.filter(r=>r.status==='capacity-blocked').length,experimentalCapacityRegressions:march.rows.filter(r=>r.capacityRegression!==undefined).map(r=>({buildings:r.buildings,operation:r.operation,contender:r.contender,kind:r.capacityRegression,phase:r.capacityRegression==='history'?r.replay.phase:r.phase})),accepted:march.rows.filter(r=>r.status==='accepted').length,oraclePassed:march.rows.filter(r=>r.oracle==='passed').length,gridOraclePassed:march.rows.filter(r=>r.gridOracle==='passed').length,reversible:march.rows.filter(r=>r.replay?.status==='passed').length,rows:march.rows};
      await copyFile(join(folder,'royal-march.json'),join(dir,'royal-march.json'));
     }catch(e){fail('engine living cities',String(e.message));}
    }
    if(profile==='deep'&&lane.lane===5){
     try{
      const study=JSON.parse(await readFile(join(folder,'royal-jurisdiction-tournament.json'),'utf8'));
      const expected=jurisdictionCohorts.flatMap(c=>jurisdictionKinds(c).map(kind=>jurisdictionKey({...c,kind})));
      if(study.source!==source||!Array.isArray(study.rows)||!equal(study.rows.map(jurisdictionKey),expected))throw Error('Jurisdiction tournament exact coverage mismatch');
      const valid=(v,limit,status)=>v?.limit===limit&&v.status===status&&Number.isSafeInteger(v.work)&&v.work>=0&&v.work<=limit&&Number.isFinite(v.ms)&&v.ms>=0;
      const sha=v=>typeof v==='string'&&/^[a-f0-9]{64}$/.test(v);
      for(const row of study.rows){
       const status=jurisdictionExpected(row.kind);
       if(row.buildings!==row.tiles*8||row.status!==status||!sha(row.baseSha256)||!['district','scribe','chronicle','baseline'].every(k=>valid(row.preparation?.[k],6000000,'passed'))||!valid(row.reference,6000000,status)||!valid(row.local,2000000,status))throw Error('Jurisdiction invalid phase evidence');
       if(status==='passed'){
        const h=row.history;
        if(!sha(row.referenceSha256)||row.localSha256!==row.referenceSha256||!Number.isSafeInteger(row.bytes)||row.bytes<1||row.records!==row.tiles*65-1||row.reused!==row.records-2||h?.exact!==true||h.changedRecords!==2||!['commit','undo','redo'].every(k=>valid(h[k],4000000,'passed'))||!Number.isSafeInteger(h.deltaBytes)||h.deltaBytes<1||h.snapshotBytes<=h.deltaBytes)throw Error('Jurisdiction exact byte/replay evidence missing');
       }else if(row.history!==undefined||row.localSha256!==undefined||row.reverse&&row.reverseWitness!==true)throw Error('Jurisdiction refusal evidence invalid');
      }
      engine.jurisdiction={planned:expected.length,observed:study.rows.length,passed:study.rows.filter(r=>r.status==='passed').length,rejected:study.rows.filter(r=>r.status!=='passed').length,rows:study.rows};
      await copyFile(join(folder,'royal-jurisdiction-tournament.json'),join(dir,'royal-jurisdiction-tournament.json'));
     }catch(e){fail('engine jurisdiction',String(e.message));}
    }
    if(r.summary?.coverageComplete!==true||r.refusals.length||r.failures.length)fail(label,'Engine coverage/refusal/failure gate');
    for(const [bucket,rows] of Object.entries(r.coverage))for(const [key,v] of Object.entries(rows)){
     const total=engine.coverage[bucket][key]??={attempted:0,accepted:0,refused:0};
     for(const field of ['attempted','accepted','refused']){if(!Number.isSafeInteger(v[field])||v[field]<0)throw Error('Invalid coverage counter');total[field]+=v[field];}
    }
   }else if(!r.summary||r.summary.failed||r.summary.committed+r.summary.canceled!==lane.cases.length*p.keyTrials)fail(label,'Mounted coverage gate');
   dest.lanes.push(info);
  }catch(e){fail(label,String(e.message));}
  for(const name of names.filter(n=>/^(?:engine-\d+-(?:initial|failure|refusal-\d+|urban-\d+-(?:initial|failure))\.mappo\.json|(?:chromium|firefox)-\d+-failure\.(?:png|mappo\.json))$/.test(n))){
   if(seen.has(name)){fail(label,'Duplicate evidence '+name);continue;}seen.add(name);await copyFile(join(folder,name),join(dir,name));
  }
 }
}
const stats=key=>{const v=engine.work.map(r=>r[key]).sort((a,b)=>a-b);return {count:v.length,p50:v.length?v[Math.floor((v.length-1)*.5)]:null,p95:v.length?v[Math.ceil(v.length*.95)-1]:null,max:v.at(-1)??null};};
const families=['translate','rotate','scale-uniform','scale-independent'];
const coverageComplete=engine.cases.length===p.count&&families.every(k=>engine.coverage.reversible[k]?.attempted===p.count*p.steps/4&&engine.coverage.reversible[k]?.accepted===p.count*p.steps/4)&&sum(Object.values(engine.coverage.chain),'attempted')===p.count*p.steps/2&&sum(Object.values(engine.coverage.chain),'accepted')===p.count*p.steps/2&&sum(Object.values(engine.coverage.network),'accepted')===p.count*9;
if(!coverageComplete)fail('engine aggregate','Global coverage incomplete');
const expectedMutants=mutants.map(m=>m.id),observed=engine.sensitivity.map(r=>r.id);
const sensitivityComplete=equal(observed,expectedMutants)&&engine.sensitivity.every(r=>r.baseline?.exit===0&&['detected-by-assertion','detected-by-engine-rejection'].includes(r.status));
const witnessCount=engine.work.filter(r=>r.independentWitness===true).length,expectedWitness=p.count*(p.steps+p.steps/2+8);
if(witnessCount!==expectedWitness)fail('engine witness','Independent geometry witnesses '+witnessCount+'/'+expectedWitness);
if(!sensitivityComplete)fail('engine sensitivity','Missing, inconclusive or surviving mutants: '+engine.sensitivity.filter(r=>!['detected-by-assertion','detected-by-engine-rejection'].includes(r.status)).map(r=>r.id+' ('+r.status+')').join(', '));
const urbanStatuses=engine.urban.reduce((a,r)=>(a[r.status]=(a[r.status]??0)+1,a),{}),urbanComplete=engine.urban.length===p.count*urbanTrials.length&&engine.urban.every(r=>['accepted','expected-refusal'].includes(r.status));
if(!urbanComplete)fail('engine urban','Urban coverage requires review: '+JSON.stringify(urbanStatuses));
engine.summary={...(profile==='deep'?{living:engine.living??null,livingCities:engine.livingCities??null,unitedNeighborhoods:engine.unitedNeighborhoods??null,treasury:engine.treasury??null,unitedKingdom:engine.unitedKingdom??null,gatehouse:engine.gatehouse??null,liveGatehouse:engine.liveGatehouse??null,march:engine.march??null,jurisdiction:engine.jurisdiction??null,immortal:engine.immortal??null,thousand:engine.thousand??null,multiplicationIV:engine.multiplicationIV??null,census:engine.census??null,multiplicationII:engine.multiplicationII??null,multiplication:engine.multiplication??null,replication:engine.replication?{planned:engine.replication.planned,observed:engine.replication.observed,accepted:engine.replication.accepted,resourceRefusals:engine.replication.resourceRefusals}:null}:{}),urbanComplete,urban:{planned:p.count*urbanTrials.length,observed:engine.urban.length,statuses:urbanStatuses},sensitivityComplete,sensitivity:{planned:expectedMutants.length,detected:engine.sensitivity.filter(r=>r.status.startsWith('detected-')).length,assertionDetected:engine.sensitivity.filter(r=>r.status==='detected-by-assertion').length,survived:engine.sensitivity.filter(r=>r.status==='survived').length,inconclusive:engine.sensitivity.filter(r=>r.status==='inconclusive').length},independentWitness:{actual:witnessCount,expected:expectedWitness},passed:engine.cases.filter(r=>r.status==='passed').length,failed:engine.failures.length,coverageComplete,coverage:engine.coverage,reviewableRefusals:engine.refusals.length,reviewWork:stats('review'),applyWork:stats('apply'),elapsedMs:stats('elapsedMs')};
const keys=browser.cases.flatMap(r=>r.keys);
browser.summary={passed:browser.cases.filter(r=>r.status==='passed').length,failed:browser.cases.filter(r=>r.status==='failed').length,keys:keys.reduce((a,r)=>(a[r.key]=(a[r.key]??0)+1,a),{}),committed:keys.filter(r=>r.status==='committed').length,canceled:keys.filter(r=>r.status==='canceled').length};
if(browser.cases.length!==browser.plannedCases||browser.summary.committed+browser.summary.canceled!==browser.plannedCases*p.keyTrials||['a','d','w','s'].some(k=>browser.summary.keys[k]!==browser.plannedCases*p.keyTrials/4))fail('browser aggregate','Global mounted coverage incomplete');
const pointerRows=browser.cases.flatMap(r=>r.pointer??[]),pointerPlanned=browser.plannedCases*pointerTrials.length;
const pointerComplete=pointerRows.length===pointerPlanned&&browser.cases.every(r=>equal((r.pointer??[]).map(x=>x.trial),pointerTrials)&&(r.pointer??[]).every(x=>x.status==='passed'));
const pointerSensitivity=browser.cases.filter(r=>r.pointerSensitivity).map(r=>({engine:r.engine,case:r.case,...r.pointerSensitivity}));
const pointerSensitivityComplete=pointerSensitivity.length===1&&pointerSensitivity[0].engine==='chromium'&&pointerSensitivity[0].case===0&&pointerSensitivity[0].trial===pointerMutation&&pointerSensitivity[0].status==='detected-by-assertion';
browser.summary.pointer={planned:pointerPlanned,observed:pointerRows.length,passed:pointerRows.filter(x=>x.status==='passed').length,complete:pointerComplete,sensitivity:pointerSensitivity,sensitivityComplete:pointerSensitivityComplete};
if(!pointerComplete||!pointerSensitivityComplete)fail('browser pointer','Physical gesture coverage or dropped-release sensitivity incomplete');
const jobs={engine:process.env.MAPPO_ENGINE_RESULT,browser:process.env.MAPPO_BROWSER_RESULT};
for(const [kind,result] of Object.entries(jobs))if(result!=='success')fail(kind+' matrix','Job result '+result);
engine.executionErrors=errors.filter(e=>e.label.startsWith('engine'));
browser.executionErrors=errors.filter(e=>e.label.startsWith('browser'));
for(const [name,obj] of [['engine-report',engine],['browser-report',browser],['investigation-summary',{source,profile,jobs,errors,engine:engine.summary,browser:browser.summary}]])await writeFile(join(dir,name+'.json'),JSON.stringify(obj,null,2)+'\n');
console.log('ROYAL_INQUISITION_COMBINED '+JSON.stringify({source,profile,errors,engine:engine.summary,browser:browser.summary}));
const atlas=await writeErrorAtlas(dir,browser);
console.log('ROYAL_INQUISITION_ATLAS '+JSON.stringify(atlas));
if(errors.length)process.exitCode=1;
