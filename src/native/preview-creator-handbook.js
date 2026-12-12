import {NW_LIMITS} from './engine/world-structure.js';
import {NW_CANVAS_LIMITS} from './engine/world-canvas.js';
import {NW_PUBLIC_API_VERSION,NW_SCHEMA_VERSION} from './version.js';
const nwGuideCount=n=>n.toLocaleString('en-US');
// Offline authoring aids. Diagnostic patterns are original CC0 examples, not map geometry.
export const NW_CREATOR_SURFACES=Object.freeze([
 ['ground.fill','Ground',4,4,'world',null],
 ['road.surface','Road paving',4,4,'surface',null],
 ['road.edge','Road verge',4,.5,'surface','outside'],
 ['path.surface','Path paving',4,4,'surface',null],
 ['path.edge','Path verge',4,.5,'surface','outside'],
 ['junction.surface','Junction paving',4,4,'world',null],
 ['water.river.fill','River',4,4,'world',null],
 ['water.lake.fill','Lake',4,4,'world',null],
 ['water.ocean.fill','Ocean',4,4,'world',null],
 ['water.shore','Shore',4,.5,'surface','land'],
 ['bridge.wood.deck','Wood bridge deck',4,4,'surface',null],
 ['bridge.wood.edge','Wood bridge edge',4,.5,'surface','outside'],
 ['bridge.stone.deck','Stone bridge deck',4,4,'surface',null],
 ['bridge.stone.edge','Stone bridge edge',4,.5,'surface','outside'],
 ['bridge.iron.deck','Iron bridge deck',4,4,'surface',null],
 ['bridge.iron.edge','Iron bridge edge',4,.5,'surface','outside']
].map(row=>Object.freeze(row)));

export const NW_CREATOR_GUIDE=Object.freeze([
 ['Create artwork','Use a top-down seamless surface tile. Keep curbs, verges and shores in separate strips. PNG with alpha, JPEG and WebP are accepted; PNG preserves pixels best. The downloadable checker templates are diagnostic artwork with no labels baked in.'],
 ['Set the scale','A 512 × 512 px tile repeating every 4 × 4 m gives 128 px/m. An edge strip at the same density is 512 × 64 px for a 4 × 0.5 m repeat. These are examples, not required sizes. Set repeat width, height, offsets, rotation and opacity in Palette.'],
 ['Follow the surface','For roads, paths and bridges, image U runs along the carrier and V across it. World grid stays at the map origin. Follow road / carrier accumulates distance along segments; outgoing segments overlap at tight bends and may show directional seams. Junctions have their own material or a stable incident-road fallback.'],
 ['Paint water and shores','River, lake and ocean fills use World grid. Water shore supports Follow shoreline, starting at each stored ring’s first vertex. Land/water/center controls which side receives its full visual width. Ring order sets direction; test islands as well as outer shores.'],
 ['Build without code','Open Palette, choose Scope and Surface, choose New style, select Repeating texture and upload your artwork. Enter repeat metres and edge width/side, then Review and Apply. Repeat for other surfaces. Ground Paint uses ground recipes for polygons, brushes and erasing. Save your city separately.'],
 ['Validate and share','Open Style Packs. Export a selected recipe, collection or all collections. Export includes normalized pixels and recipes, not city geometry or bindings. Selected export name and authorship sets pack metadata; Export as a new pack family gives a derived pack its own lineage. Reimport that exported family as your working copy before preparing later revisions. Export all retains each installed pack’s metadata. To validate a received file, choose it here: parsing runs before Preview is enabled. Preview checks installation against the current city; Cancel leaves the city unchanged.'],
 ['Install and update','Preview, Review and Apply imports as separate collections with fresh local identities. Use Apply pack to city defaults to assign its surfaces together in one reviewed action. Choose explicitly if a surface offers several recipes; missing surfaces and regional/object overrides stay as they are. Palette still supports individual assignments. Updates need matching lineage and a higher revision. Keep recipe keys and slots stable. The update preview keeps local customizations by default and refuses deletion of bound recipes.'],
 ['Check your work','Inspect a 2 × 2 repeat for seams, a straight, a tight bend, a T-junction and a bridge. For water, check overlapping bodies and islands. Test transparency, scale at several zooms, Undo/Redo, and Save/Open offline in Firefox and Chromium.'],
 ['Stay within capacity','Source images: at most 2 MiB each; sides at most 2048 px and at most 1,048,576 pixels per image. All city images share 4,194,304 pixels. The city can store up to '+nwGuideCount(NW_LIMITS.entities)+' entities and '+nwGuideCount(NW_LIMITS.relations)+' relationships. Visual records share the '+nwGuideCount(NW_CANVAS_LIMITS.combinedRecords)+' record budget with city entities. Archives can use up to '+NW_CANVAS_LIMITS.archiveBytes/1048576+' MiB.'],
 ['Plan an edit','Review allows '+nwGuideCount(NW_CANVAS_LIMITS.reviewWork)+' work units and Apply allows '+nwGuideCount(NW_CANVAS_LIMITS.applyWork)+'. A city that fits can still exceed an edit budget. Try smaller selections. History keeps up to '+NW_CANVAS_LIMITS.historyEntries+' edits within '+NW_CANVAS_LIMITS.historyBytes/1048576+' MiB.'],
 ['Brief an AI artist','Give the surface slot, top-down style/reference, pixel dimensions, repeat size in metres, palette, transparency and separate edge requirements. Request seamless artwork only, with no labels, arrows, grid, perspective, cast shadows or baked-in curb. For roads specify U along / V across. Ask for a 2 × 2 seam preview separately. Import only the clean tile. AI output still needs inspection and Palette packaging.']
].map(row=>Object.freeze(row)));

