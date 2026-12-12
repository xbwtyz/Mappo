// SP09 and BT09 applied cities captured at b6be529, before versioned placement.
// The fixtures are real exports. Never relabel a live source for an older reader.
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';

const archives={
 SP09:['preset','eaf02300c2ec3054d4c3c645c4d42b4c27305f2c761fa98c32e330ce9103594a'],
 BT09:['theme','972fdb76a5f8aa4de3346af91b0bd8a2b4cf0fd61fd6d61ed0422e176412eb21']
};
export async function legacyScatterCity(id){
 const [name,digest]=archives[id];
 const file=new URL('../../tests/fixtures/royal-stewardship/rs05-'+name+'-legacy.json',import.meta.url);
 const data=await readFile(file);
 assert.equal(createHash('sha256').update(data).digest('hex'),digest,id+' RS-04 archive');
 return JSON.parse(data);
}

export async function verifyScatterReader({id,old,version,load,state,latest,detached,name}){
 const prior=await legacyScatterCity(id);
 const withoutVersions=(city,expected)=>{
  assert(city.scatter.sources.length>0);
  const sources=city.scatter.sources.map(({algorithm,...source})=>{
   assert.equal(algorithm,expected);
   return source;
  });
  return {...city,scatter:{...city.scatter,sources}};
 };
 assert.deepEqual(withoutVersions(latest,'grid-jitter-2'),withoutVersions(prior,'grid-jitter-1'));
 // Re-export through the current application, retaining every original source.
 await load(prior);
 const portable=await state();
 assert.deepEqual(portable,prior);
 assert.equal(await old.evaluate(()=>Mappo.apiVersion),version);
 const open=async(filename,doc)=>{
  const previous=await old.locator('#nw-status').textContent();
  await old.locator('#nw-open').setInputFiles({name:filename,mimeType:'application/json',buffer:Buffer.from(JSON.stringify(doc))});
  await old.waitForFunction(last=>document.getElementById('nw-status').textContent!==last,previous);
  return old.locator('#nw-status').textContent();
 };
 const read=()=>old.evaluate(()=>{
  const {savedAt,...city}=JSON.parse(Mappo.world.exportArchive());
  return {city,snapshot:Mappo.world.getSnapshot(),history:Mappo.edit.history()};
 });
 assert.equal(await open('Applied.json',portable),'Native archive opened');
 const supported=await read();
 const {savedAt,...expected}=prior;
 assert.deepEqual(supported.city,expected);
 assert.match(await open(name,detached),/unknown|unsupported|required capability/i);
 assert.deepEqual(await read(),supported);
 assert.equal(await open('Current.json',latest),'Scatter: unsupported algorithm');
 assert.deepEqual(await read(),supported);
 return {legacyRoundTrip:true,currentRefusedIntact:true};
}
