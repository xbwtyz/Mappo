// Synthetic gesture scenes; no runtime limits, production generator or policy changes.
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {buildUnitedCityDocument} from './royal-connected-fixture.mjs';
import {coronationFixture} from './native-current-fixtures.mjs';
export const HANDS_ON_SCENES=Object.freeze(['connected','sparse','edited-courtyard']);
export async function handsOnScene(name){
 assert(HANDS_ON_SCENES.includes(name));const input=name==='connected'?buildUnitedCityDocument(256,{columns:4,capacityAudit:true}):await coronationFixture(name==='sparse'?'sparse':'complex');
 const es=input.document.project.world.entities,buildings=es.filter(e=>e.kind==='building'),parcels=es.filter(e=>e.kind==='parcel');assert.equal(buildings.length,2048);
 return {...input,name,inputSha256:createHash('sha256').update(JSON.stringify(input.document)).digest('hex'),targets:{building:input.requests.move.targetId,farBuilding:buildings.at(-1).id,parcel:parcels[0].id,parcelPair:parcels.slice(0,2).map(e=>e.id),region:es.find(e=>e.kind==='region').id,settlement:es.find(e=>e.kind==='settlement').id,road:input.requests.split.targetId},counts:{buildings:buildings.length,entities:es.length,relations:input.document.project.world.relations.length}};
}