export function nwCreatorHandbookText(){
 return '# MappoStudio — The Creator’s Handbook\n\nPalette format 1 · Schema '+NW_SCHEMA_VERSION+' · API '+NW_PUBLIC_API_VERSION+'\n\n'+NW_CREATOR_GUIDE.map(([title,body])=>'## '+title+'\n\n'+body).join('\n\n')+'\n\n## Starter surface settings\n\n| Slot | Repeat (m) | Anchor | Edge side |\n| --- | --- | --- | --- |\n'+NW_CREATOR_SURFACES.map(([slot,,x,y,anchor,side])=>'| '+slot+' | '+x+' × '+y+' | '+anchor+' | '+(side??'none')+' |').join('\n')+'\n\nStarter artwork and templates: original MappoStudio CC0-1.0 diagnostic patterns. Create a separate identity for your own published pack; preserve its lineage for updates. These aids do not grant edit or publication authority.\n';
}

export function nwCreatorStarterPack(){
 // 2 × 2 periodic grayscale swatch, repeated independently in each material.
 return {format:'mappo-style-pack',formatVersion:1,requiredDomains:['mappo.palette/1','mappo.imagery/1','mappo.shared-imagery/1'],lineage:'c9'.repeat(16),revision:1,name:'Creator diagnostic starters',metadata:{author:'MappoStudio',description:'Original minimal repeat/scale examples for all sixteen surfaces; replace artwork before publishing.',license:'CC0-1.0'},recipes:NW_CREATOR_SURFACES.map(([slot,name,x,y,anchor,side])=>({key:slot,name,slot,material:{kind:'image',resourceKey:'checker',size:{x,y},offset:{x:0,y:0},rotationDegrees:0,anchor},opacity:1,edge:side?{width:.5,side}:null})),resources:[{key:'checker',imagery:{format:'rgba8',width:2,height:2,rgba:['mZmZ/8zMzP/MzMz/mZmZ/w==']}}]};
}

export function nwCreatorDiagnostic(error){
 const message=error.message??'Invalid style file',code=error.diagnostic?.code??'INVALID_INPUT';
 let hint='Use an exported .mappo-style.json pack or .mappo-styles.json collection. Keep all required fields and remove extra fields. Cancel preserves the accepted city.';
 if(/resource|pixel|image|encoding/i.test(message)&&code!=='RESOURCE_EXHAUSTED')hint='Keep every referenced image resource and remove unused pack images. For pixel encoding errors, upload the original PNG/JPEG/WebP in Palette and export again; compressed image base64 is not raw rgba8.';
 else if(code==='RESOURCE_EXHAUSTED')hint='Reduce image dimensions, unused collections or recipe count. Images share the city pixel/record allowances; an otherwise valid pack may exceed this city’s remaining capacity.';
 else if(/domain|format|version/i.test(message))hint='Export with a compatible MappoStudio build. Image packs require palette, imagery and shared-imagery domains in that order. Collection files use the style-collection domain. Do not remove required domains to force admission.';
 else if(/anchor|tile metres|width|rotation|opacity|colour|color|edge side/i.test(message))hint='Check the surface settings: positive repeat metres, opacity 0–1, rotation −180–180, lowercase #rrggbbaa colors, compatible anchor and edge side. Use Palette to write these values without editing JSON.';
 else if(/key|lineage|revision/i.test(message))hint='Keep logical keys unique and stable. Lineage is 32 lowercase hex characters; revisions are positive integers. Updating requires the same lineage and a higher revision. Import separately for another family.';
 return code+': '+message+'\n'+hint;
}

export function nwCreatorTileGuide(){
 return '<svg xmlns="http://www.w3.org/2000/svg" width="880" height="600" viewBox="0 0 880 600"><rect width="880" height="600" fill="#f7f5ed"/><g fill="#263b32" font-family="sans-serif"><text x="32" y="45" font-size="26">MappoStudio surface authoring guide</text><text x="32" y="77" font-size="17">Example: 512 × 512 px = 4 × 4 m repeat (128 px/m)</text><rect x="80" y="125" width="320" height="320" fill="#d1d7cb" stroke="#263b32" stroke-width="2"/><path d="M100 155H380 M370 148L380 155L370 162 M110 180V420 M103 410L110 420L117 410" fill="none" stroke="#263b32" stroke-width="2"/><text x="155" y="185" font-size="18">U — along road</text><text x="135" y="300" font-size="18">V — across road</text><text x="80" y="477" font-size="17">Match left/right AND top/bottom.</text><text x="470" y="145" font-size="21">Separate edge strip</text><rect x="470" y="165" width="320" height="40" fill="#d1d7cb" stroke="#263b32"/><text x="470" y="235" font-size="17">512 × 64 px = 4 × 0.5 m</text><text x="470" y="275" font-size="17">Repeat horizontally along the carrier.</text><text x="470" y="310" font-size="17">Set edge width and side in Palette.</text><text x="470" y="350" font-size="17">World fills use fixed map coordinates.</text><text x="470" y="385" font-size="17">Bends can show segment overlap seams.</text><text x="32" y="535" font-size="18">Export clean artwork only: no labels, arrows, border or grid.</text><text x="32" y="568" font-size="16">Check a 2 × 2 repeat, straight, bend, T-junction, shore and island.</text></g></svg>';
}
