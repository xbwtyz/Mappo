// Reviewed one-line source mutations, never applied to the actual checkout.
export const mutants=Object.freeze([
 {id:'reverse-x',probe:'translate',path:'src/native/world-transformation.js',from:'return {...p,x:p.x+dx||0,y:p.y+dy||0};',to:'return {...p,x:p.x-dx||0,y:p.y+dy||0};'},
 {id:'ignore-orientation',probe:'rotate',path:'src/native/world-rotation.js',from:'const angle = orientation + rotation.radians;',to:'const angle = orientation;'},
 {id:'wrong-axis-scale',probe:'scale',path:'src/native/world-scale.js',from:'y=pivot.y+(point.y-pivot.y)*factorY;',to:'y=pivot.y+(point.y-pivot.y)*factor;'},
 {id:'allow-building-overlap',probe:'collision',path:'src/native/world-geometry.js',from:"if(nwGeoPolygonsMeet(p,q,m))nwGeoFail('building overlap or touch'",to:"if(false&&nwGeoPolygonsMeet(p,q,m))nwGeoFail('building overlap or touch'"},
 // Both connection enumeration and terminal clearance use this predicate.
 // Mutate the shared coincidence invariant, not just one redundant caller.
 {id:'ignore-road-station',probe:'station',path:'src/native/world-relationships.js',from:'function nwLawClose(a,b){return nwLawDistance(a,b)<=NW_ACCESS_TOL;}',to:'function nwLawClose(a,b){return true;}'},
 {id:'discard-undo',probe:'undo',path:'src/native/preview-host.js',from:"undo(){return replay('undo');}",to:"undo(){return accepted;}"},
 {id:'ignore-hard-lock',probe:'lock',path:'src/native/world-authority.js',from:"if(hard.length)return nwAuthResult(false,'hard-lock',new Set(hard));",to:"if(false&&hard.length)return nwAuthResult(false,'hard-lock',new Set(hard));"},
 {id:'ignore-consent',probe:'consent',path:'src/native/preview-host.js',from:"if(!Array.isArray(approvedIds)||approvedIds.length!==expected.length||approvedIds.some((id,i)=>id!==expected[i]))throw new NwDiagnosticError('CONSENT_REQUIRED'",to:"if(false&&(!Array.isArray(approvedIds)||approvedIds.length!==expected.length||approvedIds.some((id,i)=>id!==expected[i])))throw new NwDiagnosticError('CONSENT_REQUIRED'"},
 {id:'retain-canceled-review',probe:'stale',path:'src/native/preview-host.js',from:'cancelMove(){pending=null;resetIndex();}',to:'cancelMove(){resetIndex();}'}
]);
