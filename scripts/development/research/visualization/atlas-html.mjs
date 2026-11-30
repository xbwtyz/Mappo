// RC07: one self-contained offline report for trusted renderer-produced SVG.
const esc=v=>String(v).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
export const ATLAS_LAYERS=Object.freeze([['properties','Properties'],['plots','Plots'],['buildings','Buildings'],['roads','Roads'],['protected-roads','Protected roads'],['selected-roads','Selected roads'],['removed-roads','Removed roads'],['road-issues','Road errors'],['junctions','Junctions']]);
export function atlasViewBox(width,height,zoom,x,y){
 if(![width,height,zoom,x,y].every(Number.isFinite)||width<=0||height<=0||zoom<1||zoom>8||x<0||x>100||y<0||y>100)throw Error('Invalid atlas viewport.');
 const w=width/zoom,h=height/zoom;
 return [(width-w)*x/100,(height-h)*y/100,w,h].map(n=>Number(n.toFixed(4))).join(' ');
}
export function buildAtlasHtml(manifest,readSvg){
 if(!manifest||!Array.isArray(manifest.cases)||!manifest.cases.length||typeof readSvg!=='function'||!Number.isFinite(manifest.width)||!Number.isFinite(manifest.height))throw Error('Invalid atlas report input.');
 const {width,height}=manifest;
 const sections=manifest.cases.map((c,i)=>{
  const panels=c.panels.map(p=>{
   const image=p.images.find(v=>v.file.endsWith('.svg'));
   if(!image)throw Error('Missing panel SVG.');
   const svg=readSvg(image);
   // Only our renderer output is passed by the exporter. Do not accept imported user SVG.
   if(typeof svg!=='string'||!svg.startsWith('<svg xmlns="http://www.w3.org/2000/svg"')||!svg.trimEnd().endsWith('</svg>'))throw Error('Missing renderer SVG envelope.');
   return '<article class="panel"><h3>'+esc(p.title)+'</h3><p class="count">'+esc(p.stats.conflicts)+' graph collisions · '+(p.stats.valid?'valid graph':'invalid graph')+'</p><div class="map">'+svg+'</div><p>'+esc(p.summary.land?.status==='original-context-only'?'Original land context only; not reconciled.':'Original source geometry.')+'</p></article>';
  }).join('');
  return '<template id="case-'+i+'"><section><h2>'+esc(c.id)+'</h2><p>Offset '+esc(c.offset.x)+', '+esc(c.offset.y)+' · '+esc(c.attemptStatus)+' · '+esc(c.attemptReason??'No recorded refusal reason')+'</p><p>Removed roads: '+esc(c.removedRoadIds.join(', ')||'none')+'</p><p class="source">Source: '+esc(c.source)+' · '+(c.evidence.baselineArchived?'Archived baseline matched':'Baseline newly reconstructed, not archived')+'</p><div class="panels">'+panels+'</div></section></template>';
 }).join('\n');
 const options=manifest.cases.map((c,i)=>'<option value="'+i+'">'+esc(c.id.split(':').at(-1))+'</option>').join('');
 const controls=ATLAS_LAYERS.map(([id,label])=>'<label><input type="checkbox" data-toggle="'+id+'" checked> '+esc(label)+'</label>').join('');
 const script=String.raw`
const select=document.getElementById('case-select'),mount=document.getElementById('mount'),zoom=document.getElementById('zoom'),panX=document.getElementById('pan-x'),panY=document.getElementById('pan-y'),out=document.getElementById('zoom-value');
const toggles=[...document.querySelectorAll('[data-toggle]')];
const viewBox=`+atlasViewBox.toString()+String.raw`;
function view(){
 const z=Number(zoom.value),x=Number(panX.value),y=Number(panY.value);
 const box=viewBox(`+width+','+height+String.raw`,z,x,y);
 for(const svg of mount.querySelectorAll('svg'))svg.setAttribute('viewBox',box);
 out.textContent=z.toFixed(1)+'×';
 for(const control of toggles){
  const layer=control.dataset.toggle;
  for(const g of mount.querySelectorAll('g[data-layer="'+layer+'"]'))g.style.display=control.checked?'':'none';
 }
}
function show(){mount.replaceChildren(document.getElementById('case-'+select.value).content.cloneNode(true));view();}
select.addEventListener('change',show);
for(const input of [zoom,panX,panY,...toggles])input.addEventListener('input',view);
document.getElementById('reset').addEventListener('click',()=>{zoom.value=1;panX.value=50;panY.value=50;view();});
show();
`;
 return '<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>Royal Cartographer — Research Atlas</title><style>body{background:#101b23;color:#e2e8eb;font:15px system-ui,sans-serif;margin:0;padding:24px}h1,h2,h3{margin:0 0 8px}h1{color:#edcc93}p{margin:8px 0;color:#b9c9d2}.controls{background:#20323c;padding:16px;border-radius:8px;display:flex;flex-wrap:wrap;gap:18px;align-items:center}.layers{display:flex;flex-wrap:wrap;gap:12px;margin:16px 0}label{display:inline-flex;align-items:center;gap:5px}select,button{background:#15242d;color:#fff;border:1px solid #72909e;padding:7px;border-radius:5px}input{accent-color:#e2b96d}.panels{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,360px),1fr));gap:12px}.panel{min-width:0;background:#20323c;padding:12px;border-radius:8px}.map svg{width:100%;height:auto;display:block}.count{font-weight:600;color:#f4d5a2}.source{overflow-wrap:anywhere;font-size:12px}.legend{display:flex;gap:14px;flex-wrap:wrap}.legend span{font-weight:600}.notice{color:#f4d5a2}</style></head><body><h1>Royal Cartographer — Research Atlas</h1><p class="notice">Actual archived graph replay, not editor screenshots or an accepted recovery. Land in moved panels is original context only.</p><p class="source">Renderer '+esc(manifest.rendererSource)+' · Research run '+esc(manifest.researchRun)+'</p><div class="controls"><label>City <select id="case-select">'+options+'</select></label><label>Zoom <input id="zoom" type="range" min="1" max="8" step="0.25" value="1"><output id="zoom-value">1.0×</output></label><label>Pan X <input id="pan-x" type="range" min="0" max="100" value="50"></label><label>Pan Y <input id="pan-y" type="range" min="0" max="100" value="50"></label><button id="reset" type="button">Reset view</button></div><div class="layers">'+controls+'</div><div class="legend"><span style="color:#56e0ab">Selected</span><span style="color:#ff646e">Implicated in errors</span><span style="color:#66a9f5">Graph-classified protection</span><span style="color:#ffb454">Removed (dashed)</span></div><main id="mount"></main><noscript>JavaScript is needed for the interactive atlas; the accompanying SVG/PNG images remain available.</noscript>'+sections+'<script>'+script+'</script></body></html>\n';
}
