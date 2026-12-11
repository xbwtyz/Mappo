## Owner approval recorded December10,2026 Pacific

Owner explicitly approved09B1 canvas-preset1, P01–P12 and existing-lane placement. Implement this bounded slice with every test/limit retained, later batches deferred, focused local checks and full qualification launch without waiting. Prior09A exact57e5639d qualified41/41 jobs in48723862650, independently verified during implementation. The original proposal below is historical review context.

# Royal Canvas RCV-09B1 — Portable Procedural Appearance Presets

Status: concrete format/scope review prepared under the owner's “next approved” direction. Proceed with09B preparation; this newly specified detached format still needs review before runtime adoption. No implementation, commit, push or CI was started for this proposal. December10,2026 Pacific.

## Starting point and why this is a small slice

Repository xbwtyz/Mappo, branch feature/new-world-native-foundation, draft PR165. Clean local head57e5639dc438317d76bbf11d66b537001a57c475 (09A). Its qualification48723862650 was running at inspection:9 successful jobs,31 pending among40 created jobs, no failures observed; aggregate outstanding. Independently recheck exact source, PR and all required jobs before dependent implementation/publication and fix any fire first. A running gate does not block preparing this review and does not count as qualified.

The approved09A Gallery plan lists09B Theme Presets with a “Separate exact format, dependency and application contract” gate. This document supplies a bounded first slice rather than inventing a complete multi-domain theme container during implementation. Your direction advances09B; it does not need another generic campaign-start permission. Review here concerns the new concrete file grammar and behavior.

09B1 transfers existing saved procedural city defaults: ground/water/road/path/bridge colors and detail parameters, roof choices and lighting. Everything already has a canvas1 representation and existing Review/Apply. No new accepted fields, API or city-envelope version are proposed.

|Next slice|Purpose|Boundary|
|---|---|---|
|09B1, this review|Export/import authored procedural city defaults|No complete-theme claim; uses canvas1 only|
|Later09B combined-theme exchange|Bundle existing Palette materials,09A artwork and optional matching templates with explicit dependency mapping and selection|Separate combined-file/atomic-application proposal; no new tag/region matching assumed|
|Later09B scatter presets|Reusable distribution settings without another city's painted coordinates, suppressions or physical stamp IDs|Separate proposal for preset definitions, persistence, resource references and painting workflow; never place scatter merely by importing|
|09C /09D|Safe update ownership; creator expansion/demonstrations|Still deferred, as are RCV10+ and individual scatter movement|

This decomposition preserves the larger09B goals. It does not silently declare those later capabilities complete or approved in detail.

## What the user can do

In Palette's existing Saved Appearance workspace, add Export city appearance preset and Import city appearance preset. Export accepts only clean accepted state; finish/Cancel a draft or Review first. It downloads one .mappo-appearance.json file. Import uses the same workspace and one active editor, shows the proposed city-default field changes and masked settings, then uses the existing normal Review/Apply. No competing gallery/settings manager or forced wizard.

### Export authored defaults

Export exactly the current accepted canvas.defaults fields, plus an explicitly entered preset name and optional author/description/license. No implicit city name, account identity or personal metadata. Preserve which fields are absent versus explicitly set. Do not resolve or bake generator defaults, inherited regional/object choices, current screen colors or temporary preview controls into the file. A completely empty defaults object blocks export with guidance to save city-level settings first.

All existing valid surface keys, roof fields and city lighting fields are eligible, using their exact current enums, units and bounds. Export is read-only: no accepted key allocation, revision/event/history entry or saved-state changes. Identical accepted authored defaults and metadata produce identical canonical bytes. Capture/check the accepted revision; discard stale preparation rather than switching to a newer city silently. No partial download after resource exhaustion.

Exclude canvas.regions/objects, Palette recipes/images/bindings/paint, catalogue art, matching, scatter sources, project geometry/IDs/permissions, camera, viewing/detail toggles, temporary preview overrides, caches, pending edits and history. This file is not an image/style pack, a rendered-look capture or a complete theme. Explicit Palette or attached artwork can visually mask imported procedural settings.

### Import with per-field choices

Choose one preset file, safely parse/validate it, then display every incoming leaf field with current authored value (or Inherited), incoming value and Keep current / Use incoming choice. Use incoming is initially selected for supplied fields, making the preview useful; the panel clearly lists all proposed changes before Review. Offer Keep all current / Use all incoming. An absent incoming field always means leave destination intent unchanged, never reset/remove it.

Treat surface names containing periods as literal keys, using explicit path components; do not reinterpret them as user-executable property paths. No arbitrary JSON merge engine. Allowed leaf paths come only from canvas1's existing closed city-default schema. Reject duplicate/unknown paths and coercions. Per-field choices are temporary UI state, never saved as receipts or preset ownership.

