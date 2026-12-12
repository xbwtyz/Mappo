// Independent requirements, never inferred from the set of returned files.
import assert from 'node:assert/strict';
import cases from './royal-stewardship-rs07-cases.json' with {type:'json'};
import {SCOUT_WITNESSES} from './native-browser-tiers.mjs';
import {rotationCases} from './native-browser-rotation.mjs';
import {currentBrowserLanes} from './native-current-evidence.mjs';
import {canvasAssignments} from './royal-express-schedule.mjs';
import {IMAGERY_2K_LANES} from './royal-imagery-browser.mjs';
import {RP10_LANES,RP10_ACTIONS} from './royal-palette-rp10-browser.mjs';
import {RP10_PRESSURE,RP10_NEGATIVES} from './royal-palette-rp10-supplement.mjs';

export const keyOf=r=>[r.tier,r.engine,r.feature,r.scenario].join('/');
const engines=['chromium','firefox'];
const refusal=new Set(['invalidPreserved','invalidAtomic','collisionRefusal','refusal','liveOwnerRefusal',
 'interiorEndRefusal','boundsRefusal','wetRefusal','widgetRefusal','conflictAtomic','invalidImport',
 'invalidMoveRefused','staleFile','staleImport','staleSession','packDefaultsStale','oldReaderRefusal','cancelAndInvalidAtomic','staleRead','staleSelection','stale','invalid','unknown','scaleError']);
