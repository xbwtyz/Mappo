// RE-19: local editor preferences only; no world or authority access.
export const NW_PREF_KEY='mappo.native.preferences.v1';
export const NW_PREF_LIMIT=4096;
export const NW_PREF_KEYS=Object.freeze({move:'q',apply:'e',cycle:'c',axisX:'x',axisY:'y',up:'w,arrowup',down:'s,arrowdown',left:'a,arrowleft',right:'d,arrowright',vertices:'v',pivot:'p'});
export const NW_PREF_FIELDS=Object.freeze({
 'nw-nudge-step':Object.freeze({value:'1',min:.001,max:100}),
 'nw-live-snap':Object.freeze({value:false}),
 'nw-grid-step':Object.freeze({value:'1',min:.001,max:100}),
 'nw-geometry-snap':Object.freeze({value:'off',options:Object.freeze(['off','all','points','edges'])}),
 'nw-snap-radius':Object.freeze({value:'1',min:.001,max:100}),
 'nw-snap-pixel-cap':Object.freeze({value:'0',min:0,max:256,integer:true}),
 'nw-angle-snap':Object.freeze({value:'off',options:Object.freeze(['off','increment','geometry','both'])}),
 'nw-angle-step':Object.freeze({value:'15',min:.1,max:180}),
 'nw-angle-tolerance':Object.freeze({value:'5',min:.1,max:45})
});
export function nwPreferenceDefaults(){
 return {version:1,keys:{...NW_PREF_KEYS},fields:Object.fromEntries(Object.entries(NW_PREF_FIELDS).map(([id,spec])=>[id,spec.value]))};
}
export function nwValidatePreferences(value){
 if(!value||value.version!==1||!value.keys||!value.fields)throw Error('Unsupported editor preferences');
 const out=nwPreferenceDefaults(),used=new Set();
 for(const name of Object.keys(NW_PREF_KEYS)){
  // Older local preference records predate the vertex binding. Keep every
  // existing assignment, choosing an unused key if V was already taken.
  const raw=['vertices','pivot'].includes(name)&&!Object.hasOwn(value.keys,name)?[NW_PREF_KEYS[name],...'abcdefghijklmnopqrstuvwxy'].find(k=>!used.has(k)&&!Object.entries(value.keys).some(([n,v])=>n!==name&&typeof v==='string'&&v.toLowerCase().split(',').map(k=>k.trim()).includes(k))):value.keys[name];
  if(typeof raw!=='string'||raw.length>24)throw Error('Invalid shortcut: '+name);
  const keys=raw.toLowerCase().split(',').map(k=>k.trim()),direction=['up','down','left','right'].includes(name);
  if(keys.length>(direction?2:1)||keys.some(k=>!/^(?:[a-y]|arrowup|arrowdown|arrowleft|arrowright)$/.test(k)))throw Error('Use a letter A–Y or arrow key for '+name);
  for(const key of keys){if(used.has(key))throw Error('Shortcut conflict: '+key);used.add(key);}
  out.keys[name]=keys.join(',');
 }
 for(const [id,spec] of Object.entries(NW_PREF_FIELDS)){
  const v=value.fields[id];
  if(typeof spec.value==='boolean'){if(typeof v!=='boolean')throw Error('Invalid preference: '+id);out.fields[id]=v;}
  else if(spec.options){if(!spec.options.includes(v))throw Error('Invalid preference: '+id);out.fields[id]=v;}
  else{const n=typeof v==='string'&&v.length<=24&&v.trim()!==''?Number(v):NaN;
   if(!Number.isFinite(n)||n<spec.min||n>spec.max||(spec.integer&&!Number.isInteger(n))||(id==='nw-snap-pixel-cap'&&n===1))throw Error('Invalid preference: '+id);
   out.fields[id]=String(n);
  }
 }
 return out;
}
export function nwPreferenceDirection(keys,key){
 for(const [name,vector] of [['up',[0,1]],['down',[0,-1]],['left',[-1,0]],['right',[1,0]]]){
  if(keys[name].split(',').includes(key))return vector;
 }
 return null;
}
export function nwPreferenceLabel(key){
 return key.split(',').map(k=>k.startsWith('arrow')?'Arrow '+k.slice(5).toUpperCase():k.toUpperCase()).join(' / ');
}
export function nwLoadPreferences(storage){
 try{const raw=storage().getItem(NW_PREF_KEY);if(raw===null)return {value:nwPreferenceDefaults(),message:''};
  if(typeof raw!=='string'||raw.length>NW_PREF_LIMIT)throw Error('Preference size');
  return {value:nwValidatePreferences(JSON.parse(raw)),message:'Saved preferences loaded'};
 }catch{return {value:nwPreferenceDefaults(),message:'Saved preferences unavailable or invalid; defaults used'};}
}
export function nwSavePreferences(storage,value){
 const valid=nwValidatePreferences(value),raw=JSON.stringify(valid);
 if(raw.length>NW_PREF_LIMIT)throw Error('Preference size');
 try{storage().setItem(NW_PREF_KEY,raw);return true;}catch{return false;}
}
