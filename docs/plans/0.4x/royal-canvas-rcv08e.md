# Royal Canvas RCV-08E — Staged bulk artwork import

Review draft · December 10, 2026 Pacific · planning only

## Decision and starting point

Approve one focused batch: add several local artwork files to the existing city catalogue through a staged, explicitly selected, atomic import. This proposal does not authorize runtime work, commits, pushes or CI. No new saved grammar or public API is proposed, so approval of this scope can authorize implementation without another format ballot.

Verified repository xbwtyz/Mappo, branch feature/new-world-native-foundation, draft PR165 open, head93acb4b389849ab9daa5f9ed384b194686e4a8dc (08D). Qualification48714093701 was still running at preparation:18 of40 created jobs passed,22 pending/in progress, no failures observed; the aggregate had not yet been created. This is not full qualification. Independently recheck the exact baseline before dependent implementation and resolve any failed required08D check before publishing08E. Do not wait for CI merely to prepare this review.

## Outcome and focused boundary

Before: add an image, configure and accept it, then repeat for the next file. After: choose up to32 local images, inspect and configure the rows, explicitly exclude unwanted/problem files, then Review and Apply the complete included selection once. Save the usual single city file. Undo reverses the whole import in one step.

Included:

- One multi-file picker inside Palette → Artwork catalogue → Import several images. Existing one-image Add and Replace remain available through their existing paths.
- A city-local staging table with filename label, included checkbox, file type, encoded size, decoded dimensions/pixel count, current state and specific refusal reason.
- A focused row editor for name, native width/depth in metres, anchor, permitted quarter turns and author/license. Use existing12×8m, centered anchor, all quarter turns and blank attribution defaults; image pixels do not imply physical metres. Each row retains its values when navigating to another row within this one batch.
- A reusable thumbnail/metre swatch for the focused row and an optional isolated sample of a chosen existing footprint. This sample is presentation-only and creates no binding or accepted building. No new automatic assignment is part of import.
- A truthful batch summary: included/excluded/invalid counts; added entries/resources; candidate joint pixels/records; canonical/archive estimates and retained history cost. Review and independent Apply remain separately metered.
- Reference-aware catalogue usage showing direct entry owners, manual building bindings and matching rule users, including disabled rules. Reuse existing safe single-entry/resource removal and shared-image replacement. Do not build a second resource manager or an automatic cleanup system.

Excluded: recursive folder/directory import, drag/drop folders, ZIPs, style/theme packs, remote fetching, SVG/animation, new codecs/dependencies, automatic naming-based classification, image resizing/compression/cropping, automatic fit/stretch, rule creation or rule-variant insertion, bulk replacement/assignment/deletion, matching changes, regional/tag rules, scatter movement, GPU/optimization, RCV09+ and merge/release/deployment. A file picker selecting several files is the entire initial bulk-input surface.

## Exact interaction and acceptance behavior

1. Start only from a clean catalogue/editor state. Finish or explicitly Cancel an existing catalogue/matching/physical draft first. One importer is active. Opening it cannot discard existing work.
2. Pick1..32 files. Freeze FileList order for the session. A33-file selection refuses as a whole, before decoding, with no truncation or installation. The32 ceiling counts all selected files, including invalid/excluded rows; use a new selection after Cancel for another batch. Selecting more files is not an implicit append or replacement of a live queue.
3. All initial rows are included. Scan bounded headers first; show per-row problems. An included invalid or over-budget selection blocks Review. The user must explicitly uncheck excluded rows. Exclusions and their count are visible in the summary; the app never silently accepts only the good files.
4. Once included headers and joint allowances permit decoding, normalize included images sequentially through the existing PNG/JPEG/static WebP safety path. Decoder output must agree with inspected dimensions. A decode failure marks that row and blocks Review until explicitly excluded or the import is cancelled. Already staged successes remain detached, never partially installed.
5. Edit per-row artwork metadata and inspect its swatch/footprint sample. Changing the focused queue row preserves every other row's settings. Changing the city, target editing scope or another tool cannot silently retarget this import. The target sample has no physical editing authority.
6. Review freezes the exact included files, keys, normalized pixels, settings, candidate city revision and full existing catalogue context. Changes to inclusion/settings invalidate that review and require a fresh one; while a review is active, forms are locked. E retains its existing tool context; import gets no global E shortcut.
7. Apply uses the existing independently validated catalogue transaction and exact empty physical consent. It either installs every included entry/resource as one revision/history/event, or installs none. Review success and header preflight do not guarantee that Apply/archive/history will fit.
8. Cancel, closing the importer, stale decode completion, city replacement, changed revision/session, competing accepted API edit and any budget/refusal discard or invalidate staged work without changing accepted physical/catalogue/matching/canvas/Palette/scatter state or their history. Late async completions are closed/discarded. An invalidated import is not silently rebased or retried.
9. After success, close/reset the queue and return to the ordinary catalogue. Repeat the next batch deliberately. Save/Open persists only accepted normalized catalogue content, not File objects, paths, queue settings, compressed originals, thumbnails or decode progress.