Apply only selected incoming leaf fields onto the accepted destination defaults. Preserve all other fields, including other fields of the same roof/light/surface, plus every region/object override and its priority order. Removing/resetting a saved setting continues through the existing appearance editor; no null, deletion instruction or reset sentinel in a preset. Selecting no actual authored-state change disables Review without an event/history entry. Compare field presence and exact value, not the resolved picture: explicitly setting the current inherited value is a real saved intent change.

Build an ordinary complete canvas1 candidate from the current accepted canvas state, or nwEmptyCanvas if missing. Send it through existing previewCanvasAppearance({text,expectedRevision}) and normal independent Apply with exact[] physical consent. One accepted revision, one worldChanged event and one history step. The review must disclose that all matching objects can be visually affected while region/object overrides and explicit art remain dominant. Cancellation, replaced city, another accepted edit/review, late file read, stale/repeated Apply, invalid consent or exhausted limits preserves the exact accepted Snapshot/history. Do not auto-rebase or silently retry.

Pack metadata is file-only. The current canvas1 state has no preset-name, attribution, installation, family or revision record. Show this before Review. Save/Open retains accepted canvas fields, not the source file's name/metadata or choice table. Keep the original preset; re-enter file metadata on re-export. Persistent provenance/updates are09C decisions, not hidden new fields here.

## Proposed detached format — canvas-preset1

The companion schema and example are review drafts. Exact required root fields:

|Field|Closed contract|
|---|---|
|format|mappo-canvas-preset|
|formatVersion|1|
|requiredDomains|Exactly ["mappo.canvas-preset/1","mappo.canvas-appearance/1"] in this order|
|name|Nonblank well-formed string,1–256 characters|
|metadata|Exactly author, description, license; well-formed plain strings0–1024 characters each|
|defaults|Existing canvas1 city-default grammar, with at least one supplied field|

Copy the current canvas1 city/roof/lighting/surface definitions without widening any type, enum or bound; add minProperties1 only at this detached file's defaults root. Every nested present object remains nonempty. No extra fields, extensions, IDs, region/object rows, resources, Palette/matching/scatter sections or executable content. Canonical output uses existing bounded writer ordering and current canonical canvas field values; stable bytes for the same data. Negative zero, NaN/Infinity, duplicate/escaped duplicate or unsafe JSON keys, malformed Unicode/UTF-8, accessors, sparse arrays, unsupported version/domain and CSS/network expressions refuse. A structural schema alone is not runtime admission.

Accepted defaults include:

- Ground background/settlement/region/parcel color and variation.
- Road/path material (worn-stone or packed-earth), color, variation and inward-rim settings.
- River/lake/ocean color/variation/bank settings and existing wood/stone/iron bridge family presentation fields. These cannot reclassify a physical water body or bridge.
- Roof auto/flat/gabled/hipped; auto/tile/slate/thatch/stone; opaque color; visualHeightMetres0–30.
- Lighting direction0–360°, intensity0–1, opaque color and shadows boolean.

See the exact companion schema for all field paths and bounds. Colors remain lowercase opaque #rrggbbff; existing Palette alpha support is untouched. Metres remain metres, not screen pixels. Auto remains an explicit saved value, distinct from missing/inherited. No silent normalization/rounding of authored numbers or alteration of existing inward clamps.

No new city representation: retain Schema12, canvas1, Palette1, scatter1, catalogue1, matching1, artwork-pack1, supported envelopes1–6 and API0.66.0. Adding the first accepted canvas section uses the existing envelope4 rules; cities needing5/6 stay at their required versions. Opening/cancelling never upgrades a city. Frozen09A rejects the new detached preset safely through its old importers, while it can open cities produced after09B1 application because the saved fields are already canvas1. Schema11 and earlier remain unsupported. Old Palette/stamp/artwork exchange remain unchanged.

## Engineering bounds

Reuse the bounded archive scanner/writer, canvas1 validation/canonicalization, saved-appearance editor and existing host transaction. A small pure helper can export a whitelist, flatten allowed incoming leaves and construct the selected merged candidate. All scanning, field enumeration/selection, merge construction and validation share one existing6M preparation/export meter; Review2M and independent Apply4M stay separate native actions. No new parser, runtime network dependency, arbitrary merge instruction language, raster allocation or new public API method.

Preserve20MiB input/output, depth64,1,200,000 values,4096 token guards;9,216 combined records;32 history entries/16MiB and every image/pixel/resource limit even though this preset contains no pixels. Empty or oversized files refuse before unnecessary work. Full actual city archive/history admission remains mandatory; a small preset is not permission to ignore a heavy existing city's history cost. Do not split a chosen edit, drop fields, increase work allowances or hide a refusal to make the scale witness pass. Report any required modest-scene blocker before workaround effort.

Relative complexity: Medium. Saved settings and transactions already exist. The substantive work is exact absence/value merging, clean accepted-state export, conflict/masking disclosure, asynchronous ownership and proving physical/format/history invariants. No rendering optimization or backend change.

