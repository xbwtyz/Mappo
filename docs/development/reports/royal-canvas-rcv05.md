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

Local final counts:217 distinct focused Node cases passed (79 preview/workbench,136 roads/waters,2 historical seal cases),0 failures/skips/TODO; both new road journeys and all32 retained pixel comparisons passed. At2048 buildings, five-sample warm medians were136.0→158.3ms in Chromium and817.0→974.0ms in Firefox (Road detail off→on), under local contention with all other Canvas detail active. These are observed full-overview paint costs, not interaction/frame-rate promises. Full raw samples are retained in the checkpoint.
