import { NwDiagnosticError } from './world-diagnostic.js';
import { nwGroupCanonicalSort } from './world-group-intent.js';
import { nwGeometryWorldPolygons } from './world-geometry.js';
import { NW_LIMITS, nwParseAddress } from './world-structure.js';

const nwRotationDegreesToRadians = Math.PI / 180;

function nwRotationFail(message, code = 'INVALID_INPUT', id) {
  throw new NwDiagnosticError(code, 'Native rotation: ' + message,
    id ? { affectedRecordIds: [id] } : {});
}

// A custom pivot is an explicit, immutable planar world point, not a saved field.
export function nwNormalizeTransformPivot(p,meter){
  meter.spend();
  if(!p||typeof p!=='object'||![Object.prototype,null].includes(Object.getPrototypeOf(p))||
     Reflect.ownKeys(p).length!==2||['x','y'].some(k=>{
      const d=Object.getOwnPropertyDescriptor(p,k);
      return !d?.enumerable||!Object.hasOwn(d,'value')||!Number.isFinite(d.value)||Math.abs(d.value)>NW_LIMITS.coordinate;
     })) nwRotationFail('invalid custom pivot');
  return Object.freeze({x:p.x||0,y:p.y||0});
}
export function nwNormalizeRotationIntent(request, meter) {
  meter.spend();
  const keys = ['operation', 'targetIds', 'angleDegrees'];
  if(request&&Object.hasOwn(request,'pivot'))keys.push('pivot');
  if(request&&Object.hasOwn(request,'allowAccessLoss'))keys.push('allowAccessLoss');
  if (!request || typeof request !== 'object' ||
      ![Object.prototype, null].includes(Object.getPrototypeOf(request)) ||
      Reflect.ownKeys(request).length !== keys.length || keys.some(key => {
        const descriptor = Object.getOwnPropertyDescriptor(request, key);
        return !descriptor?.enumerable || !Object.hasOwn(descriptor, 'value');
      })) nwRotationFail('invalid intent fields');

  if(Object.hasOwn(request,'allowAccessLoss')&&typeof request.allowAccessLoss!=='boolean')nwRotationFail('invalid access loss permission');
  const { operation, targetIds, angleDegrees } = request;
  if (operation !== 'rotate') nwRotationFail('unsupported operation', 'UNSUPPORTED_CAPABILITY');
  if (!Number.isFinite(angleDegrees) || Math.abs(angleDegrees) > 360) {
    nwRotationFail('angle must be finite and within one revolution');
  }
  let angle = angleDegrees % 360;
  if (angle >= 180) angle -= 360;
  if (angle < -180) angle += 360;
  if (angle * nwRotationDegreesToRadians === 0) nwRotationFail('rotation angle resolves to zero');

  if (!Array.isArray(targetIds) || Object.getPrototypeOf(targetIds) !== Array.prototype ||
      targetIds.length < 1 || targetIds.length > NW_LIMITS.entities) nwRotationFail('invalid target list');
  meter.spend(targetIds.length);
  if (Reflect.ownKeys(targetIds).length !== targetIds.length + 1) nwRotationFail('invalid target list fields');
  const unique = new Set();
  for (let index = 0; index < targetIds.length; index++) {
    meter.spend();
    const descriptor = Object.getOwnPropertyDescriptor(targetIds, String(index));
    if (!descriptor?.enumerable || !Object.hasOwn(descriptor, 'value')) nwRotationFail('invalid target ID');
    const id = descriptor.value;
    nwParseAddress(id);
    if (unique.has(id)) nwRotationFail('duplicate selected root', 'INVALID_INPUT', id);
    unique.add(id);
  }
  const ids = Object.freeze(nwGroupCanonicalSort(unique, id => id, meter));
  return Object.freeze({ operation, targetIds: ids, angleDegrees: angle,...(Object.hasOwn(request,'pivot')?{pivot:nwNormalizeTransformPivot(request.pivot,meter)}:{}),...(request.allowAccessLoss===true?{allowAccessLoss:true}:{}) });
}