## Scene/action matrix — P01–P12

Twelve checks for09B1, each in Firefox and Chromium. Freeze assets/inputs and bind actual source/build/run/attempt, producer/schema/fixture hashes and semantic results. Use existing H13, actual T100/C1000/M2048, styled/masked and near-capacity fixtures. No runtime evidence is claimed by this planning document.

|ID|Scene/actions|Required result|Existing lane|
|---|---|---|---|
|P01|Export city with partial defaults; repeat; empty defaults; dirty/reviewed state|Only clean accepted authored fields and explicit metadata; deterministic bytes; no fallback baking; empty/dirty export blocked; revision/history/events unchanged|API|
|P02|Export destination with saved fields plus regions/objects, temporary preview controls and unrelated art|Independent whitelist excludes every unrelated field/ID/domain; missing and explicit auto/zero/false values retain their meaning|API|
|P03|Import partial roof/light/surface preset; Keep/Use individual fields and all toggles|Exact per-leaf merge; literal dotted surface keys; unselected/absent destination fields preserved; all-Keep/no-op blocked; inherited-to-explicit counts as real change|API|
|P04|Malformed/future/hostile files and exact field bounds|Unsafe/duplicate keys, bad UTF-8/Unicode/numbers/colors/enums/domains/empty maps refuse atomically; no executable or network behavior|API|
|P05|Preview/Review/Cancel/Apply; wrong consent; repeated/stale Apply|Existing canvas path and independent metered Apply; exact[] physical effects/consent; one revision/event/history entry; failure preserves accepted data|Law|
|P06|Regions/objects, custom Palette, attached/manual/automatic art and scatter|Only chosen city-default fields change; exact physical geometry/identity/access/permissions and unrelated records; region priority/inheritance unchanged; masking accurately disclosed|Law|
|P07|Supported1–6 envelopes; apply, Undo/Redo, Save/Open, frozen09A|Existing envelope4/5/6 rules; exact field replay and old-reader compatibility; file metadata/choices absent from saves; no queue-only version change|Law|
|P08|Hold file read; Cancel/replace city/competing accepted edit/review; release old read|Late result discarded, no stale adoption or rebase; no draft loss elsewhere; session/file text and choice state released; accepted state/history exact|Law|
|P09|All existing Palette/collection updates, artwork-pack1 and illustrated stamps; wrong importer|Old routes and local-customization behavior retained; new preset safely refused by wrong/frozen importers; no reinterpretation or partial application|Supplement|
|P10|Input byte/depth/token/value and work bounds; existing near-record/archive/history city|Actual safe success/refusal under original meters, no raised cap/reset/splitting/partial output or accepted mutation; no pixel allocation|Supplement|
|P11|Actual100/1000/2048 buildings; modest preset, physical move, Undo/Redo and offline Save/Open|Actual counts/work/timings and exact physical/appearance recovery; Artistic/Hybrid/Physical behavior and current art precedence retained|Supplement|
|P12|Repeated import/cancel/export; temporary display choices; clean city reimport|Session lifecycle bounded, file-only metadata disclosure truthful, viewing controls unchanged; stable accepted settings/bytes and no network or unrelated data leakage|Supplement|

Per-browser image/semantic witnesses supplement exact source-record comparisons; do not assume cross-browser pixel equality. Receipt mutation tests must reject missing/reordered/foreign evidence, false success/refusal, changed work/limits and incomplete actual scale/cancellation proofs.

## Qualification and approval boundary

Propose API P01–P04, Law P05–P08 and Supplement P09–P12 as six additive groups in the current two-browser lanes, after all retained work. Preserve105 Node files, every case and frozen seal; add registered focused cases/modules. Keep16 Node+23 browser lanes=39 workers within40 slots,30-minute walls,5-minute planner/aggregate,900-second group guards and15-second actions.

09A's added groups measured14.0/53.8/164.8s Chromium and15.6/68.7/167.7s Firefox locally. These are prior group costs, not09B1 measurements or completed hosted lane walls. Inspect completed09A lane totals and add measured09B1 costs before publication. If combined lanes risk current walls, present a concrete reassignment; never drop tests or silently extend deadlines.

After this format/scope review: verify exact09A qualification, record bounded authority, implement09B1 only with focused local checks, generate canonical developer schema/examples, preflight actual ordinary/completed push ranges and unique105-file/39-worker placement, push only the authorized feature branch with the required full batch marker and launch qualification without waiting. Do not duplicate full hosted CI locally or call pending CI qualified. Owner visual review remains distinct. No merge/release/deployment,09B combined themes/scatter persistence,09C/09D, RCV10+, tag/region matching, individual scatter movement, GPU/optimization or increased allowances.

Review decision requested: ratify canvas-preset1 and this focused09B1 behavior/P01–P12/lane placement before runtime adoption. The reason for this specific review is the approved Gallery split's separate exact-format gate; generic09B advancement is already authorized by “next approved.”
