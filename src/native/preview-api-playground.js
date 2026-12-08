import {nwCreateEditorHost,nwEditorHostWork} from './preview-host.js';
import {nwCreatePublicApi} from './public-api.js';
import {NW_VERTEX_OPERATIONS,nwVertexOperation} from './world-vertex-edit.js';
import {NwDiagnosticError} from './world-diagnostic.js';
import {nwFitCamera,nwDrawNative} from './preview-renderer.js';

// Private sandbox adapter. No main editor host, facade, storage or DOM references.
export function nwCreatePlaygroundSession(){
 const host=nwCreateEditorHost();let pending=null;
 const accepted=(view,reason)=>{pending=null;integration.publish(reason);return view;};
 function requestReview(q){
  pending=null;host.cancelMove();
  const op=nwVertexOperation(q);
  if(NW_VERTEX_OPERATIONS.includes(op))return pending=host.previewVertex(q);
  if(op==='frontage')return pending=host.previewFrontage(q);
  if(op==='replicate')return pending=host.previewReplication(q);
  if(op==='formation')return pending=host.previewFormation(q);
  if(op==='scale')return pending=host.previewScale(q);
  if(op==='rotate'){const {allowClearance,...intent}=q;return pending=host.previewRotation(intent,allowClearance);}
  if(op==='group-translate'){const {allowClearance,directOnly,...intent}=q;return pending=host.previewGroup(intent,allowClearance,directOnly);}
  if(['create','reshape','split','building-create','land-merge','land-shared-edge','container-create','container-reshape','container-retire','admin-attach','admin-detach','admin-reassign'].includes(op))return pending=host.previewLand(q);
  if(['retire','group-retire'].includes(op))return pending=host.previewClearance(q);
  if(op==='policy')return pending=host.previewPolicy(q);
  if(['road-create','road-retire','junction-create','junction-retire','road-split','road-create-crossroads','road-merge','road-reshape','road-width','junction-weld'].includes(op))return pending=host.previewRoad(q);
  const target=host.view().document.project.world.entities.find(e=>e.id===q.targetId);
  if(!target||!['parcel','building','road','junction'].includes(target.kind))throw new NwDiagnosticError('UNSUPPORTED_CAPABILITY','Mappo API: unsupported target',{},'editor');
  if(q.allowClearance&&target.kind==='parcel'||q.allowReconstruction&&!['road','junction'].includes(target.kind))throw new NwDiagnosticError('UNSUPPORTED_CAPABILITY','Mappo API: unsupported recovery option for target',{},'editor');
  if(['translate-access','translate-adaptive'].includes(op)&&target.kind!=='building')throw new NwDiagnosticError('UNSUPPORTED_CAPABILITY','Mappo API: movement mode requires a building',{},'editor');
  const displacement={targetId:q.targetId,dx:q.dx,dy:q.dy};
  return pending=op==='translate-direct'?host.previewMove(displacement):op==='translate-access'?host.previewAccess(displacement):op==='translate-adaptive'?host.previewClearance({...displacement,operation:'adaptive-move'}):host.previewCoordinated(q);
 }
 const integration=nwCreatePublicApi({requestAuthorityAudit:host.authorityAudit?(id=>host.authorityAudit(id)):null,requestAdministrativeImpact:host.administrativeImpact?(q=>host.administrativeImpact(q)):null,normalizeLawIntent:host.normalizeLawIntent?(q=>host.normalizeLawIntent(q)):null,
  view:()=>host.view(),requestReview,isReviewCurrent:r=>host.isReviewCurrent(r),
  requestApply:(r,ids)=>{try{return accepted(host.applyMove(r,ids),'apply');}finally{pending=null;}},
  requestCancel:()=>{host.cancelMove();pending=null;},
  requestHistory:direction=>{pending=null;return accepted(host[direction](),direction);},
  getHistory:()=>host.history(),getWork:()=>nwEditorHostWork(host),
  requestGenerate:q=>accepted(host.generate(q),'generate'),
  requestOpen:bytes=>accepted(host.open(bytes),'open'),requestSave:workspace=>host.save(workspace)
 });
 return Object.freeze({api:integration.api,scene:()=>({accepted:host.view()?.plan,proposal:pending?.plan||null})});
}