Zero included files cannot be reviewed. Duplicate filenames and equal pixels create independent resource/entry identities, not replacements, merges or deduplication. Allocate local keys independently of labels, avoid all existing catalogue keys, and preserve unrelated keys/bytes. Reusing a resource remains the existing explicit action after import. Only the filename basename is a default display label; do not store a directory path.

New entries are unassigned. Existing manual bindings, attached images and matching references remain exact. A rule only uses its already declared entry keys, so adding unused entries does not silently change automatic choices. The owner may later add an entry to a rule through08D's separate Review/Apply. Old stamp/image/Palette/scatter ownership remains independent.

## Formats, API and resource admission

Retain Schema12, catalogue1, matching1, canvas1, Palette1, scatter1, current envelopes1–6 and API0.66.0. Accepted bulk content is simply an ordinary full catalogue1 candidate sent through edit.previewArtworkCatalogue({text,expectedRevision}), or its existing generic operation. Apply/cancel/history/events and readonly catalogue inspection are reused. No bulk RPC, direct mutation endpoint, pending queue in a city save, envelope7, catalogue2 or API0.67.0 is needed.

Adding the first catalogue uses existing envelope5; an existing matching city remains6. Do not upgrade plain saves merely by opening/cancelling the queue. Ordinary city Save/Open, clearing/downshifting sections and frozen-reader refusals retain their current behavior. The prepared runtime may expose local staging constants to its own UI/test module, without changing the public saved contract.

Every row joins the same candidate and original budgets:

| Allowance | Preserved limit / interpretation |
|---|---|
|New stage ceiling|32 file handles/metadata rows per picker selection; not32 full-size images guaranteed to fit|
|Compressed input|2MiB per file, checked before reading its body|
|Image dimensions / pixels|At most2048 per dimension and1,048,576 pixels per image|
|Joint decoded pixels|4,194,304 across actual physical imagery, Palette and existing+included catalogue resources; no cross-domain or equal-pixel dedup credit|
|Catalogue entries/resources|256 each, including existing content|
|Joint records|9,216 across physical and all appearance sections; each new distinct resource+entry adds2 catalogue rows, and the catalogue root counts when first created|
|Archive|20MiB, existing depth/value/token guards unchanged|
|History|32 entries /16MiB; the complete included import is one entry, with existing full-state catalogue storage costs|
|Work|Existing6M preparation/inspection,2M Review,4M independent Apply and history paths; no new allowance or unmetered validation path|

Preflight the selected cumulative decoded cost before allocation wherever headers make it known. Do not mark a whole candidate successful merely because each file passed separately. Runtime decoding is sequential: one new ImageBitmap and one full-size scratch canvas at a time, closed/released after normalization. Reuse one focused-row thumbnail canvas rather than retaining32 full decoded canvases. Retain only included normalized RGBA chunks under the joint pixel allowance; release excluded rows' buffers and invalidate their pending reads. Accepted renderer caches retain their established separate lifecycle. These are explicit staging ownership assertions, not a promised total browser-heap cap.

