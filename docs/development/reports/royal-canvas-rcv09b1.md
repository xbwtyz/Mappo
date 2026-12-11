# Royal Canvas RCV-09B1 — Portable Procedural Appearance Presets

Implemented; focused local checks passed. Full hosted qualification must run on the published source; this report does not claim hosted acceptance, merge or release. Owner explicitly approved09B1 canvas-preset1, P01–P12 and existing-lane placement. Prior09A source 57e5639dc438317d76bbf11d66b537001a57c475 independently passed41/41 jobs in [48723862650](https://github.com/xbwtyz/Mappo/actions/runs/48723862650).

## User workflow

Palette → Appearance → Export city appearance preset. Finish/Cancel a dirty or reviewed appearance edit first. Export downloads one .mappo-appearance.json file containing only accepted authored city-default fields and explicitly entered file metadata. Empty defaults block export; resolved/inherited generator settings, regional/object choices, temporary preview/view controls, images, matching/scatter and unrelated city data are not baked in. Same data/metadata produces stable bytes without an accepted revision/event/history entry.

Palette → Appearance → Import city appearance preset. Inspect current authored values or Inherited, incoming values and per-field Keep current/Use incoming controls. Supplied fields initially use incoming; Keep all/Use all supported. Missing fields always retain destination intent. Dotted surface names are literal path components. Auto/zero/false remain explicit saved values; setting an inherited value explicitly is a real authored change. No actual change disables Review. Selected defaults preview on the existing map before acceptance; Cancel restores the accepted rendering.

Review and Apply reuse the existing canvas path with exact[] physical consent and independent validation; one accepted revision/event/history entry. Region/object overrides and their order, explicit Palette/attached/catalogue/matching artwork, scatter and physical geometry/IDs/access/permissions remain unchanged. Priority counts and masking disclosures explain why some imported procedural choices may be hidden. All matching objects can be visually affected. Save the city to retain accepted fields.

A valid file that exceeds candidate admission retains its choice table, so fewer incoming fields can be selected. The9,216-record fixture proves that excluding the new surface row while keeping an existing roof-field edit yields a valid smaller candidate. No implicit dropping, splitting, rewriting or limit increase. Invalid files, asynchronous late reads, replaced cities, competing accepted edits/reviews, stale/repeated Apply, wrong consent and exhaustion preserve exact accepted Snapshot/history. No rebase/retry.

Preset name/author/description/license are file-only and explicitly disclosed. They and the choice table do not persist in canvas1 or city Save/Open/re-export. Keep source files and re-enter file metadata on export. Update provenance remains deferred. This is procedural defaults exchange, not a complete theme, material/art bundle or scatter preset store.

## Architecture, formats and budgets

Two modular UI/helper files reuse the existing bounded scanner/writer, closed schema, canonical canvas validation, exact whitelist/path enumeration and appearance transaction. File parsing, initial choices, merge construction, joint appearance-record admission and whole candidate byte census share a6M preparation meter; choice changes are separately bounded actions. The byte census accounts for the existing envelope/domain field overhead without treating its shell as acceptance authority; the host independently builds/validates the actual ordered envelope at Review/Apply. Plain v1 cities without requiredDomains are supported. No alternate parser, raster/decoder, runtime network dependency or new public API. Existing49-module engine graph unchanged.

New detached mappo-canvas-preset1 with exact domains mappo.canvas-preset/1 and mappo.canvas-appearance/1; schema/example under docs/reference/canvas-preset/1. Existing Schema12/canvas1/Palette1/scatter1/catalogue1/matching1/artwork-pack1, envelopes1–6 and API0.66.0 unchanged. Existing envelope4/5/6 transitions retained; frozen09A rejects unknown preset files safely and opens cities produced after preset application. No Schema11 migration. Existing Palette local updates, artwork-pack and stamp exchange remain covered.

Preserve6M preparation/export,2M Review,4M Apply;9,216 combined records;20MiB JSON/archive with64 depth/1,200,000 values/4096 token bounds;32 history entries/16MiB, and every image/pixel/resource allowance. No preset pixel data. Real input/scanner/work/record/archive refusal witnesses pass. Archive case starts with a valid near20MiB city and refuses the added preset before a new accepted state. History testing proves33 edits retain32 entries and the16MiB byte cap; all earlier domain-specific history-byte refusal witnesses remain mandatory. No claim that this small defaults-only file itself reaches16MiB history exhaustion.

## Focused verification

Seven new Node cases passed, including schema parity, absence-aware merge, hostile input/accessors, atomic history/portable replay, export whitelist, work/bounds and mandatory receipt mutation negatives. Two selected exact-build/reference cases passed, preserving immutable historical candidates including09A. P01–P12 passed in Firefox and Chromium offline on identical final build/producer/input identities. Browser checks exercise real downloads and controls, live preview/Cancel, dirty/no-op guards, plain current-schema1–6 compatibility, true held file-read cancellation, masked scopes/unrelated art, old exchange, boundaries and lifecycle. Actual100/1000/2048-building preset application, physical move, Undo/Redo and Save/Open fit existing meters. Physical-mode preview pixels remain identical; switching artistic/hybrid/physical retains the exact project. No production diagnostic globals.

|Browser|Existing group|Checks|Local new-group cost|
|---|---|---|---|
|chromium|api|P01, P02, P03, P04|22.2 s|
|chromium|law|P05, P06, P07, P08|55.1 s|
|chromium|supplement|P09, P10, P11, P12|196.0 s|
|firefox|api|P01, P02, P03, P04|25.2 s|
|firefox|law|P05, P06, P07, P08|72.6 s|
|firefox|supplement|P09, P10, P11, P12|205.3 s|

Candidate SHA256 6465f7b04082139fa8033b650f7c5fb1efc3605be9b95cb67bd1be8ad7edd598; 1851286 bytes. Group times are new local costs, not complete hosted totals or hardware guarantees. Completed09A hosted API walls780/848s, Law515/768s and Supplement541/516s (Chromium/Firefox); adding measured new groups leaves room under unchanged1800s worker walls. Keep30-minute worker walls,5-minute planner/aggregate,900-second group guards and15-second actions.16 Node shards+23 browser lanes=39 workers within40 slots;105 unique Node files and every previous test/receipt/seal retained. New groups append after existing API/Law/Supplement work. Preflight actual ordinary/completed push ranges and unique inventory before publication.

## Remaining

Push only authorized feature branch/draft PR165 and launch full qualification without waiting. Pending is not qualified. Owner visual acceptance remains. Combined-theme/material/art/matching exchange and persistent scatter presets,09C/09D/RCV10+, individual scatter movement, GPU/general optimization, merge/release/deployment remain deferred.
