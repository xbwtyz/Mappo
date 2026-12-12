// Node and the independent verifier may use different checkout directories.
import {relative,resolve,sep} from 'node:path';

export default async function* fastReporter(events){
 for await(const {type,data} of events){
  if(!['test:pass','test:fail'].includes(type))continue;
  // Keep the whole repo-relative path. A foreign file retains its ../ prefix
  // and cannot match a selected test with the same basename.
  const file=data.file?relative(process.cwd(),resolve(data.file)).split(sep).join('/'):null;
  const name=data.file&&data.name===data.file?file:data.name;
  yield JSON.stringify({event:type,name,file,nesting:data.nesting??0,skip:!!data.skip,todo:!!data.todo})+'\n';
 }
}