Keep header parsing/normalization defenses, strict canonical RGBA, shared-reference closure, meaningful errors and independent archive/history admission. Text fields render as plain text. Inspect magic/header data, not a trusted extension or filename. Animated PNG/WebP, malformed/truncated files, SVG/executable content and unsupported inputs refuse before unnecessary decode/allocation where possible. A supported image with a misleading label remains harmless pixel input if the existing header/decoder checks admit it; names never supply executable behavior.

If an otherwise valid32-file candidate cannot fit existing Review/Apply/history limits, report the actual limit and retain exact accepted data. The user can explicitly exclude files or Cancel and use smaller batches. Do not automatically split one approved selection into multiple transactions, silently discard files, shrink pixels or raise a cap. If qualification shows the stated modest32-file success scene cannot fit, return with measurements before substantial workaround effort.

## Scene/action matrix

E01–E10 are the ten required checks, not ten new feature batches. Run each in Firefox and Chromium. Use frozen H13 close, T100 town, C1000 and M2048 fixtures as applicable; bind actual IDs/counts, file bytes/hashes and normalized pixels. Compare full accepted physical data for catalogue-only imports, and exact authored sections/history around refusal and replay. Pixel comparisons are within a browser, not exact cross-browser equality.

|ID|Scene and actions|Required evidence|Proposed existing lane|
|---|---|---|---|
|E01|H13; select1, mixed32 small valid files and33; include PNG/JPEG/static WebP, transparent pixels, duplicate names/equal content|One32-file stage and one atomic selected Apply;33 refuses without truncation; independent keys, exact independently decoded pixels/alpha, physical project unchanged|API|
|E02|Mixed stage; navigate rows, edit names/native sizes/anchors/turns/attribution, include/exclude/reinclude, swatch/footprint preview|Per-row settings retained; units/anchors truthful; invalid metadata/zero included blocks Review; no sample binding/physical mutation or hidden matching changes|API|
|E03|Valid files mixed with corrupt/truncated/animated/spoofed/oversized/unsupported inputs|Visible per-row reasons; included bad rows block the entire candidate; explicitly excluding them produces a new valid subset; accepted state/history stay exact until complete Apply|API|
|E04|Hold a real decode; Cancel/close/uncheck/replace city or accept another API edit, then release it|Late result discarded, revision/session/queue guards enforced, bitmap/canvas released, no stale row adoption or automatic retry, no partial install|API|
|E05|Staged import; Review/Cancel, attempt changes/stale/repeated Apply and wrong consent; successful Apply|Existing API/host used; exact[] physical effects/consent, independent Apply, one revision/event/history entry, invalidated review never publishes|Law|
|E06|Existing shared catalogue resources, manual bindings, disabled/enabled matching rules, attached art, Palette and scatter|New entries remain unassigned/unreferenced; existing pixels/keys/choices exact; usage counters identify owners; in-use deletion refuses; explicit existing unused-resource removal stays reversible|Law|
|E07|Supported1–6 saves; stage without Apply, Apply selected import, Undo/Redo, Save/Open and frozen readers|Queue/File/path/progress never serialized; accepted catalogue exact; version5/6 behavior unchanged; whole-batch replay, no new grammar, safe unsupported-reader refusal|Law|
|E08|Headers/selection below/at/above per-file and joint pixel/entry/resource allowances; repeated include/exclude/cancel|Cumulative preflight precedes unnecessary decode; no dedup credit; one active decoder/bitmap/scratch canvas, bounded focused preview, explicit release and no leaks/network|Supplement|
|E09|Near9,216 records,20MiB archive,16MiB/32-entry history and2M/4M work limits; modest success and heavier refusal|Independent success/refusal witnesses under actual meters; full accepted Snapshot/history unchanged on failure; no automatic splitting, image shrinking, partial install or raised allowance|Supplement|
|E10|Actual100/1000/2048 cities; import32 small files, normal physical edit, history/recovery, repeated stage/cancel and offline reopen|Actual counts and measured new group costs; matching/geometry/access/old tools retained, existing pines/art precedence intact; bounded lifecycle and exact source/build/run/attempt receipts|Supplement|