// Resolve the pivot from selected roots in the accepted project. Companions
// discovered during recovery cannot shift the requested rotation.
export function nwResolveRotationPivot(project, intent, meter) {
  const entities = new Map();
  for (const entity of project.world.entities) {
    meter.spend();
    entities.set(entity.id, entity);
  }
  let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
  function include({ x, y }) {
    meter.spend();
    minX = Math.min(minX, x);
    minY = Math.min(minY, y);
    maxX = Math.max(maxX, x);
    maxY = Math.max(maxY, y);
  }
  for (const id of intent.targetIds) {
    meter.spend();
    const entity = entities.get(id);
    if (!entity) nwRotationFail('unknown selected root', 'INVALID_INPUT', id);
    switch (entity.kind) {
      case 'region':
      case 'settlement':
      case 'parcel':
      case 'building':
        for (const { outer } of nwGeometryWorldPolygons(entity, meter)) {
          for (const point of outer) include(point);
        }
        break;
      case 'road':
        include(entities.get(entity.payload.startId).geometry.position);
        for (const point of entity.geometry.interior) include(point);
        include(entities.get(entity.payload.endId).geometry.position);
        break;
      case 'junction':
        if (intent.targetIds.length === 1) {
          nwRotationFail('a junction needs a pivot away from its own position', 'UNSUPPORTED_CAPABILITY', id);
        }
        include(entity.geometry.position);
        break;
      default:
        nwRotationFail('unsupported selected root', 'UNSUPPORTED_CAPABILITY', id);
    }
  }
  return Object.hasOwn(intent,'pivot')?nwNormalizeTransformPivot(intent.pivot,meter):Object.freeze({ x: (minX + maxX) / 2 || 0, y: (minY + maxY) / 2 || 0 });
}

// Reduce the normalized degree angle to at most 45 degrees. The fixed Taylor
// terms have a truncation error below binary64 rounding at this range and
// give exact basis vectors for quarter turns without platform trig calls.
export function nwCreateRotation(intent, pivot, meter) {
  meter.spend();
  const { angleDegrees } = intent;
  const quadrant = Math.round(angleDegrees / 90);
  const radians = (angleDegrees - 90 * quadrant) * nwRotationDegreesToRadians;
  const square = -(radians * radians);
  let sin = radians, cos = 1, sinTerm = radians, cosTerm = 1;
  for (let term = 1; term <= 8; term++) {
    meter.spend();
    const order = 2 * term;
    sinTerm *= square / (order * (order + 1));
    cosTerm *= square / ((order - 1) * order);
    sin += sinTerm;
    cos += cosTerm;
  }
  const bases = [[cos, sin], [-sin, cos], [-cos, -sin], [sin, -cos]];
  const [xBasis, yBasis] = bases[(quadrant + 4) % 4];
  return Object.freeze({
    pivot: Object.freeze({ x: pivot.x, y: pivot.y }),
    radians: angleDegrees * nwRotationDegreesToRadians,
    cos: xBasis || 0,
    sin: yBasis || 0
  });
}

export function nwRotatePoint(point, rotation, meter) {
  meter.spend();
  const { pivot, cos, sin } = rotation;
  const dx = point.x - pivot.x, dy = point.y - pivot.y;
  const x = pivot.x + (cos * dx - sin * dy);
  const y = pivot.y + (sin * dx + cos * dy);
  if (!Number.isFinite(x) || !Number.isFinite(y)) {
    nwRotationFail('non-finite transformed point', 'INTERNAL_VERIFICATION_DEFECT');
  }
  if (Math.abs(x) > NW_LIMITS.coordinate || Math.abs(y) > NW_LIMITS.coordinate) {
    nwRotationFail('coordinate outside world envelope', 'GEOMETRIC_CONFLICT');
  }
  return { ...point, x: x || 0, y: y || 0 };
}

export function nwRotateOrientation(orientation, rotation, meter) {
  meter.spend();
  const angle = orientation + rotation.radians;
  if (angle >= Math.PI) return angle - 2 * Math.PI;
  if (angle < -Math.PI) return angle + 2 * Math.PI;
  return angle || 0;
}
