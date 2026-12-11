# Royal Canvas RCV-09A — Portable Artwork

Implemented; focused local checks passed. Full hosted qualification must run on the published source; this report does not claim hosted acceptance, merge or release. Owner approved focused09A, artwork-pack1, schema/example, G01–G12 and existing-lane placement. Baseline08E 6ab9b3dc21305edfe53206ef3c25bd1375b25d1f passed41/41 jobs in [48720095755](https://github.com/xbwtyz/Mappo/actions/runs/48720095755), independently verified.

## User workflow and delivered scope

Palette → Artwork catalogue → Export selected artwork. The current entry starts selected; choose an explicit subset or Select all entries, enter pack name and optional file metadata, then export a self-contained .mappo-artwork.json file. Finish/Cancel dirty or reviewed catalogue edits first. Export includes only accepted selected entries and the exact required pixel resources, with shared images once. It preserves original entry dimensions, anchors, turns and attribution; it omits source-city assignments, matching, geometry, camera, history and unrelated art. Same selection/metadata produces identical canonical bytes without an accepted edit.

In another city, Palette → Artwork catalogue → Import artwork pack. Choose one complete pack, inspect name/metadata/counts/metres/turns/attribution and a focused swatch, then Review and Apply. All entries install unassigned in one revision/event/history step, through existing catalogue validation and independent Apply with exact[] physical consent. Fresh collision-safe keys preserve incoming sharing without replacing existing names/keys/pixels. Identical repeated imports stay separate and count separately. No partial pack import, automatic splitting/resizing/deduplication or matching-rule insertion. Cancel, malformed/stale/late input and exhaustion preserve accepted Snapshot/history.

Pack name/author/description/license are file-only information. The UI explicitly says the catalogue does not retain this metadata across city Save/Open or re-export. Only entry attribution and ordinary catalogue records persist. Keep source packs and re-enter file-level metadata on export. Persistent family/revision/update provenance remains09C; existing Palette1 updates continue unchanged.

## Architecture and formats

Two UI modules reuse the native bounded JSON scanner/writer, exact catalogue1 structural definitions/canonical pixels, shared record/pixel admission and existing Review/Apply. The declared detached root order is emitted only after whole-value bounded writer admission; no alternative parser or runtime dependency. All parsing, closure, sorting, mapping, encoding and candidate validation share the action's6M meter. No pack-wide decoder/cache is added; one focused scratch canvas releases immediately and one thumbnail canvas is reused/cleared. Diagnostic hooks exist only in test-derived builds.

New detached file: mappo-artwork-pack1, ordered domains mappo.artwork-pack/1 and mappo.canvas-artwork/1. Closed grammar, canonical rgba8, unique safe keys, complete references and no unused resources. New schema/example under docs/reference/artwork-pack/1. City Schema12/catalogue1/matching1/canvas1/Palette1/scatter1/envelopes1–6 and API0.66.0 unchanged;49 engine modules. Frozen08E rejects the unknown pack safely, while it opens09A-produced cities because accepted data uses existing catalogue fields. Current-schema1–6 and existing Palette/stamp exchange retained; no Schema11 migration.

## Limits and focused evidence

Unchanged256 entry/resource ceilings,2048 dimensions,1,048,576 pixels/image,4,194,304 joint pixels,9,216 combined records,20MiB archive/JSON with64 depth/1,200,000 values/4096 token guards,6M preparation,2M Review,4M Apply and32-history/16MiB.08E's32 raw-file-picker limit still applies to that feature, not entries inside one JSON pack. Modest32-entry pack succeeds; larger combined states can safely refuse. The1.6M-pixel heavy existing catalogue fixture reaches Review but Apply refuses unchanged full-state history capacity; exact Snapshot/history retained. At4194304 combined pixels, preparation can succeed while the actual city archive is too large and Review safely refuses; pixel admission is not archive/history success.

Seven new focused Node cases passed, including strict receipt mutation negatives; two selected build/reference cases passed, preserving historical immutable seals including08E. G01–G12 passed in both browsers offline. Checks cover real mounted exports/imports and file-download bytes, sharing/collisions, hostile JSON/Unicode/grammar/pixels, held asynchronous read cancellation and changed city/competing review, one transaction, manual/rule ownership and safe removal, all1–6 envelopes/frozen readers, Palette local updates/stamp exchange, actual scanner/image/catalogue/record/pixel/archive/history limits, preview ownership and data-leak whitelists. Actual100/1000/2048-building imports plus physical edit/Undo/Redo/Save/Open passed under original work meters.

|Browser|Existing group|Checks|Local new-group cost|
|---|---|---|---|
|chromium|api|G01, G02, G03, G04|14.0 s|
|chromium|law|G05, G06, G07, G08|53.8 s|
|chromium|supplement|G09, G10, G11, G12|164.8 s|
|firefox|api|G01, G02, G03, G04|15.6 s|
|firefox|law|G05, G06, G07, G08|68.7 s|
|firefox|supplement|G09, G10, G11, G12|167.7 s|

Candidate SHA256 aefc090ce9fd7b804ec01944b1ef12f01e4ac750122cf3c1c4a39a04e31da87b; 1831090 bytes. Local times are new group measurements, not complete hosted CI totals or hardware claims.08E hosted API walls541/653s, Law515/751s and Supplement366/482s (Chromium/Firefox); adding measured new groups leaves room under unchanged1800s worker walls. Groups retain900s/action15s; planners/aggregate300s.16 Node shards+23 browser lanes=39 workers within40 slots;105 unique Node files, every earlier test and receipt retained. New groups append in existing API/Law/Supplement lanes. Check actual ordinary/completed routing before publication.

## Remaining boundaries

Push only authorized feature branch/draft PR165 and launch full hosted qualification without waiting. Preparation passes do not certify hosted results. Owner visual review remains.09B–09D, combined themes, update provenance, regional/tag matching, bulk replacement/assignment/deletion, folder import, individual scatter movement, GPU/general optimization, merge/release/deployment remain deferred.