export function nwCreateApiPlayground(doc,win){
 const make=(tag,id,text)=>{const e=doc.createElement(tag);if(id)e.id=id;if(text)e.textContent=text;return e;};
 const dialog=make('dialog','nw-api-playground');dialog.setAttribute('aria-labelledby','nw-api-title');
 const heading=make('h2','nw-api-title','Royal API Playground');
 const description=make('p',null,'Disposable world only. Requests are JSON, not executable code. Preview never commits. Apply consents to the complete ordered effects below. Closing discards this entire sandbox.');
 const top=make('div');top.className='nw-api-actions';const close=make('button','nw-api-close','Close and discard');top.append(close);
 const status=make('p','nw-api-status');status.setAttribute('role','status');
 const layout=make('div');layout.className='nw-api-layout';
 const inputs=make('section'),outputs=make('section');layout.append(inputs,outputs);
 const label=(title,e)=>{const l=make('label',null,title);l.append(e);return l;};
 const examples=make('select','nw-api-example');
 for(const [value,title] of [['read','Read road records'],['junction','Create junction'],['road-width','Change road width'],['move','Translate a junction'],['rotate','Rotate parcel'],['vertex','Insert parcel vertex'],['land','Create parcel'],['policy','Lock parcel pose'],['invalid','Unsupported request']]){const o=make('option',null,title);o.value=value;examples.append(o);}
 const method=make('select','nw-api-method');for(const name of ['edit.preview','world.getEntities','world.getSnapshot','world.getEntity','edit.history','edit.lastAttempt','edit.diagnosticJournal','world.exportArchive']){const o=make('option',null,name);o.value=name;method.append(o);}
 const request=make('textarea','nw-api-request');request.rows=12;request.spellcheck=false;request.maxLength=65536;
 const reference=make('input','nw-api-reference');reference.type='checkbox';
 const referenceLabel=label('Attach current sandbox vertex reference',reference);
 const actions=make('div');actions.className='nw-api-actions';
 const run=make('button','nw-api-run','Run request'),copy=make('button','nw-api-copy','Copy example'),apply=make('button','nw-api-apply','Apply exact effects'),cancel=make('button','nw-api-cancel','Cancel review'),undo=make('button','nw-api-undo','Undo'),redo=make('button','nw-api-redo','Redo'),reset=make('button','nw-api-reset','Reset disposable world');
 actions.append(run,copy,apply,cancel,undo,redo,reset);
 inputs.append(label('Curated example',examples),label('Public method',method),label('Request JSON',request),referenceLabel,actions);
 const copyText=make('textarea','nw-api-copy-text');copyText.readOnly=true;copyText.rows=5;copyText.hidden=true;inputs.append(copyText);
 const mapTitle=make('p','nw-api-map-state','Accepted disposable world'),canvas=make('canvas','nw-api-map');canvas.width=720;canvas.height=300;canvas.setAttribute('aria-label','Disposable world preview');
 const effectList=make('pre','nw-api-effects','No pending review'),response=make('pre','nw-api-response');
 outputs.append(mapTitle,canvas,make('h3',null,'Exact effects'),effectList,make('h3',null,'Response / diagnostic'),response);
 dialog.append(heading,description,top,status,layout);doc.body.append(dialog);
 const css=make('style');css.textContent=`
 #nw-api-playground{width:min(1120px,calc(100vw - 40px));max-height:calc(100vh - 40px);overflow:auto;padding:18px;background:#faf9f3;color:#27372e;border:1px solid #91ad91;border-radius:10px;box-sizing:border-box}
 #nw-api-playground::backdrop{background:#17291f88}
 #nw-api-playground .nw-api-layout{display:grid;grid-template-columns:minmax(240px,1fr) minmax(280px,1.3fr);gap:18px}
 #nw-api-playground label{display:block;margin:9px 0}#nw-api-playground select,#nw-api-playground textarea{display:block;width:100%;box-sizing:border-box}
 #nw-api-playground textarea,#nw-api-playground pre{font:12px monospace;white-space:pre-wrap;overflow-wrap:anywhere}
 #nw-api-playground pre{max-height:240px;overflow:auto;border:1px solid #d5dccd;padding:8px;background:#fff}
 #nw-api-playground canvas{width:100%;height:auto;border:1px solid #b8c0ac}
 #nw-api-playground .nw-api-actions{display:flex;gap:6px;flex-wrap:wrap}
 #nw-api-status{font-weight:600}#nw-api-status[data-error=true]{color:#a23d32}
 @media(max-width:760px){#nw-api-playground .nw-api-layout{grid-template-columns:1fr}}
 `;doc.head.append(css);
 let session=null,pending=null;
 const write=value=>{response.textContent=JSON.stringify(value,null,2);};
 const say=(message,error=false)=>{status.textContent=message;status.dataset.error=String(error);};
 function render(){
  if(!session)return;
  const {api}=session,h=api.edit.history(),scene=session.scene(),plan=scene.proposal||scene.accepted;
  if(plan)nwDrawNative(canvas.getContext('2d'),plan,nwFitCamera(plan.bounds,canvas.width,canvas.height),canvas.width,canvas.height);
  mapTitle.textContent=pending?'Uncommitted proposal — disposable world':'Accepted disposable world · revision '+api.world.getSnapshot().revision;
  effectList.textContent=pending?pending.effects.map(e=>e.actor+' '+e.action+' '+e.kind+' '+e.id).join('\n'):'No pending review';
  apply.disabled=cancel.disabled=!pending;undo.disabled=!!pending||!h.undo;redo.disabled=!!pending||!h.redo;
  for(const e of [examples,method,request,reference,run,reset])e.disabled=!!pending;
 }
 function guarded(fn){try{fn();}catch(error){write({message:String(error.message||error),diagnostic:error.diagnostic||null,lastAttempt:session?.api.edit.lastAttempt()||null});say('Request refused; accepted sandbox retained',true);}finally{render();}}
 function loadExample(){
  const api=session.api,first=kind=>api.world.getEntities(kind)[0]?.id,parcel=first('parcel'),road=first('road'),junction=first('junction');
  const table={
   read:['world.getEntities','road'],junction:['edit.preview',{operation:'junction-create',x:200,y:200}],
   'road-width':['edit.preview',{operation:'road-width',targetId:road,width:7}],
   move:['edit.preview',{operation:'translate',targetId:junction,dx:1,dy:0}],
   rotate:['edit.preview',{operation:'rotate',targetIds:[parcel],angleDegrees:15}],
   vertex:['edit.preview',{operation:'vertex-insert',edge:{targetId:parcel,polygonIndex:0,ringIndex:0,vertexIndex:0},fraction:.5}],
   land:['edit.preview',{operation:'land-create',minX:300,minY:300,maxX:320,maxY:320}],
   policy:['edit.preview',{operation:'policy',targetId:parcel,kind:'lock',aspect:'pose',enabled:true}],
   invalid:['edit.preview',{operation:'not-supported'}]
  };
  const [name,q]=table[examples.value];method.value=name;request.value=JSON.stringify(q,null,2);reference.checked=examples.value==='vertex';copyText.hidden=true;
 }
 function execute(){
  if(pending)throw Error('Apply or cancel the current review first');
  if(request.value.length>65536)throw Error('Request exceeds 64 KiB text limit');
  const q=JSON.parse(request.value),api=session.api;
  switch(method.value){
   case 'edit.preview':pending=api.edit.preview(q,reference.checked?api.edit.vertexReference():undefined);write(pending);say('Review ready — no commit');break;
   case 'world.getEntities':write(api.world.getEntities(q===null?undefined:q));say('Read complete');break;
   case 'world.getEntity':write(api.world.getEntity(q));say('Read complete');break;
   case 'world.getSnapshot':write(api.world.getSnapshot());say('Read complete');break;
   case 'edit.history':write(api.edit.history());say('Read complete');break;
   case 'edit.lastAttempt':write(api.edit.lastAttempt());say('Read complete');break;
   case 'edit.diagnosticJournal':write(api.edit.diagnosticJournal());say('Read complete');break;
   case 'world.exportArchive':write(JSON.parse(api.world.exportArchive()));say('Sandbox archive read complete');break;
   default:throw Error('Unsupported playground method');
  }
 }
 function copyExample(){
  const snippet='// Run against a disposable Mappo session, not your working city.\nMappo.'+method.value+'('+request.value+(method.value==='edit.preview'&&reference.checked?', Mappo.edit.vertexReference()':'')+');';
  copyText.value=snippet;copyText.hidden=false;copyText.focus();copyText.select();
  if(win.navigator.clipboard?.writeText)win.navigator.clipboard.writeText(snippet).then(()=>say('Example copied')).catch(()=>say('Example selected; Ctrl+C to copy'));
  else say('Example selected; Ctrl+C to copy');
 }
 examples.addEventListener('change',()=>guarded(loadExample));run.addEventListener('click',()=>guarded(execute));copy.addEventListener('click',copyExample);
 apply.addEventListener('click',()=>guarded(()=>{if(!pending)return;const r=pending;pending=null;write(session.api.edit.apply(r.reviewId,r.effects.map(e=>e.id)));say('Applied to disposable world only');}));
 cancel.addEventListener('click',()=>guarded(()=>{if(!pending)return;write(session.api.edit.cancel(pending.reviewId));pending=null;say('Review canceled');}));
 for(const [button,direction] of [[undo,'undo'],[redo,'redo']])button.addEventListener('click',()=>guarded(()=>{if(pending)return;write(session.api.edit[direction]());say('Sandbox '+direction+' complete');}));
 reset.addEventListener('click',()=>guarded(()=>{if(pending)return;write(session.api.world.reset({replace:true}));loadExample();say('Disposable world reset');}));
 function discard(){if(pending)try{session.api.edit.cancel(pending.reviewId);}catch{}pending=null;session=null;response.textContent='';effectList.textContent='';copyText.value='';copyText.hidden=true;dialog.close();}
 close.addEventListener('click',discard);dialog.addEventListener('cancel',e=>{e.preventDefault();discard();});
 // Modal keyboard activity never reaches editor shortcuts.
 for(const type of ['keydown','keyup'])dialog.addEventListener(type,e=>e.stopPropagation());
 return Object.freeze({open(){if(dialog.open)return;session=nwCreatePlaygroundSession();pending=null;dialog.showModal();guarded(()=>{write(session.api.world.generate({preset:'small',seed:42,name:'Disposable API playground',replace:true}));examples.value='read';loadExample();say('Fresh disposable world — main city untouched');});},isOpen:()=>dialog.open});
}
