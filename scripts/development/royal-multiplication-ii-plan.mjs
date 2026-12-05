// Finite exact research plan. Copy size is roots, not total affected records.
export const multiplicationII=Object.freeze([
 ...['decorative','disconnected'].flatMap(cohort=>[128,256,448,512,768,1024,1536].map(count=>({cohort,count,background:0,kind:'capacity'}))),
 ...['decorative','disconnected'].flatMap(cohort=>Array.from({length:7},(_,i)=>800+i*32).map(count=>({cohort,count,background:0,kind:'census'}))),
 ...['decorative','disconnected'].flatMap(cohort=>[128,256,512].map(count=>({cohort,count,background:512,kind:'population'}))),
 ...[32,128,512].map(count=>({cohort:'irregular',count,background:0,kind:'shape'})),
 ...[32,256].map(count=>({cohort:'irregular',count,background:0,kind:'collision'})),
 ...[0,64].map(background=>({cohort:'connected',count:1,background,kind:'access'})),
 {cohort:'decorative',count:32,background:0,kind:'protected'}
].map(Object.freeze));
export const multiplicationIIKey=c=>[c.kind,c.cohort,c.count,c.background].join(':');
