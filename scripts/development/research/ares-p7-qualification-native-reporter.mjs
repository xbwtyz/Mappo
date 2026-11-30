// Native event evidence independent of the tournament's emitted score records.
export default async function* nativeReporter(source){
 for await(const event of source){
  if(!['test:pass','test:fail'].includes(event.type))continue;
  const d=event.data;
  // All actual case tests are top-level, with the exact registered title.
  // Ignore only the native file wrapper event, if present; child exit is also checked.
  if(!d.name.startsWith('Schema 11 CD-4/CD-5 physical scheduling '))continue;
  yield JSON.stringify({type:event.type,name:d.name,skip:d.skip??false,todo:d.todo??false})+'\n';
 }
}
