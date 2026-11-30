// RC-01/02: deterministic, read-only renderer of detached research geometry.
// It does not validate a city, repair it, or grant any editing authority.
const escapeXml=value=>String(value).replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g,'\ufffd').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&apos;'}[c]));
const cmp=(a,b)=>a<b?-1:a>b?1:0;
const finitePoint=p=>p&&Number.isFinite(p.x)&&Number.isFinite(p.y)&&Math.abs(p.x)<=100000&&Math.abs(p.y)<=100000;
const validId=id=>typeof id==='string'&&id.length>0&&id.length<=200;
const num=n=>String(Number(n.toFixed(4)));
function index(records,kind){
 if(!Array.isArray(records))throw Error('Research '+kind+' array required.');
 const map=new Map();
 for(const r of records){if(!r||!validId(r.id)||map.has(r.id))throw Error('Invalid or duplicate '+kind+' ID.');map.set(r.id,r);}
 return map;
}
// Normalize only the geometry fields used by the existing city renderer.
// Canonical S10 regions take precedence over legacy footprint/holes.
export function researchLandGeometry(city){
 const layers={properties:[],plots:[],buildings:[]};
 let pointCount=0;
 const ring=points=>{
  if(!Array.isArray(points)||points.length<3||points.some(p=>!finitePoint(p)))throw Error('Invalid research land ring.');
  pointCount+=points.length;if(pointCount>500000)throw Error('Research land point limit exceeded.');
  return points;
 };
 for(const kind of Object.keys(layers)){
  const records=index(city[kind],kind);
  if(records.size>40000)throw Error('Research land record limit exceeded.');
  for(const item of records.values()){
   let rings;
   if(kind==='buildings'){
    const regions=item.geometry?.regions;
    if(regions!==undefined){
     if(!Array.isArray(regions)||!regions.length||regions.some(r=>!r||!['solid','void'].includes(r.kind)))throw Error('Invalid research building regions.');
     rings=regions.map(r=>ring(r.ring));
    }else{
     if(item.holes!==undefined&&!Array.isArray(item.holes))throw Error('Invalid research building holes.');
     rings=[ring(item.footprint),...(item.holes??[]).map(ring)];
    }
   }else rings=[ring(item.boundary)];
   layers[kind].push({id:item.id,rings});
  }
  layers[kind].sort((a,b)=>cmp(a.id,b.id));
 }
 return layers;
}
export function renderResearchCitySvg(city,{title='Research road geometry',issues=[],width=1000,height=800,padding=32,bounds=null,selectedRoadIds=[],protectedRoadIds=[],removedRoads=[],land=null,landStatus=null}={}){
 if(!city||!Number.isInteger(width)||!Number.isInteger(height)||width<200||height<160||width>4096||height>4096||!Number.isFinite(padding)||padding<8||padding>Math.min(width,height)/4)throw Error('Invalid research viewport.');
 const nodes=index(city.nodes,'junction'),roads=index(city.roads,'road');
 if(!nodes.size||nodes.size>20000||roads.size>40000)throw Error('Research graph outside renderer limits.');
 for(const n of nodes.values())if(!finitePoint(n))throw Error('Invalid junction coordinates.');
 for(const r of roads.values())if(!nodes.has(r.a)||!nodes.has(r.b)||!['primary','secondary','lane'].includes(r.kind))throw Error('Invalid road endpoints or kind.');
 const boundary=city.survey?.boundary??[];
 if(!Array.isArray(boundary)||boundary.length>20000||boundary.some(p=>!finitePoint(p))||(boundary.length>0&&boundary.length<3))throw Error('Invalid research boundary.');
 if(!Array.isArray(issues)||issues.length>100000)throw Error('Invalid research issues.');
 const roadIssues=new Map(),nodeIssues=new Map(),unlocated=[];
 const add=(map,id,code)=>{if(!map.has(id))map.set(id,new Set());map.get(id).add(code);};
 for(const issue of issues){
  if(!issue||!validId(issue.code)||!Array.isArray(issue.roadIds)||!Array.isArray(issue.nodeIds)||issue.roadIds.some(id=>!validId(id))||issue.nodeIds.some(id=>!validId(id)))throw Error('Malformed diagnostic issue.');
  let located=false,missing=false;
  for(const id of issue.roadIds){if(roads.has(id)){add(roadIssues,id,issue.code);located=true;}else missing=true;}
  for(const id of issue.nodeIds){if(nodes.has(id)){add(nodeIssues,id,issue.code);located=true;}else missing=true;}
  if(!located||missing)unlocated.push(issue.code);
 }
 const overlayIds=(ids,kind)=>{if(!Array.isArray(ids)||ids.some(id=>!roads.has(id)))throw Error('Invalid '+kind+' overlay.');return new Set(ids);};
 const selected=overlayIds(selectedRoadIds,'selected'),protectedSet=overlayIds(protectedRoadIds,'protected');
 const removed=index(removedRoads,'removed road');
 for(const r of removed.values())if(roads.has(r.id)||!nodes.has(r.a)||!nodes.has(r.b))throw Error('Invalid removed road overlay.');
 if((land===null&&landStatus!==null)||(land!==null&&!['original','original-context-only'].includes(landStatus)))throw Error('Explicit research land status required.');
 const landLayers=land===null?null:researchLandGeometry(land);
 let minX=Infinity,minY=Infinity,maxX=-Infinity,maxY=-Infinity;
 for(const p of [...nodes.values(),...boundary]){minX=Math.min(minX,p.x);maxX=Math.max(maxX,p.x);minY=Math.min(minY,p.y);maxY=Math.max(maxY,p.y);}
 if(landLayers)for(const records of Object.values(landLayers))for(const record of records)for(const ring of record.rings)for(const p of ring){
  minX=Math.min(minX,p.x);maxX=Math.max(maxX,p.x);minY=Math.min(minY,p.y);maxY=Math.max(maxY,p.y);
 }
 if(bounds!==null){
  if(!bounds||![bounds.minX,bounds.minY,bounds.maxX,bounds.maxY].every(Number.isFinite)||bounds.minX>minX||bounds.minY>minY||bounds.maxX<maxX||bounds.maxY<maxY)throw Error('Comparison bounds exclude geometry.');
  ({minX,minY,maxX,maxY}=bounds);
 }
 const spanX=Math.max(1,maxX-minX),spanY=Math.max(1,maxY-minY),top=44,bottom=landLayers?70:52;
 const scale=Math.min((width-2*padding)/spanX,(height-top-bottom-2*padding)/spanY);
 if(!(scale>0))throw Error('Research viewport has no drawable area.');
 const x=p=>width/2+(p.x-(minX+maxX)/2)*scale;
 const y=p=>top+(height-top-bottom)/2+(p.y-(minY+maxY)/2)*scale;
 const attr=(key,value)=>' '+key+'="'+escapeXml(value)+'"';
 const coords=p=>num(x(p))+','+num(y(p));
 const colors={primary:'#f3e1b7',secondary:'#c0ccd3',lane:'#8196a4'};
 const lines=['<svg xmlns="http://www.w3.org/2000/svg" role="img" width="'+width+'" height="'+height+'" viewBox="0 0 '+width+' '+height+'">','<title>'+escapeXml(title)+'</title>','<rect width="100%" height="100%" fill="#14212a"/>','<text x="16" y="27" fill="#f4f6f7" font-family="sans-serif" font-size="17">'+escapeXml(title)+'</text>'];
 if(boundary.length)lines.push('<polygon data-layer="boundary" points="'+boundary.map(coords).join(' ')+'" fill="#20343b" stroke="#83a6a2" stroke-width="1.5"/>');
 if(landLayers){
  const pathRing=ring=>'M'+ring.map(coords).join(' L')+' Z';
  const palette={properties:{fill:'#58634b',stroke:'#b5b688',dash:'5 3'},plots:{fill:'none',stroke:'#819fa8',dash:'2 3'},buildings:{fill:'#b5947e',stroke:'#6e5648',dash:''}};
  for(const kind of ['properties','plots','buildings']){
   const style=palette[kind];
   lines.push('<g'+attr('data-layer',kind)+attr('data-land-status',landStatus)+attr('opacity',landStatus==='original'?0.9:0.48)+'>');
   for(const record of landLayers[kind])lines.push('<path'+attr('data-land-id',record.id)+attr('d',record.rings.map(pathRing).join(' '))+attr('fill',style.fill)+attr('stroke',style.stroke)+' fill-rule="evenodd" stroke-width="0.75"'+(style.dash?attr('stroke-dasharray',style.dash):'')+'><title>'+escapeXml(record.id+' — '+landStatus)+'</title></path>');
   lines.push('</g>');
  }
 }
 const sortedRoads=[...roads.values()].sort((a,b)=>cmp(a.id,b.id));
 const line=(r,layer,stroke,sw,codes,dashed=false)=>'<line'+attr('data-layer',layer)+attr('data-road-id',r.id)+(codes?attr('data-issues',codes):'')+attr('x1',num(x(nodes.get(r.a))))+attr('y1',num(y(nodes.get(r.a))))+attr('x2',num(x(nodes.get(r.b))))+attr('y2',num(y(nodes.get(r.b))))+attr('stroke',stroke)+attr('stroke-width',sw)+(dashed?' stroke-dasharray="7 5"':'')+' stroke-linecap="round"><title>'+escapeXml(r.id+(codes?' — '+codes:''))+'</title></line>';
 lines.push('<g data-layer="roads">');
 for(const r of sortedRoads)lines.push(line(r,'road',colors[r.kind],r.kind==='primary'?2.8:r.kind==='secondary'?1.8:1.1));
 lines.push('</g><g data-layer="protected-roads">');
 for(const r of sortedRoads)if(protectedSet.has(r.id))lines.push(line(r,'protected-road','#66a9f5',3.4));
 lines.push('</g><g data-layer="selected-roads">');
 for(const r of sortedRoads)if(selected.has(r.id))lines.push(line(r,'selected-road','#56e0ab',4));
 lines.push('</g><g data-layer="removed-roads">');
 for(const r of [...removed.values()].sort((a,b)=>cmp(a.id,b.id)))lines.push(line(r,'removed-road','#ffb454',3.6,'removed in attempted graph',true));
 lines.push('</g><g data-layer="road-issues">');
 for(const r of sortedRoads)if(roadIssues.has(r.id))lines.push(line(r,'road-issue','#ff646e',4,[...roadIssues.get(r.id)].sort(cmp).join(', ')));
 lines.push('</g><g data-layer="junctions">');
 for(const n of [...nodes.values()].sort((a,b)=>cmp(a.id,b.id))){
  const codes=nodeIssues.has(n.id)?[...nodeIssues.get(n.id)].sort(cmp).join(', '):'';
  lines.push('<circle'+attr('data-layer',codes?'junction-issue':'junction')+attr('data-node-id',n.id)+(codes?attr('data-issues',codes):'')+attr('cx',num(x(n)))+attr('cy',num(y(n)))+attr('r',codes?4:1.6)+attr('fill',codes?'#ff646e':'#d5e0e6')+'><title>'+escapeXml(n.id+(codes?' — '+codes:''))+'</title></circle>');
 }
 lines.push('</g>');
 lines.push('<rect x="0" y="'+(height-bottom)+'" width="'+width+'" height="'+bottom+'" fill="#14212a"/>');
 if(landLayers)lines.push('<text x="16" y="'+(height-48)+'" fill="#f4d5a2" font-family="sans-serif" font-size="12">'+escapeXml(landStatus==='original'?'Land: original source geometry':'Land: ORIGINAL CONTEXT ONLY — not reconciled with moved roads')+'</text>');
 lines.push('<text x="16" y="'+(height-30)+'" fill="#f4f6f7" font-family="sans-serif" font-size="12">'+escapeXml('Red = implicated road or junction; '+issues.length+' reported issues; '+roadIssues.size+' roads; '+nodeIssues.size+' junctions')+'</text>');
 lines.push('<text x="16" y="'+(height-12)+'" fill="#a8bdc9" font-family="sans-serif" font-size="11">'+escapeXml(unlocated.length+' issues lack a complete location; graph diagnostic only, not land or city verification')+'</text>','</svg>');
 return {svg:lines.join('\n')+'\n',summary:{nodes:nodes.size,roads:roads.size,issues:issues.length,highlightedRoadIds:[...roadIssues.keys()].sort(cmp),highlightedNodeIds:[...nodeIssues.keys()].sort(cmp),unlocatedIssueCount:unlocated.length,selectedRoadIds:[...selected].sort(cmp),protectedRoadIds:[...protectedSet].sort(cmp),removedRoadIds:[...removed.keys()].sort(cmp),land:landLayers?{status:landStatus,properties:landLayers.properties.length,plots:landLayers.plots.length,buildings:landLayers.buildings.length}:null},viewport:{width,height,scale,minX,minY,maxX,maxY}};
}
