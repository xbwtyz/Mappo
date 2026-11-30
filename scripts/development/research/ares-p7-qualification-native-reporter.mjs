// Native event evidence independent of emitted score records.
// Capture failed native assertions (including non-case wrapper failures) so
// a red qualification cannot lose its underlying diagnostic.
function describeError(error,depth=0){
 if(!error||depth>=4)return null;
 const out={name:String(error.name??'Error'),message:String(error.message??error),stack:typeof error.stack==='string'?error.stack:null,code:error.code??null,failureType:error.failureType??null};
 if(error.cause)out.cause=describeError(error.cause,depth+1);
 return out;
}
export default async function* nativeReporter(source){
 for await(const event of source){
  if(!['test:pass','test:fail'].includes(event.type))continue;
  const d=event.data;
  const isCase=d.name.startsWith('Schema 11 CD-4/CD-5 physical scheduling ');
  // Keep unexpected failure events too. The independent success inventory
  // remains exact; non-case pass events are still excluded.
  if(!isCase&&event.type!=='test:fail')continue;
  yield JSON.stringify({type:event.type,name:d.name,skip:d.skip??false,todo:d.todo??false,...(event.type==='test:fail'?{error:describeError(d.details?.error)}:{})})+'\n';
 }
}
