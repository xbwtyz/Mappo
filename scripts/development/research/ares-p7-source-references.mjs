// An index of source strings and their exact original traversal positions.
// It does not classify references or grant retirement authority. Callers feed
// matches through their unchanged road/node protection policies.
export const P7_REFERENCE_LIMITS=Object.freeze({records:100000,chars:4000000});
export function createP7SourceReferenceMemo(){
 let boundCity=null,index=null,disabled=false,builds=0,completedBuilds=0,hits=0,queries=0,fallbacks=0,work=0,records=0,chars=0;
 return Object.freeze({
  query(city,ids,budget){
   const start=budget.snapshot().work;queries++;
   try{
    if(!ids.size)return [];
    if(disabled||!Object.isFrozen(city)||boundCity&&boundCity!==city){fallbacks++;return null;}
    if(!index){
     builds++;const staged=new Map();let ordinal=0,count=0,size=0,unsupported=false;
     function scan(value,collection,owner,path){
      budget.spend();
      if(unsupported)return;
      if(typeof value==='string'){
       const length=value.length+collection.length+String(owner).length+path.length;
       budget.spend(Math.max(1,Math.ceil(length/64)));
       if(++count>P7_REFERENCE_LIMITS.records||(size+=length)>P7_REFERENCE_LIMITS.chars){unsupported=true;return;}
       if(!staged.has(value))staged.set(value,[]);
       staged.get(value).push(Object.freeze({value,collection,owner,path,ordinal:ordinal++}));
      }else if(value&&typeof value==='object'){
       if(!Object.isFrozen(value)){unsupported=true;return;}
       for(const [key,child] of Object.entries(value)){if(unsupported)break;scan(child,collection,owner,path?path+'.'+key:key);}
      }
     }
     for(const [collection,value] of Object.entries(city)){
      if(unsupported)break;
      if(Array.isArray(value)){
       if(!Object.isFrozen(value)){unsupported=true;break;}
       for(let i=0;i<value.length&&!unsupported;i++)scan(value[i],collection,value[i]?.id??String(i),'');
      }else scan(value,collection,value?.id??collection,'');
     }
     // No partial inventory escapes; use the original full census on any
     // unsupported/mutable/oversized tree. Budget exhaustion propagates.
     if(unsupported){disabled=true;fallbacks++;return null;}
     boundCity=city;index=staged;records=count;chars=size;completedBuilds++;
    }else hits++;
    const matches=[];
    for(const id of ids){budget.spend();for(const ref of index.get(id)??[]){budget.spend();matches.push(ref);}}
    budget.spend(Math.max(1,matches.length*Math.ceil(Math.log2(matches.length+1))));
    matches.sort((a,b)=>a.ordinal-b.ordinal);
    return Object.freeze(matches);
   }finally{work+=budget.snapshot().work-start;}
  },
  snapshot:()=>Object.freeze({builds,completedBuilds,hits,queries,fallbacks,work,records,chars})
 });
}

export function visitP7SourceReferences(city,ids,budget,memo,visitor){
 const matches=memo?.query(city,ids,budget)??null;
 if(matches){for(const ref of matches)visitor(ref.value,ref.collection,ref.owner,ref.path);return;}
 for(const [collection,value] of Object.entries(city)){
  if(Array.isArray(value))for(let i=0;i<value.length;i++)visitor(value[i],collection,value[i]?.id??String(i),'');
  else visitor(value,collection,value?.id??collection,'');
 }
}
