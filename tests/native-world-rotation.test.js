import test from 'node:test';
import assert from 'node:assert/strict';
import { nwGenerateTown } from '../src/native/town-generator.js';
import { nwGeometryWorldPolygons } from '../src/native/world-geometry.js';
import { NW_LIMITS, nwCreateStructureMeter } from '../src/native/world-structure.js';
import {
  nwNormalizeRotationIntent, nwResolveRotationPivot, nwCreateRotation,
  nwRotatePoint, nwRotateOrientation
} from '../src/native/world-rotation.js';

const worldNamespace = 'fedcba9876543210fedcba9876543210';
const allocationNamespace = '0123456789abcdef0123456789abcdef';
const city = () => nwGenerateTown({
  preset: 'small', seed: 42, name: 'Royal Rotation', worldNamespace, allocationNamespace
}).project;
const request = (targetIds, angleDegrees = 90) => ({ operation: 'rotate', targetIds, angleDegrees });
const targetId = number => 'e:' + allocationNamespace + ':' + number;
const diagnostic = code => error => error.diagnostic?.code === code;

test('rotation intent retains one canonical angle and immutable root order', () => {
  const a = targetId(1), b = targetId(2), meter = nwCreateStructureMeter();
  const input = request([b, a], -270);
  const intent = nwNormalizeRotationIntent(input, meter);
  assert.deepEqual(intent, request([a, b], 90));
  assert.deepEqual(input, request([b, a], -270));
  assert(Object.isFrozen(intent) && Object.isFrozen(intent.targetIds));
  assert.deepEqual(nwNormalizeRotationIntent(request([a], 180), meter), request([a], -180));
  assert.deepEqual(nwNormalizeRotationIntent(request([a], -0.00001), meter), request([a], -0.00001));

  const accessorList = [a];
  Object.defineProperty(accessorList, '0', { get() { throw Error('unexpected getter'); } });
  const invalid = [request([]), request([a, a]), request([, a]), request(accessorList), request(['invalid']),
    ...[0, -0, 360, -360, 361, NaN, Infinity, Number.MIN_VALUE, '90'].map(angle => request([a], angle)),
    { ...request([a]), pivot: { x: 0, y: 0, z: 0 } }];
  for (const input of invalid) assert.throws(() => nwNormalizeRotationIntent(input, meter), diagnostic('INVALID_INPUT'));
});

test('positive turns are counterclockwise in world coordinates and quarters preserve exact basis vectors', () => {
  const meter = nwCreateStructureMeter(), pivot = { x: 10, y: 20 }, point = { x: 14, y: 23, z: 0 };
  const expected = [[90, { x: 7, y: 24, z: 0 }], [-90, { x: 13, y: 16, z: 0 }], [180, { x: 6, y: 17, z: 0 }]];
  for (const [angle, result] of expected) {
    const rotation = nwCreateRotation(nwNormalizeRotationIntent(request([targetId(1)], angle), meter), pivot, meter);
    assert.deepEqual(nwRotatePoint(point, rotation, meter), result);
    assert.deepEqual(nwRotatePoint(pivot, rotation, meter), pivot);
    assert(!Object.is(rotation.cos, -0) && !Object.is(rotation.sin, -0));
  }
  const rotation = nwCreateRotation(nwNormalizeRotationIntent(request([targetId(1)]), meter), pivot, meter);
  assert.equal(nwRotateOrientation(Math.PI / 2, rotation, meter), -Math.PI);
  assert.equal(nwRotateOrientation(-Math.PI / 2, rotation, meter), 0);
  pivot.x = 999;
  assert.deepEqual(rotation.pivot, { x: 10, y: 20 });
  assert.deepEqual(point, { x: 14, y: 23, z: 0 });
});

test('arbitrary angles preserve rigid geometry to binary64 precision and refuse world overflow', () => {
  const meter = nwCreateStructureMeter(), id = targetId(1);
  for (const angle of [-179.99, -136.25, -46, -45, -0.01, 23.5, 45, 137.125, 179.5]) {
    const q = nwNormalizeRotationIntent(request([id], angle), meter);
    const rotation = nwCreateRotation(q, { x: 0, y: 0 }, meter), point = nwRotatePoint({ x: 3, y: 4 }, rotation, meter);
    const radians = angle * Math.PI / 180;
    assert(Math.abs(rotation.cos - Math.cos(radians)) < 1e-15, `cosine at ${angle}°`);
    assert(Math.abs(rotation.sin - Math.sin(radians)) < 1e-15, `sine at ${angle}°`);
    assert(Math.abs(Math.hypot(point.x, point.y) - 5) < 4e-15, `distance at ${angle}°`);
  }
  const rotation = nwCreateRotation(nwNormalizeRotationIntent(request([id]), meter), { x: 1, y: 0 }, meter);
  assert.throws(() => nwRotatePoint({ x: 0, y: -NW_LIMITS.coordinate }, rotation, meter), diagnostic('GEOMETRIC_CONFLICT'));
});

