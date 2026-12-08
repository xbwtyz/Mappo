// RW-01 staged shared portable-data foundation. No accepted-world publisher.
// Scanner preserves the existing native archive grammar and bounds. RW-02/04
// integration must reconcile this staging adapter with the active reader.
import {NW_ARCHIVE_LIMITS} from '../engine/world-archive.js';
import {nwIsNativeWorkMeter} from '../engine/world-structure.js';
import {NwDiagnosticError} from '../engine/world-diagnostic.js';
const NW_BAD_KEYS=new Set(['__proto__','constructor','prototype']);
function nwArchiveFail(message,code='INVALID_INPUT'){throw new NwDiagnosticError(code,'Royal Waters portable data: '+message,{},'waters');}
function nwArchiveUnicode(s){
 for(let i=0;i<s.length;i++){
  const c=s.charCodeAt(i);
  if(c>=0xd800&&c<=0xdbff){const n=s.charCodeAt(++i);if(!(n>=0xdc00&&n<=0xdfff))nwArchiveFail('unpaired surrogate');}
  else if(c>=0xdc00&&c<=0xdfff)nwArchiveFail('unpaired surrogate');
 }
 return s;
}
export function nwReadPortableData(bytes,m){
 if(!nwIsNativeWorkMeter(m))nwArchiveFail('native meter required');
 if(!(bytes instanceof Uint8Array)||bytes.byteLength<1||bytes.byteLength>NW_ARCHIVE_LIMITS.bytes)nwArchiveFail('file byte limit');
 m.spend(Math.ceil(bytes.byteLength/64));
 let text;
 try{text=new TextDecoder('utf-8',{fatal:true,ignoreBOM:true}).decode(bytes);}catch{nwArchiveFail('invalid UTF-8');}
 let i=0,values=0;
 function space(){while(i<text.length&&(text[i]===' '||text[i]==='\t'||text[i]==='\r'||text[i]==='\n'))i++;}
 function string(){
  m.spend();
  if(text[i]!=='"')nwArchiveFail('expected string');
  const start=i++;
  while(i<text.length){
   if(i-start>NW_ARCHIVE_LIMITS.token)nwArchiveFail('string token limit','RESOURCE_EXHAUSTED');
   const ch=text[i++];
   if(ch==='"'){
    let s;
    try{s=JSON.parse(text.slice(start,i));}catch{nwArchiveFail('invalid string');}
    return nwArchiveUnicode(s);
   }
   if(ch==='\\'){if(i>=text.length)break;i++;}
   else if(ch.charCodeAt(0)<32)nwArchiveFail('control character');
  }
  nwArchiveFail('unterminated string');
 }
 const number=/-?(?:0|[1-9]\d*)(?:\.\d+)?(?:[eE][+-]?\d+)?/y;
 function value(depth){
  m.spend();
  if(depth>NW_ARCHIVE_LIMITS.depth||++values>NW_ARCHIVE_LIMITS.values)nwArchiveFail('JSON depth or value limit','RESOURCE_EXHAUSTED');
  space();const ch=text[i];
  if(ch==='"')return string();
  if(ch==='{'){
   i++;space();const out={},seen=new Set();
   if(text[i]==='}'){i++;return out;}
   while(true){
    space();const k=string();
    if(NW_BAD_KEYS.has(k))nwArchiveFail('unsafe object key');
    if(seen.has(k))nwArchiveFail('duplicate object key: '+k);
    seen.add(k);space();if(text[i++]!==':')nwArchiveFail('expected colon');
    out[k]=value(depth+1);space();
    const end=text[i++];if(end==='}')return out;if(end!==',')nwArchiveFail('expected object delimiter');
   }
  }
  if(ch==='['){
   i++;space();const out=[];
   if(text[i]===']'){i++;return out;}
   while(true){
    out.push(value(depth+1));space();
    const end=text[i++];if(end===']')return out;if(end!==',')nwArchiveFail('expected array delimiter');
   }
  }
  for(const [word,v] of [['true',true],['false',false],['null',null]])if(text.startsWith(word,i)){i+=word.length;return v;}
  number.lastIndex=i;const match=number.exec(text);
  if(!match||match[0].length>NW_ARCHIVE_LIMITS.token)nwArchiveFail('invalid or oversized number/value');
  i=number.lastIndex;const n=Number(match[0]);
  if(!Number.isFinite(n)||Object.is(n,-0))nwArchiveFail('nonfinite or negative-zero number');
  return n;
 }
 const result=value(0);space();if(i!==text.length)nwArchiveFail('trailing data');
 return result;
}

