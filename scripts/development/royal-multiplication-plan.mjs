// Deterministic owner-gated replication capacity study; not a production admission policy.
export const multiplicationCases=Object.freeze(['decorative','disconnected'].flatMap(cohort=>[
 ...Array.from({length:17},(_,i)=>({cohort,count:256+16*i,background:0})),
 ...[128,256].flatMap(count=>[256,512].map(background=>({cohort,count,background})))
]).map(Object.freeze));
export const multiplicationKey=r=>r.cohort+':'+r.count+':'+r.background;
