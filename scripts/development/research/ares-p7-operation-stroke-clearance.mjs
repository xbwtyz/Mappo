import {fixedOutlineSegment} from './ares-p7-operation-fixed-boundary.mjs';
import {STREET_WIDTHS,STREET_EDGE_WIDTH,segmentDistance} from '../../../src/core/placement.js';
const eps=1e-6;
export function strokeFits(a,z,radius,ring,b){
 if(!Number.isFinite(radius)||radius<=0)throw Error('Invalid road stroke radius');
 if(!fixedOutlineSegment(a,z,ring,b))return false;
 for(let i=0;i<ring.length;i++){b.spend();if(segmentDistance(a,z,ring[i],ring[(i+1)%ring.length])<radius-eps)return false;}
 return true;
}
export function strokeSupport(a,z,radius){
 // Convex hull of endpoint squares conservatively contains a round-capped stroke.
 const d=radius+1e-4;return [a,z].flatMap(p=>[-d,d].flatMap(x=>[-d,d].map(y=>({x:p.x+x,y:p.y+y}))));
}
export function boundingRectangle(points,b){
 b.spend(Math.max(1,points.length));let x0=Infinity,y0=Infinity,x1=-Infinity,y1=-Infinity;
 for(const p of points){x0=Math.min(x0,p.x);x1=Math.max(x1,p.x);y0=Math.min(y0,p.y);y1=Math.max(y1,p.y);}
 return [{x:x0,y:y0},{x:x1,y:y0},{x:x1,y:y1},{x:x0,y:y1}];
}