export function nwOwnPortableData(value,m){
 if(!nwIsNativeWorkMeter(m))nwArchiveFail('native meter required');
 let count=0,size=0;const seen=new Set(),encoder=new TextEncoder();
 const charge=(value)=>{const bytes=encoder.encode(value).length;m.spend(Math.max(1,Math.ceil(bytes/64)));size+=bytes;if(size>NW_ARCHIVE_LIMITS.bytes)nwArchiveFail('file byte limit','RESOURCE_EXHAUSTED');};
 function copy(v,depth){
  m.spend();if(++count>NW_ARCHIVE_LIMITS.values||depth>NW_ARCHIVE_LIMITS.depth)nwArchiveFail('output depth or value limit','RESOURCE_EXHAUSTED');
  if(v===null||typeof v==='boolean'){charge(JSON.stringify(v));return v;}
  if(typeof v==='number'){if(!Number.isFinite(v)||Object.is(v,-0))nwArchiveFail('invalid number');charge(JSON.stringify(v));return v;}
  if(typeof v==='string'){nwArchiveUnicode(v);if(v.length>NW_ARCHIVE_LIMITS.token||JSON.stringify(v).length>NW_ARCHIVE_LIMITS.token)nwArchiveFail('string token limit','RESOURCE_EXHAUSTED');charge(JSON.stringify(v));return v;}
  if(!v||typeof v!=='object'||!(Array.isArray(v)?Object.getPrototypeOf(v)===Array.prototype:[Object.prototype,null].includes(Object.getPrototypeOf(v))))nwArchiveFail('plain data required');
  if(seen.has(v))nwArchiveFail('cyclic data');seen.add(v);
  const array=Array.isArray(v),keys=Reflect.ownKeys(v),out=array?[]:{};charge(array?'[]':'{}');
  if(array&&(keys.length!==v.length+1||keys.some(k=>k!=='length'&&(typeof k!=='string'||! /^(0|[1-9][0-9]*)$/.test(k)||Number(k)>=v.length))))nwArchiveFail('dense array required');
  const names=array?keys.filter(k=>k!=='length'):keys;
  if(!array)names.sort((a,b)=>{m.spend();if(typeof a!=='string'||typeof b!=='string')nwArchiveFail('string keys required');return a<b?-1:a>b?1:0;});
  for(const [index,key] of names.entries()){m.spend();if(index)charge(',');if(!array&&typeof key==='string')charge(JSON.stringify(key)+':');if(typeof key!=='string'||NW_BAD_KEYS.has(key))nwArchiveFail('unsafe key');nwArchiveUnicode(key);if(JSON.stringify(key).length>NW_ARCHIVE_LIMITS.token)nwArchiveFail('key token limit');const d=Object.getOwnPropertyDescriptor(v,key);if(!d||!d.enumerable||!Object.hasOwn(d,'value'))nwArchiveFail('accessor or hidden property');out[key]=copy(d.value,depth+1);}
  seen.delete(v);return out;
 }
 return copy(value,0);
}
export function nwWritePortableData(value,m){
 const own=nwOwnPortableData(value,m),text=JSON.stringify(own),bytes=new TextEncoder().encode(text);m.spend(Math.max(1,Math.ceil(bytes.length/64)));if(bytes.length>NW_ARCHIVE_LIMITS.bytes)nwArchiveFail('file byte limit','RESOURCE_EXHAUSTED');return bytes;
}
