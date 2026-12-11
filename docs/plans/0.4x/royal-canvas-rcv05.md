# RCV-05 — The Living Roads

Owner approved this scope and S01–S10 matrix on2026-12-10 Pacific, with worn-stone roads and packed-earth paths as initial built-in defaults. This resumes the batch deferred before RCV06/07. Baseline: ec85357c7a770c1205ecebd1e4e690b1303c72d5, qualified41/41 in run48674585177. No RCV08, merge, release, schema/pack/capacity change, GPU or individual scatter movement authority.

## Scope and boundaries

Add bounded presentation-only stone road surfaces, packed-earth paths, inward edges, round bend treatment, coherent built-in junction fills and distinct wood/stone/iron bridge decks. Road detail is session-only. Physical mode and Road detail-off retain the original compositor. Engine F remains the sole physical authority; geometry, IDs, width, access, connectivity, permissions, authorship, history, saves and every existing limit remain unchanged.

Custom Palette surfaces/edges/junctions retain their original compositor, precedence, alpha, anchoring and masks. Conservatively retain the entire original carrier rendering when its bounds meet an applicable regional carrier style; do not mix new procedural detail underneath transparent authored artwork. This can leave technical appearance outside the styled region on that same carrier. Overlapping independent paths remain independent; decorative rendering never welds them.

## Approved scene/action matrix

| ID | Scene | Actions and evidence | Required outcome |
|---|---|---|---|
| S01 | Narrow/ordinary/wide roads and footpath | Pan/zoom, toggle detail and display modes | Distinct surfaces, original widths, anchored appearance and exact technical fallback |
| S02 | Multi-segment bends | Road reshape Review/Cancel/Apply, Undo/Redo | Preview/accepted geometry stays authoritative; appearance remains bounded |
| S03 | Sharp turns and zigzags | Corner/width edits through normal pipeline and retained road gesture witnesses | No miter spikes or unbounded treatment; documented fallback for extremes |
| S04 | T/X and unequal road widths | Incident width edit, junction move, split; retained road lifecycle tests | Coherent surface meeting, preserved junction/road identities and connectivity |
| S05 | Dead ends and disconnected nearby ends | Endpoint move, pan/zoom and exact gap pixel | Visible break retained; no implicit connection |
| S06 | City/object custom Palette | Toggle detail and retain existing style editing/exchange witnesses | Entire styled image unchanged; original alpha/material/anchor semantics |
| S07 | Regional edges, overlap, hole and object override | Region movement, pixel samples, retained Palette region witnesses | Original mask/priority/opacity/holes; deterministic boundaries |
| S08 | Wood/stone/iron, road/path and multi-carrier bridges | Deck/approach comparison; retained automatic-bridge and bridge-edit witnesses | Materials distinguishable, decks above water and unchanged physical wetness/access |
| S09 | Buildings/artwork and roadside vegetation | Picking, rotation, retained actual drag/copy/stamp witnesses | Normal physical picking/edit overlays; preserved custom art and scatter state |
| S10 |13/100/1000/2048 building scale | Five warm road-off/on samples per large scene, offline Save/Open | Recorded before/after costs and bounded resource ownership, no invented timing target |

Both Chromium and Firefox; local/DPR2 views, physical equivalence, cancellation, stale reviews, replay, standalone/offline and safe refusals remain covered by additive RCV05 and retained same-source witnesses. Four new cases are registered in the existing workbench suite; the new UI module is explicitly catalogued. Existing cases are retained. Legacy reference assertions explicitly select Road detail-off through the public control or presentation option; their original assertions remain.

## Qualification and review

Retain16 Node shards and23 browser lanes (39 workers), every existing timeout and same-source/run/attempt check. Add RCV05 to both current API browser lanes and require its receipts in the aggregate. Bind build/source, fixture/scale-input and producer hashes, all10 scenes, supported browsers, real UI picking/Review/Cancel/Apply/history/reload, original2M/4M limits, scales, cache bounds, network/error absence and journey duration. Preflight checked-in planners on the exact actual push range. Run completed qualification without waiting for hosted completion; acceptance remains pending until its exact-source aggregate passes and the owner reviews the artwork.