test('accepted geometry defines building, road and group pivots without introducing companion effects', () => {
  const project = city(), before = structuredClone(project), meter = nwCreateStructureMeter();
  const entities = project.world.entities;
  const building = entities.find(entity => entity.kind === 'building');
  const parcel = entities.find(entity => entity.kind === 'parcel');
  const road = entities.find(entity => entity.kind === 'road');
  const start = entities.find(entity => entity.id === road.payload.startId);
  const end = entities.find(entity => entity.id === road.payload.endId);
  const pivot = ids => nwResolveRotationPivot(project, nwNormalizeRotationIntent(request(ids), meter), meter);
  const { x, y } = building.geometry.transform;
  const outer = building.geometry.polygons[0].outer;
  assert.deepEqual(pivot([building.id]), { x: x + outer[2].x / 2, y: y + outer[2].y / 2 });
  assert.deepEqual(pivot([road.id]), {
    x: (start.geometry.position.x + end.geometry.position.x) / 2,
    y: (start.geometry.position.y + end.geometry.position.y) / 2
  });
  assert.deepEqual(pivot([road.id, start.id]), pivot([road.id]));
  const ids = [road.id, parcel.id, building.id], group = pivot(ids);
  assert.deepEqual(pivot([...ids].reverse()), group);
  const reordered = structuredClone(project);
  reordered.world.entities.reverse();
  assert.deepEqual(nwResolveRotationPivot(reordered, nwNormalizeRotationIntent(request(ids), meter), meter), group);
  assert.throws(() => pivot([start.id]), diagnostic('UNSUPPORTED_CAPABILITY'));
  for (const kind of ['region', 'settlement']) {
    const territory = entities.find(entity => entity.kind === kind);
    assert(territory, 'expected generated ' + kind);
    const points = nwGeometryWorldPolygons(territory, nwCreateStructureMeter()).flatMap(poly => poly.outer);
    assert(points.length >= 3);
    assert.deepEqual(pivot([territory.id]), {
      x: (Math.min(...points.map(p => p.x)) + Math.max(...points.map(p => p.x))) / 2 || 0,
      y: (Math.min(...points.map(p => p.y)) + Math.max(...points.map(p => p.y))) / 2 || 0
    });
  }
  const access = entities.find(entity => !['parcel','building','road','junction','region','settlement'].includes(entity.kind));
  assert(access, 'expected an unsupported generated root');
  assert.throws(() => pivot([access.id]), diagnostic('UNSUPPORTED_CAPABILITY'));
  assert.throws(() => pivot([targetId(999)]), diagnostic('INVALID_INPUT'));
  assert.deepEqual(project, before);
});

test('normalization, pivot and all rotation arithmetic spend from one supplied meter', () => {
  const project = city(), [a, b] = project.world.entities.filter(entity => entity.kind === 'parcel');
  function evaluate(ids, meter) {
    const intent = nwNormalizeRotationIntent(request(ids, 42.5), meter);
    const pivot = nwResolveRotationPivot(project, intent, meter);
    const rotation = nwCreateRotation(intent, pivot, meter);
    return nwRotatePoint(a.geometry.polygons[0].outer[0], rotation, meter);
  }
  const meter = nwCreateStructureMeter(), expected = evaluate([a.id, b.id], meter), { spent } = meter.snapshot();
  const exact = nwCreateStructureMeter(spent);
  assert.deepEqual(evaluate([b.id, a.id], exact), expected);
  assert.equal(exact.snapshot().remaining, 0);
  assert.throws(() => evaluate([a.id, b.id], nwCreateStructureMeter(spent - 1)), diagnostic('RESOURCE_EXHAUSTED'));
});

test('explicit rotation pivot is immutable and validated without bypassing root eligibility',()=>{
 const project=city(),parcel=project.world.entities.find(e=>e.kind==='parcel'),p={x:4,y:7},m=nwCreateStructureMeter();
 const intent=nwNormalizeRotationIntent({...request([parcel.id]),pivot:p},m);
 p.x=99;assert(Object.isFrozen(intent.pivot));assert.deepEqual(intent.pivot,{x:4,y:7});
 assert.deepEqual(nwResolveRotationPivot(project,intent,m),{x:4,y:7});
 for(const pivot of [null,{}, {x:Infinity,y:0},{x:NW_LIMITS.coordinate+1,y:0},{x:0,y:0,z:0},Object.defineProperty({y:0},'x',{enumerable:true,get(){throw Error('getter');}})])
  assert.throws(()=>nwNormalizeRotationIntent({...request([parcel.id]),pivot},m),diagnostic('INVALID_INPUT'));
 assert.throws(()=>nwResolveRotationPivot(project,{targetIds:[targetId(999)],pivot:{x:0,y:0}},m),diagnostic('INVALID_INPUT'));
});
