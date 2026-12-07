export function fluentReceiptFixture(inputSha256){
 const first=['group-buildings-8','rotate-parcel-15','resize-parcel','vertex-parcel','split-local','road-width','road-bend','junction-create','road-draw','land-create','move-region','move-settlement','container-create','copy-functional','direct-far'],tail=['direct-far','move-region','vertex-parcel','road-width','container-create'];
 return {version:1,status:'passed',buildings:2048,inputSha256,retained:32,consumedAllocation:true,invalidImport:true,reopened:true,archiveBytes:1,rows:Array.from({length:40},(_,i)=>({step:i+1,id:i<15?first[i]:tail[(i-15)%5],status:'passed',cancel:true,consent:true,stale:true,work:{review:{success:true,limit:2000000,spent:1},apply:{success:true,limit:4000000,spent:1}},history:{undo:Math.min(i+1,32),redo:0,limit:32,bytes:1,byteLimit:16777216},times:{firstReview:1,repeatReview:1,apply:1}})),proofs:Array.from({length:8},(_,i)=>({step:(i+1)*5,status:'passed',work:{limit:6000000,spent:1}})),replays:Array.from({length:64},(_,i)=>({direction:i<32?'undo':'redo',step:i%32+1,exact:true,elapsedMs:1}))};
}

// Test harness dispatch mirrors the existing editor integration for these cases.
export function reviewFluencyHost(h,q){
 if(!q.operation)return h.previewCoordinated(q);
 if(q.operation==='replicate')return h.previewReplication(q);
 if(q.operation==='group-translate'){const {allowClearance,directOnly,...intent}=q;return h.previewGroup(intent,allowClearance,directOnly);}
 if(q.operation==='rotate'){const {allowClearance,...intent}=q;return h.previewRotation(intent,allowClearance);}
 if(q.operation==='scale')return h.previewScale(q);
 if(q.operation==='vertex-move')return h.previewVertex(q);
 if(q.operation==='translate-direct'){const {operation,...intent}=q;return h.previewMove(intent);}
 if(q.operation==='create'||q.operation==='container-create')return h.previewLand(q);
 return h.previewRoad(q);
}