function producer(tier,feature){
 if(tier==='grand')return 'native-browser-qa';
 if(feature==='core'||feature==='rotation')return 'native-browser-scout';
 if(feature.startsWith('royal-canvas-'))return feature==='royal-canvas-rcv02'?feature+'-evidence':feature;
 if(feature.startsWith('palette-'))return 'royal-palette-rp10-browser';
 if(feature==='royal-palette-rp10-supplement')return feature;
 if(feature.startsWith('imagery-2k-')||['royal-portable','royal-illustrated','royal-artwork','royal-imagery'].includes(feature))return 'royal-imagery-browser';
 if(feature.startsWith('functional-assets-2k-'))return 'royal-functional-assets-2k-browser';
 if(['royal-palette','royal-palette-desk','royal-palette-tapestry','royal-painted-ground','royal-living-brush',
  'royal-dressed-highways','royal-painted-waters','royal-style-exchange','royal-creator-handbook'].includes(feature))return 'royal-palette-browser';
 if(feature==='current-f')return 'native-current-browser';
 if(feature==='current-blockers')return 'native-current-evidence';
 if(feature==='rs07-parity')return 'royal-stewardship-rs07-browser';
 if(feature==='bridge-lifecycle-matrix')return 'royal-bridge-matrix-browser';
 return (feature.startsWith('royal-')?'':'royal-')+feature+'-browser';
}
export async function catalogue(){
 const rows=[];
 // Object selectors within a path mean exactly one matching list member.
 function family(tier,engine,lane,file,feature){
  return (scenario,path,expected=true,negative=refusal.has(scenario))=>{
   const test='scripts/development/'+producer(tier,feature)+'.mjs';
   rows.push({tier,engine,feature,scenario,lane,file,test,operation:path,expected,
    positive:negative?null:path,refusal:negative?path:null});
  };
 }
 for(const engine of engines){
  const api='current-api-'+engine,law='current-law-'+engine,blockers='current-blockers-'+engine;
  const scout=(lane,stem,feature=stem)=>family('scout',engine,lane,stem+'-'+engine+'.json',feature);
  for(const [tier,witnesses] of [['scout',SCOUT_WITNESSES],['grand',cases.grand]]){
   const small=tier==='scout',lane=small?'scout':engine+'-core',file=small?'browser-scout-evidence.json':'browser-lane.json';
   const core=family(tier,engine,lane,file,'core');
   for(const name of witnesses)if(name!=='largeCityRatification')core(name,['results',{engine},name]);
   const rotate=family(tier,engine,lane,file,'rotation');
   for(const trial of rotationCases(tier))rotate(Object.values(trial).join(':'),
    [small?'representativeRotation':'rotation',{browser:engine},'trials',trial],small?{accepted:true}:'verified outcome');
  }
  const grand=(name,large=false)=>family('grand',engine,engine+(large?'-large':'-core'),'browser-lane.json',name);
  for(const [preset,width,height] of [['medium',1600,900],['large',2560,720]]){
   for(const kind of ['parcel','building','road','junction'])grand('redraw')(preset+'-'+kind,
    ['performance',{engine,preset,width,height,kind}],{pointerSamples:96,redrawBudgetSamples:24});
  }
  for(const columns of [1,4]){
   for(const field of ['operations','clipboard','momentum','panZoom','saveReopen'])
    grand('largeCityRatification',true)(columns+'-'+field,['ratification',{browser:engine,columns},field],'verified outcome');
   for(const sample of [0,1,2])grand('quickening',true)(columns+'-'+sample,
    ['quickening',{browser:engine,columns,sample}],{exactParity:true,referenceParity:true});
  }
  const parity=scout(api,'rs07-parity');
  for(const field of ['legal','unknown','declared','omitted'])parity(field,['states',field],{undo:['legal','unknown'].includes(field)?1:0,redo:0});
  parity('scaleError',['scaleError'],{code:'INVALID_INPUT'});
  parity('offline',['offline']);parity('handbook',['methodsSha256'],'verified outcome');
  const operations=scout(api,'current-f');
  for(const id of cases.api)operations(id,['workflows',{id}],{status:'passed',cancel:true,consent:true,stale:true,exactReplay:true,reopened:true});
  for(const width of [1600,2560])for(const group of ['mixed','controls'])operations(group+'-'+width,
   [group,{width,height:900}],{cancel:true,exactReplay:true});
  for(const id of cases.blockers)scout(blockers,'current-blockers')(id,['rows',{id}],{status:'passed'});
  for(const id of cases.reality)scout('scout','reality')(id,['trials',{id}],{status:'passed'});
  for(const sample of [0,1,2])scout(api,'responsiveness')('candidate-'+sample,
   ['rows',{profile:'responsive-candidate',sample}],{status:'passed',cancelAtomic:true,undoExact:true,redoExact:true});
  for(const part of ['direct','editing']){
   const hands=family('scout',engine,part==='direct'?'scout':blockers,'hands-on-'+engine+'-'+part+'.json','hands-on');
   for(const [scene,task] of cases[part])hands(scene+'-'+task,['trials',{scene,task}],'verified outcome');
  }
  for(const [name,fields] of Object.entries(cases.law))for(const field of fields)scout(law,name)(field,[field]);
  for(const edit of ['solid','texture','border','reset'])scout(law,'royal-palette-desk')(edit,['acceptedEdits',{value:edit}],edit);
  for(const id of cases.bridges)scout(law,'bridge-lifecycle-matrix')(id,['rows',{id}],'verified outcome');
  for(const [id,fields] of Object.entries(cases.canvas)){
   const lane=id==='05'?canvasAssignments().find(t=>t.engine===engine&&t.id===id).lane:api;
   const path=id==='02'?['witness']:id==='07'?['flags']:[];
   for(const field of fields)scout(lane,'royal-canvas-rcv'+id)(field,[...path,field]);
  }
  for(const [scene,layout] of [['connected','connected'],['sparse','sparse'],['edited-courtyard','irregular']]){
   const lane='current-playability-'+engine+'-'+scene;
   family('scout',engine,lane,'playability-'+engine+'-'+scene+'.json','playability')(scene,['status'],'passed');
   for(const type of ['functional-assets','imagery']){
    const worker=type==='imagery'?IMAGERY_2K_LANES.find(t=>t.layout===layout&&t.engine===engine).lane:lane;
    const check=family('scout',engine,worker,'royal-'+type+'-2k-'+engine+'-'+layout+'.json',type+'-2k-'+layout);
    for(const field of cases[type])check(field,['sessions',{layout},field]);
   }
  }
  const supplement=scout('palette-rp10-'+engine+'-supplement','royal-palette-rp10-supplement');
  for(const id of RP10_NEGATIVES)supplement(id,['negatives',{id}],{atomic:true,expectedRefusal:true},true);
  for(const id of RP10_PRESSURE){
   const negative=['high-pixel-refusal','archive-93-percent'].includes(id);
   supplement(id,['pressure',{id}],{atomic:true,edit:negative?'refused':'applied'},negative);
  }
  for(const id of cases.physical)supplement(id,['physical',{id}],{nodeMirrorExact:true});
  for(const dpr of [1,2]){
   for(const zoom of [1,4,8])supplement('visual-'+dpr+'-'+zoom,['visual',{dpr,zoom}],{repeatExact:true,physicalExact:true});
   for(const id of cases.renderer)supplement(id+'-'+dpr,['renderParity','rows',{id,dpr}],{pixelsExact:true,physicalExact:true,pickingExact:true});
  }
 }
 for(const {engine,lane,scene} of RP10_LANES){
  const action=family('scout',engine,lane,'royal-palette-rp10-'+engine+'-'+scene+'.json','palette-'+scene);
  for(const id of [...RP10_ACTIONS,'D01','D02','D03','D04'])action(id,
   [id.startsWith('A')?'proofs':'destinationProofs',{action:id}],{intentExact:true,physicalExact:true,nodeMirrorExact:true});
 }
 for(const {id,group,lane,file,engine} of canvasAssignments()){
  if(id==='05')continue;
  const module=await import('./royal-canvas-rcv'+id+'.mjs'),prefix='RCV'+id.toUpperCase()+'_';
  const check=family('scout',engine,lane,file,'royal-canvas-rcv'+id);
  for(const name of module[prefix+'GROUPS'][group]){
   const fields=module[prefix+'REQUIRED'][name];
   check(name,['rows',{id:name}],{passed:true,atomic:true,evidence:Object.fromEntries(fields.map(k=>[k,true]))});
  }
 }
 assert.equal(new Set(rows.map(keyOf)).size,rows.length,'duplicate required claim');
 for(const tier of ['scout','grand'])assert.deepEqual([...new Set(rows.filter(r=>r.tier===tier).map(r=>r.lane))].sort(),currentBrowserLanes(tier).sort());
 return rows.sort((a,b)=>keyOf(a)<keyOf(b)?-1:1);
}
