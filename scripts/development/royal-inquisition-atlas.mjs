// Error-only mounted evidence. Never commit or fabricate a failed destination.
import {readFile,writeFile,access} from 'node:fs/promises';
import {chromium} from 'playwright';

const cap=16; // Hard failures first, then distinct unexpected refusals.
const safeName=s=>typeof s==='string'&&/^[a-z0-9-]+\.(?:mappo\.json|png)$/.test(s);
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const exists=async p=>{try{await access(p);return true;}catch{return false;}};
export async function writeErrorAtlas(dir,browserReport){
 let engine=null,engineReportError=null;
 try{engine=JSON.parse(await readFile(dir+'/engine-report.json','utf8'));}catch(e){engineReportError=String(e.message);}
 let progress=null;try{progress=JSON.parse(await readFile(dir+'/engine-progress.json','utf8'));}catch{}
 const engineExit=process.env.MAPPO_INQUISITION_ENGINE_EXIT??null;
 const entries=[];
 for(const e of [...(engine?.executionErrors??[]),...(browserReport.executionErrors??[])])entries.push({kind:'investigation lane failure',message:e.label+': '+e.message,state:'Execution or coverage failure; not necessarily a geometric defect',screenshotError:'No verified failing geometry to photograph'});
 for(const u of engine?.urban??[])if(!['accepted','expected-refusal'].includes(u.status))entries.push({kind:'urban '+u.status,seed:u.seed,preset:u.preset,code:u.code,message:u.trial+': '+(u.message??u.status),archive:u.archive,archiveError:u.archiveError,initialArchive:u.initialArchive,intent:u.lastIntent??u.q,state:u.status==='exploratory-refusal'?'Exploratory refusal; feasibility not established':'Accepted state at finding; not proof of failed destination'});
 for(const f of engine?.failures??[])entries.push({kind:'engine failure',seed:f.seed,preset:f.preset,code:f.error?.code,message:f.error?.message,archive:f.archive,archiveError:f.archiveError,intent:f.lastRecordedIntent,state:'accepted archive at catch; not necessarily the rejected candidate'});
 for(const f of engine?.refusals??[])entries.push({kind:'unexpected review refusal',seed:f.seed,preset:f.preset,step:f.step,code:f.code,message:f.message,archive:f.archive,archiveError:f.archiveError,representativeArchive:f.representativeArchive,intent:f.q,state:'accepted state immediately before refused edit'});
 for(const f of browserReport.cases.filter(r=>r.status==='failed'))entries.push({kind:'browser failure',engine:f.engine,case:f.case,seed:f.seed,message:f.error,archive:f.archive,archiveError:f.archiveError,screenshot:f.screenshot,screenshotError:f.screenshotError,state:'actual browser at failure'});
 const completed=engine?.cases?.length??0,planned=engine?.plannedScenarios??progress?.planned??null;
 const engineComplete=!!engine?.summary&&completed===planned;
 const execution={engineExit,engineComplete,completed,planned,progress};
 if(!engineComplete||engineExit==='124'||engineExit==='137'){
  entries.unshift({kind:'incomplete engine investigation',seed:progress?.active?.seed,preset:progress?.active?.preset,message:(engineExit==='124'?'Engine subprocess exceeded its wall-clock limit. ':engineExit==='137'?'Engine subprocess was killed. ':'Engine completion evidence missing. ')+completed+'/'+(planned??'?')+' scenarios recorded.',intent:progress?.intent,state:'Execution failure; no demonstrated geometric defect',screenshotError:'No verified failing geometry to photograph'});
 }
 const atlas={version:2,source:browserReport.source,profile:browserReport.profile,engineReportError,execution,engineScreenshotCap:cap,entries};
 const save=async()=>{
  const summary={findings:entries.length,images:entries.filter(e=>e.screenshot).length,withoutImage:entries.filter(e=>!e.screenshot).length,engineReportAvailable:!!engine,engineComplete,engineExit,completed,planned};
  atlas.summary=summary;
  await writeFile(dir+'/error-atlas.json',JSON.stringify(atlas,null,2)+'\n');
  const link=(name,label)=>safeName(name)?'<a href="'+esc(name)+'">'+esc(label)+'</a>':'';
  const rows=entries.map((e,i)=>'<article><h2>'+esc((i+1)+'. '+e.kind)+'</h2><p>'+esc([e.engine,e.preset,e.seed!==undefined?'seed '+e.seed:null,e.step!==undefined?'step '+e.step:null,e.code].filter(Boolean).join(' · '))+'</p><p>'+esc(e.state)+'</p><pre>'+esc(e.message)+'</pre>'+(e.intent?'<details><summary>Last recorded/requested edit</summary><pre>'+esc(JSON.stringify(e.intent,null,2))+'</pre></details>':'')+(safeName(e.screenshot)?'<a href="'+esc(e.screenshot)+'"><img loading="lazy" src="'+esc(e.screenshot)+'" alt="Error evidence screenshot"></a>':'<p>No screenshot: '+esc(e.screenshotError??(e.representativeArchive?'duplicate refusal; see representative archive':'no captured image'))+'</p>')+'<p>'+link(e.archive,'Download accepted save')+' '+link(e.initialArchive,'Pre-trial save')+' '+link(e.representativeArchive,'Representative refusal save')+' '+esc(e.replay?('Replay: '+e.replay):'')+'</p></article>').join('');
  await writeFile(dir+'/error-atlas.html','<!doctype html><html lang="en"><meta charset="utf-8"><title>Royal Inquisition — Error Atlas</title><style>body{font:16px system-ui;background:#181b20;color:#e9e5dc;max-width:1180px;margin:32px auto;padding:0 20px}article{border:1px solid #515661;padding:20px;margin:20px 0;border-radius:8px}h1,h2{color:#e6c078}img{max-width:100%;height:auto}pre{white-space:pre-wrap;overflow-wrap:anywhere;background:#22262c;padding:12px}a{color:#8ec8fb}p{overflow-wrap:anywhere}</style><h1>Royal Inquisition — Error Atlas</h1><p>'+esc(atlas.source)+' · '+esc(atlas.profile)+' · '+summary.findings+' findings · '+summary.images+' screenshots</p>'+(engineReportError?'<p>Engine report unavailable/incomplete: '+esc(engineReportError)+'</p>':'')+(entries.length?rows:'<p>No recorded errors. No screenshots generated.</p>')+'</html>');
  return summary;
 };
 await save(); // Publish a useful index even if browser reconstruction fails.
 const candidates=entries.filter(e=>e.kind!=='browser failure'&&safeName(e.archive));
 for(const e of candidates.slice(cap))e.screenshotError='Engine screenshot cap reached; archive retained';
 const selected=candidates.slice(0,cap);
 if(!selected.length)return save();
 let browser;
 try{
  browser=await chromium.launch({headless:true,timeout:10000});
  for(let i=0;i<selected.length;i++){
   const e=selected[i];let context;
   try{
    if(!await exists(dir+'/'+e.archive))throw Error('Accepted archive missing');
    const text=await readFile(dir+'/'+e.archive,'utf8');
    context=await browser.newContext({viewport:{width:1600,height:1000},offline:true});
    const page=await context.newPage();page.setDefaultTimeout(4000);
    await page.goto(new URL('../../artifacts/native-preview/mappo-new-world.html',import.meta.url).href,{timeout:6000});
    await page.waitForFunction(()=>document.getElementById('nw-status')?.textContent==='Native city generated');
    await page.evaluate(text=>window.Mappo.world.importArchive({text,replace:true}),text);
    const get=id=>page.locator('#'+id);
    await get('nw-all-controls').click();
    // Focus one surviving implicated record where possible; otherwise fit.
    const ids=[...(e.intent?.targetIds??[]),e.intent?.targetId,e.intent?.sourceId,e.intent?.targetId].filter(x=>typeof x==='string');
    const target=await page.evaluate(ids=>ids.find(id=>window.Mappo.world.getEntity(id))??null,ids);
    await get('nw-fit').click();
    if(target){await get('nw-kind').selectOption('auto');await get('nw-entity').selectOption(target);await get('nw-focus-selection').click();}
    // Replay ONLY the clean Review refusal, never Apply. Record whether it
    // actually refuses again; a changed outcome is not fabricated evidence.
    if(e.kind==='unexpected review refusal'&&e.intent){
     const result=await page.evaluate(q=>{
      const api=window.Mappo,before=api.world.getSnapshot();
      let outcome;
      try{const r=api.edit.preview({...q,...(q.operation==='group-translate'?{directOnly:true}:{})});api.edit.cancel(r.reviewId);outcome={status:'accepted on replay (canceled)'};}
      catch(error){outcome={status:'refused on replay',code:error.diagnostic?.code??null};}
      if(JSON.stringify(before)!==JSON.stringify(api.world.getSnapshot()))throw Error('Replay changed accepted world');
      return outcome;
     },e.intent);
     e.replay=result.status+(result.code?' · '+result.code:'');
    }
    const name='atlas-engine-'+i+'-error.png';
    await page.screenshot({path:dir+'/'+name,timeout:5000});e.screenshot=name;
   }catch(error){e.screenshotError=String(error.message).slice(0,1000);}
   finally{if(context)await context.close();await save();}
  }
 }catch(error){for(const e of selected)if(!e.screenshot&&!e.screenshotError)e.screenshotError=String(error.message).slice(0,1000);}
 finally{if(browser)await browser.close();}
 return save();
}
