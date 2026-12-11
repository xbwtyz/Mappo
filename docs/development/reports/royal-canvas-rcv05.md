# Royal Canvas RCV-05 — The Living Roads

Implemented as the owner-approved backfill after qualified RCV07 controls. This is a draft-branch implementation, not a merge/release or a claim that its pending hosted aggregate has passed. The approved matrix is in docs/plans/0.4x/royal-canvas-rcv05.md.

## Before and after

Previously, built-in carriers used plain light road bands, brown paths, basic bridge bands and circular junction markers. Road detail now adds worn-stone roads, packed-earth paths, bounded inward rims, round joins and matching built-in junction fill. Wood decks have transverse board joints, stone decks share the stone finish, and iron decks have panel/rivet cues. The Workspace Road detail checkbox is session-only; Physical mode and detail-off preserve original rendering. Existing ground, water, roofs, artwork and north-up vegetation remain integrated.

Only presentation source, its renderer hook, controls and additive evidence changed. No physical law, accepted width/geometry/IDs, road/access relationships, permissions, schema, API version, pack/save grammar, record/image/archive/history/work limit or worker count changed. Custom styles are never silently replaced.

## Implementation and ownership

The renderer passes eligible borrowed road/path/bridge records and incident junction carriers to a new frontend carrier module. Custom city/object bindings, and carriers whose conservative bounds touch relevant regional styles, keep the full original compositor. This preserves transparent artwork and regional masks rather than laying new texture beneath it. Junctions with applicable custom or incident carrier styling likewise keep their prior behavior. Empty/unconnected junctions retain the technical marker. Selection, hover, live and diagnostic overlays retain their existing rendering path.

Stone/earth/wood/iron textures are deterministic and world anchored. A context owns at most4 disposable128×128 RGBA tiles:262144 bytes of tile buffers, excluding browser-managed pattern/object overhead. There is no world-sized raster or accepted resource record. Cache eviction is explicit; contexts are weakly held. Geometry clips and inward rims follow the original round carrier footprint, avoiding miter spikes and decorative widening. Plank/rivet submissions are bounded; extreme spans and low zoom retain their textured deck without dense small marks.

## Verification

The checkpoint records final observed counts, timings and receipt identities. Local checks include all10 scene families, real mounted UI road picking and width Review/Cancel/Apply, Undo/Redo, Save/Open and nonpersistent display choice. Diagnostic actions additionally reshape a bend, change ordinary/incident widths, split, move a junction/endpoint/region and rotate artwork, with original work budgets and exact canonical record recovery. Monotone allocation on Undo is retained; Save/Open comparison respects the existing canonical entity ordering while comparing every record value and identity.

Custom whole-city/object pixels are unchanged with road detail on/off. Regional/object/hole samples are exact. The dead-end gap pixel remains unchanged. Road/path/bridge scenes, world anchoring, zoom return, DPR2 and Physical parity are exercised.13-building close scenes retain illustrated ownership;100/1000/2048-building scenes record five warm samples each. Original frozen builds and renderer references remain independently reconstructible and hashed. Ground/water/adapter legacy pixel assertions now explicitly use Road detail-off; assertions were not removed or weakened. Retained imagery/stamp, ground, water, roof, scatter and32 original renderer pixel comparisons remain required.

## Limits and performance

This is additional art, not a performance optimization. Road detail adds measurable paint cost, especially on large Firefox overviews; the checkpoint includes raw samples and medians. These observations are not a frame-rate guarantee or an approved new timing threshold. Road detail-off is available immediately. Broader optimization remains RCV10.

Regional-style eligibility is deliberately conservative: an entire carrier can retain its old technical base when its bounds touch a regional carrier override, including outside the actual mask. The existing masked custom appearance remains exact. Round clipped junction treatment is not a promise of mathematically seamless arbitrary multi-material intersections. Extremely long/wide decks and low zoom omit dense board/rivet marks, without dropping their base surface. Manual artistic review remains pending.

## CI and next action

The completed batch retains105 required Node files assigned exactly once across16 shards and23 browser lanes. RCV05 is additive in the existing two API lanes and mandatory in the exact-source aggregate. No workflow YAML, job caps,900-second journey guard or application limits changed. Source and artifact hashes, input and scale hashes, action coverage, work limits and cache limits are fail-closed. No RCV08 or later work was started.

Next: verify exact hosted qualification and obtain the owner's visual verdict on the supplied standalone before proposing the next batch.

Initial implementation local counts:217 distinct focused Node cases passed (79 preview/workbench,136 roads/waters,2 historical seal cases),0 failures/skips/TODO; both new road journeys and all32 retained pixel comparisons passed. At2048 buildings, five-sample warm medians were136.0→158.3ms in Chromium and817.0→974.0ms in Firefox (Road detail off→on), under local contention with all other Canvas detail active. These are observed full-overview paint costs, not interaction/frame-rate promises. Full raw samples are retained in the checkpoint.


## RCV05 fire correction — 2026-12-10 Pacific

First submission1210d8c failed run48681105080 after778s wall time (including queue/teardown): four browser workers and their aggregate failed; the16 Node shards and remaining workers passed. The current-law workers reached an unchanged plain-road pixel assertion while Road detail was enabled. The RP10 supplements passed all four pressure scenarios, then failed exact zoom-return pixels for an imported translucent river texture. Local reproduction confirmed identical camera coordinates, canvas size and transform; the underlying region boundary differed because the first frame used default miter/butt strokes while later frames inherited round strokes from road drawing. This is a mounted renderer state defect, not a tolerance problem.

The correction establishes Canvas's default miter/butt stroke shape at each mounted frame boundary. It leaves the renderer's original compositor and custom-style hook unchanged. An initial attempt to normalize only the detailed renderer changed the custom-style oracle and was rejected locally; it was replaced with the frame-boundary correction before publication. Retained Tapestry, Painted Ground, Living Brush and Painted Waters witnesses explicitly disable Road detail through the public control for their original road/deck pixels. No expected pixels, assertions, cases, work budgets, deadlines or workers were removed or relaxed. The original submitted candidate/reference hashes are retained in the candidate's history.

Correction validation and next hosted run are recorded in the checkpoint. The corrected standalone has the same controls and material defaults; repeat rendering is stable. No format/physical changes or later batch authority is introduced.


Final correction evidence:81 focused Node cases passed,0 failures/skips/TODO (79 preview/workbench and2 historical seal cases). Both browsers passed the complete retained9-journey Palette chain, all10 RCV05 scene families with8 edit journeys, and the complete RP10 supplement. Combined supplement evidence includes192 slot/density/zoom checks,32 frozen-renderer pixel comparisons,8 pressure cases,26 negative cases and4 physical edit comparisons. Supplement durations were270691ms Chromium and298763ms Firefox, each within the unchanged900000ms guard. Earlier local overlapping attempts timed out or lost a browser; the final successful runs used isolated artifact directories, without changing guards or adding retries to the harness. Ordinary and completed planners were checked; completed qualification retains16 shards,105 unique required files and23 browser lanes. The corrected artifact and source-specific hosted gate remain provisional until CI passes.
