// RE-02. Schedule whole verified groups. The worker name never selects the
// browser for a 2K imagery session. Its own engine and layout do.
import assert from 'node:assert/strict';

export const canvasIds=Object.freeze([
 '08b','08c','08d','08e','09a','09b1','09c1','09c2','09b2','09b3','09b4','09c3a'
]);

const supplementDestinations={
 chromium:{
  '08b':'village','08c':'village','08d':'village','08e':'village',
  '09a':'sparse','09b1':'connected','09c1':'sparse','09b2':'sparse'
 },
 firefox:{
  '08b':'village','08c':'irregular','08e':'sparse',
  '09a':'irregular','09b1':'irregular','09c1':'irregular','09c2':'irregular','09b2':'sparse'
 }
};

export function canvasLane(id,engine,group){
 assert(['chromium','firefox'].includes(engine));
 assert(canvasIds.includes(id)||(id==='05'&&group==='api'));
 switch(group){
  case 'api':return engine==='firefox'?'palette-rp10-firefox-sparse':'current-api-chromium';
  case 'law':
   if(engine==='firefox'&&['09b1','09c1','09c2','09b2','09b3','09b4','09c3a'].includes(id))
    return 'current-blockers-firefox';
   return 'current-law-'+engine;
  case 'supplement':return 'palette-rp10-'+engine+'-'+(supplementDestinations[engine][id]??'supplement');
  default:throw Error('Unknown Canvas group '+group);
 }
}

// Sparse now runs both API and supplement checks for the same Canvas IDs.
// Preserve the engine/name uniqueness required by the timing verifier.
export function canvasTimingName({id,group}){
 if(id==='05')return 'rcv05RoadWitness';
 return 'qualifyRcv'+id+(group==='supplement'?'-supplement':'');
}

export function canvasAssignments(){
 const tasks=[];
 for(const engine of ['chromium','firefox']){
  for(const group of ['api','law','supplement']){
   for(const id of group==='api'?['05',...canvasIds]:canvasIds){
    const file='royal-canvas-rcv'+id+'-'+engine+(id==='05'?'':'-'+group)+'.json';
    tasks.push({id,engine,group,file,lane:canvasLane(id,engine,group)});
   }
  }
 }
 return tasks;
}

export function scheduledReceipts(imagery){
 return [...canvasAssignments(),...imagery.map(task=>({...task,
  file:'royal-imagery-2k-'+task.engine+'-'+task.layout+'.json'}))];
}

// Existing case verifiers still validate every payload. Also reject duplicate
// copies in an unexpected worker, even if the intended worker has a valid one.
export function verifyScheduledFiles(files,imagery){
 const expected=scheduledReceipts(imagery);
 assert.equal(expected.length,80);
 assert.equal(new Set(expected.map(t=>t.file)).size,80);
 const managed=/^(?:royal-canvas-rcv(?:05|08[b-e]|09)|royal-imagery-2k-).*\.json$/;
 const actual=files.filter(t=>managed.test(t.file));
 const key=t=>t.lane+'/'+t.file;
 assert.deepEqual(actual.map(key).sort(),expected.map(key).sort());
}