E09 distinguishes inspection/header admission, Review, Apply and history. Deliberately heavier inputs may refuse; do not falsify a required refusal if an input happens to fit. Existing RP10 pixel/archive and08C/08D limits/physical witnesses remain mandatory. New evidence must exercise the additional staging/combined transaction path rather than merely restating old results.

## Qualification and lane placement

Keep all105 Node test files, every existing case, module registration and immutable historical seal. Add focused staging/transaction tests within registered existing files or explicitly register any new file before changing the inventory. The default plan retains105 files; a new file is not implicit authority to drop/rebalance another file. Prefer the existing workbench/import test cohorts.

Add six mandatory08E receipt groups after the retained work in the existing two API, two Law and two RP10 Supplement workers. No entire matrix appended to one worker. Keep16 Node+23 browser=39 test workers within the40-shard allowance. Worker walls remain30 minutes, planners/aggregate5 minutes, each new group/RP10 guard900 seconds and individual action deadlines unchanged (15 seconds for the08C/08D mounted controls).

08D's newly added API/Law/Supplement groups measured15.5/9.6/88.4 seconds Chromium and17.3/10.7/112.3 seconds Firefox locally. These are planning inputs only;08E has no measured runtime cost yet. Measure its new groups and inspect current complete lane walls before publication. If any combined lane risks30 minutes, propose a concrete rebalance for approval without dropping tests or raising deadlines.

Receipts bind actual source/build/run/attempt/browser, staging producer and fixture/file hashes, exact E01–E10 rows, meaningful actions, semantic outcomes, ownership peaks, resource/work totals and atomic recovery. Aggregate must reject missing/stale/foreign/reordered/false-success evidence, with independent negative mutation checks.

Development uses focused checks for the new staging path and affected existing single-image/catalogue/matching/history boundaries. Do not duplicate the full hosted suite locally. Preflight the actual checked-in ordinary/completed push-range planners and every Node file's unique placement. A completed implementation uses the full prescribed same-source qualification gate because saved catalogue/history paths are affected. Launch it without waiting for completion; pending never means qualified. No CI for this review document alone.

## Implementation sequence and review boundary

1. Recheck exact08D head, PR and all required qualification jobs; resolve any fire before dependent publication. Record this bounded08E approval only after the owner gives it.
2. Add a detached sequential staging/session module using existing file validation, normalization and catalogue candidate construction. Add focused ownership/atomicity tests first where useful; no new codec or accepted state.
3. Add the multi-file picker/table/row preview and explicit inclusion/error summary in the one catalogue workspace, preserving one active editor and existing import/replace controls.
4. Integrate the selected full-state candidate through the existing metered Review/Apply/history/save paths. Independently check combined limits and reference preservation, including current matching.
5. Qualify E01–E10 in both browsers with measured existing-lane placement, strict receipt negatives, unchanged seals and exact route/inventory preflight.
6. Push only the authorized feature branch, launch required CI without waiting, provide the exact tested standalone and report local-versus-hosted status. Owner visual acceptance and future batches remain separate.

Relative complexity: Medium. Input normalization, saved format, matching and transactions already exist; the main work is multi-file session ownership, inclusion changes, truthful combined budgets and proving all-or-nothing recovery. This is not a theme-pack or importer framework rewrite.

Recommended approval text:

> Approve focused RCV-08E as written: up to32 explicitly selected local images, detached per-row staging and previews, one atomic existing catalogue transaction, E01–E10 in the existing API/Law/Supplement lanes. Retain catalogue1/matching1/envelopes1–6/API0.66.0, every test and limit,39 workers and focused local checks. Push only the authorized feature branch and launch required qualification without waiting. Keep folder import, bulk replacement/assignment/deletion, RCV09+, scatter movement, merge and release deferred.
