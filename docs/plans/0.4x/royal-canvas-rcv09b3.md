Implementation evidence: [09B3 report](../../development/reports/royal-canvas-rcv09b3.md) and [checkpoint](../../development/checkpoints/royal-canvas-rcv09b3.json). Exact-source hosted qualification pending; approved proposal retained below.

Owner approved this focused proposal as written on December11,2026 Pacific. Implementation authorized; exact-source qualification remains mandatory.

# Royal Canvas RCV-09B3 — Reusable Scatter Presets

**Status: focused proposal for owner review. No implementation is authorized by this document.** Prepared December 11, 2026 Pacific. This pass creates review artifacts only; it does not change runtime, Git, CI or accepted city data.

## Entry and purpose

Repository `xbwtyz/Mappo`, branch `feature/new-world-native-foundation`, draft PR165. Local/remote PR head independently verified as `b8a57cd6585d94d306750584d087c6f60aade170` (09B2). Its standalone is SHA256 `c15a0a0d21fb3f494db41120893be5e540773ef85dd4a4c4de48ce1eb7ddacfe`, 2,012,305 bytes; API0.69.0, Schema12, scatter1, envelopes1–8 and54 engine modules. Its exact-source [qualification48857859862](https://github.com/xbwtyz/Mappo/actions/runs/48857859862) is now independently verified **41/41 successful jobs**, including the required aggregate. The checked-in checkpoint's pending label is historical; the live result establishes this qualified planning baseline. Recheck the exact head/PR and all required jobs before implementation/publication; correct any fire first. Planning can proceed while qualification runs.

Read AGENTS.md and the development/communication policy, the07 scatter contract and actual validator/evaluator/editor, the09B1 split and09B2 boundaries. The remaining goal is reusable **distribution settings**, without copying another city's painted areas or physical asset identities.

**Recommended user outcome: export one grove's settings, load them as a new destination draft, choose any custom prop replacements, then paint your own area and Review/Apply normally.** Save the ordinary city file to retain accepted sources.

|Before|After09B3|
|---|---|
|Re-enter seed, density, spacing, variants and exclusions for another city|Export/import one reusable scatter-preset1 file|
|A custom variant points at a source city's stamp ID|The file names a logical prop slot; explicitly bind it to a destination decorative stamp or built-in replacement|
|Copying raw scatter JSON can carry source coordinates and suppressions|Only settings travel; new source starts with no paint, erase, local exclusion shapes or hidden-instance IDs|
|An imported profile's persistence could be unclear|It stays a draft until normal Apply; accepted empty or painted sources save through unchanged scatter1|

## Focused scope and boundaries

Include one-preset export/import in **Visual detail → Vegetation and props**, alongside the current source selector. Retain the current painter, built-in appearances, stamp references, source editing, independent Review/Apply, source deletion, history and one portable city save. No separate persistent preset library or new accepted data root is needed.

The complete profile includes algorithm, seed, cell size, density, minimum source spacing,1–8 weighted variants with scale/rotation ranges, four clearance distances and the protected-area exclusion flag. Built-ins remain oak, pine, shrub and rock. Existing decorative stamps, including already installed image-bearing stamps, can be used through explicit destination bindings. This batch generates no new artwork and embeds no stamp geometry/images.

Exclude preset collections/bulk import, automatic stamp or image installation, fingerprints/name-based auto-binding, editing existing painted sources by applying a preset, preset lineage/tracking/updates, theme1 extension, full combined scatter-theme exchange, source strokes/polygons/erasures/custom exclusion shapes/suppressions, physical placements/stamps in the file, individual scatter movement, new distribution algorithms or cross-source spacing,09D/RCV10+, GPU/general optimization, capacity changes, merge/release/deployment.

09B3 closes the **standalone reusable-scatter-settings** gap. Theme1 remains09B2's existing four-part snapshot; including scatter presets inside a combined theme remains a separate format/integration decision. Do not call the entire Gallery or Royal Canvas finished because this focused slice ships.

## Export accepted source settings

Add **Export selected source preset**. Require a clean accepted selection: finish Apply or use Reload saved sources/Cancel first if the current scatter draft is dirty or another Review is active. Export never captures half-drawn shapes or silently accepts/discards a draft.

Copy the selected accepted source's exact profile values and variant keys/weights/ranges. Require an explicit preset name (may be prefilled from its authored source name) and optionally claimed author/description/license; never infer city/account identity. Inform the user that operations, local exclusion shapes, hidden IDs and all source/world identities are omitted. A source with no painted operations can still export its accepted settings. Export is read-only: no accepted revision, allocation, event or history change.

Preserve source variant values, including permitted rotation ranges; built-in pines remain visually north-up under the existing renderer even if a stored range is nonzero. No normalization, random reseeding, renamed variant keys or flattened derived instances. Canonical variant-key ordering is permissible in the detached file; leave the accepted source array untouched.

For each distinct referenced decorative stamp, create one file-local slot. Reuse that slot for all variants that reference that same source definition. Allocate deterministic aliases by sorted variant-key traversal, not by exposing the definition ID; distinct definitions with identical display names remain distinct slots. Slot names are readable labels, not identity claims or matching rules. A missing/functional/unsupported source stamp blocks export; never silently substitute it or drop its variants.

The file contains no source key, definitionId, entity/world/document ID, source-city metadata, geometry, pixels, dependency pack, resource key, file path, operation, custom exclusion shape, suppression, per-building setting, viewing preference, cache, Review token or history. User-entered attribution/name text is intentional data, not sanitized or interpreted as an ID. The same accepted profile, selected source data and entered metadata yield identical canonical bytes. Validate the complete detached file and output byte cap before download.

## Import and painting workflow

Add **Import scatter preset**. Opening requires the same clean single-editor state. Choose one file; strictly validate its full grammar, ranges and slot closure. Display its name, claimed metadata and all profile values before staging. The inspector is informational, not a physical placement permit.

For built-in-only presets, no bindings are needed. For custom slots, show the required slot labels and variants using them. Every slot starts **Unresolved**, even if a destination stamp has a matching name. Choose an existing eligible decorative stamp or explicitly choose oak/pine/shrub/rock as a replacement. A functional stamp, missing/stale asset ID or arbitrary entity must refuse. Several slots may intentionally use the same destination stamp/built-in; each slot still needs exactly one binding. Never merge variant keys/weights or guess from names/hashes.

Use one focused slot picker and one reusable destination picker, with up to8 mapping-summary rows; do not duplicate thousands of options into eight separate galleries. A single focused appearance sample may use the existing renderer and borrowed accepted resources. Label it **appearance only**. No predicted placement count or synthetic scene is represented as the destination result. Full placement preview starts after the user paints and requests the existing Review.

The primary action is **Add as new draft source**. It performs bounded detached parsing/mapping/current-context checks, then adds exactly one fresh source to the existing scatter draft. It does not call Apply, create a Review or modify accepted city data. All other accepted source records stay exact. Use the preset name as the editable new-source name by default; duplicate names do not identify or overwrite a source. Allocate a collision-safe ordinary grove key from the captured clean destination source roster, not from an imported source ID.

Materialize the new source with:

- The entire imported profile, with explicitly resolved existing scatter appearance types.
- Fresh source key and chosen name.
- `operations:[]`, `exclusions.custom:[]`, `suppressed:[]`.

Select that new draft source and show **No area painted yet — Paint, then Review and Apply**. Do not arm painting automatically when the file picker closes. The user may adjust the ordinary fields, paint/erase/exclude with existing tools, then **Review distribution → Apply reviewed detail**. That is one ordinary scatter transaction and one Undo/Redo step covering the newly accepted source/settings/paint. Alternatively, the user can Review/Apply the empty source to save its settings for later; the existing engine permits zero operations and derives zero instances. Importing alone never paints an area or places a physical object.

There are no per-field Keep/Use merge decisions because a preset only creates a new source. Existing groves are not restyled, reseeded, rebound or suppressed. After staging, another preset import/export is blocked while that draft is dirty; finish Apply or Reload saved sources first. Regular explicit scatter editing retains its current behavior. A separate command to apply a preset to an existing painted source is deferred.

Cancel before Add clears the detached file, mappings and sample with no draft/accepted mutation. After Add, existing Reload saved sources/Cancel review discards changes. Preserve current **Close hides a scatter draft** behavior; hiding is not accepting or discarding it. Save native exports accepted data only. A city/revision change invalidates an open import; a staged ordinary dirty draft follows the existing stale-base rule and requires explicit reload, never silent rebasing. Late reads cannot overwrite a newer file/draft/city. Export/import cannot erase another pending editor's work merely by opening.

## Proposed detached contract — scatter-preset1

Companions are review-only structural schema, documented examples and a separate built-in-only example file. The examples wrapper is not an importable collection. All root fields are required; extra fields refuse.

|Root field|Exact proposal|
|---|---|
|`format`|`"mappo-scatter-preset"`|
|`formatVersion`|`1`|
|`requiredDomains`|Exactly `["mappo.scatter-preset/1"]`, a detached-file domain only|
|`name`|Well-formed nonblank text,1–256 characters|
|`metadata`|Exactly `author`, `description`, `license`; well-formed plain text0–1024 characters each|
|`stampSlots`|0–8 unique `{key,name}` records; every declared slot is used, and every referenced slot is declared|
|`settings`|Exactly `algorithm`, `seed`, `cellMetres`, `density`, `minSpacingMetres`, `variants`, `exclusions`|

A variant has existing `key`, `weight`, `scale:{min,max}`, `rotationDegrees:{min,max}` and either `{kind:"builtin",key:"oak"|"pine"|"shrub"|"rock"}` or `{kind:"stamp-slot",slotKey}`. The latter exists only in the detached format; accepted scatter1 continues using `{kind:"stamp",definitionId}` after explicit binding.

`settings.exclusions` has only `buildingClearanceMetres`, `roadClearanceMetres`, `pathClearanceMetres`, `waterClearanceMetres`, `protectedAreas`. There is no custom-shape array in a preset. Empty/missing variants refuse. Unknown algorithms, extra appearance fields, geometry, embedded art, URLs/scripts as executable references, migration hints, partial/null resets or update ownership do not enter the grammar.

|Profile/file bound|Unchanged value or proposed narrower file-route bound|
|---|---:|
|Algorithm|`grid-jitter-1` only|
|Seed|Unsigned32-bit integer|
|Cell size|2–100m|
|Density|0–1|
|Spacing and each clearance|0–32m|
|Variants / logical stamp slots|1–8 /0–8|
|Weight|Integer1–100|
|Scale|0.25–4, min≤max|
|Rotation|0–360°, min≤max; built-in pine rendering remains north-up|
|Variant/slot key|Existing scatter grammar `[A-Za-z0-9][A-Za-z0-9._-]{0,63}`; opaque labels, never property paths|
|Encoded preset file|**64KiB UTF8**, one settings-only preset, no assets; does not change existing20MiB routes|

Native admission must additionally enforce exact unique key/slot closure, canonical JSON/numbers/base64-independent text safety, finite values/no negative zero, well-formed UTF8/Unicode, duplicate/escaped-duplicate and unsafe JSON property rejection, closed dense arrays/no accessors/sparse/extra members, all existing scalar bounds and metering. Structural schema validation is not context admission. No truncation, coercion, reseeding or silently omitted variant makes a file valid.

Temporary binding input is exactly an array of `{slotKey,appearance}`, one per declared slot, with appearance an existing built-in record or `{kind:"stamp",definitionId}`. No extra/missing/duplicate/foreign mappings. Built-in-only presets require `[]`. Revalidate the actual captured destination asset roster before staging; name labels confer no authority. Importing graphics/stamps is a separate existing user action.

## Architecture, API, persistence and laws

Share a small pure preset validator/export/materializer with the existing scatter editor; reuse the authoritative native scatter1 validators/evaluator, source construction, visual renderer, current joint census, archive and host history. One focused import/export panel participates in the single-editor/lifecycle guards. No new rendering engine, persistent preset shelf, generic merge mechanism or history implementation.

Proposed **API0.70.0** adds two read-only methods/capabilities: `world.getScatterPresetContract()` and `world.inspectScatterPreset({text})`. Contract returns deeply frozen schema/binding grammar and bounds. Inspection uses one fresh6M read meter, validates the file and reports profile, unresolved slots, claimed metadata and file cost without retaining data, mutating accepted state, invalidating another Review or binding assets automatically. Eligible existing decorative definitions may be reported from the accepted context, with names/IDs and no fabricated availability/compatibility. Public export/import editing remains the UI/helper plus existing `edit.previewScatter({text,expectedRevision})` / generic `scatter-edit` and normal Apply. **No new edit method, generic operation or accepted Snapshot field is proposed.**

Detached read/staging/export has a shared6M meter with no nested resets. Once a mapped source and locally drawn masks are materialized, Review receives the ordinary scatter1 candidate JSON. This carries no file-install ownership claim. Existing Review2M and independent Apply4M freshly parse/validate/evaluate that full state, current stamp references, physical context, resource/count/work/archive/history bounds and exact consent. Original files, mapping UI or inspection results are never validation receipts. UI metadata is not injected into saved sources or used to skip native admission.

Show scatter-domain records separately from the **complete** destination census: physical records, Palette, canvas, catalogue, matching and both update trackers must all count. Reuse current combined accounting, and cover any necessary scatter Review reporting/check integration within this path without changing older field meanings or limits. File/staging cost is not an Apply guarantee. Large or already-dense valid cities can still refuse within fixed Review/Apply/history budgets, with accepted state intact.

No new saved representation: keep Schema12, scatter1, Palette1, canvas1, catalogue1, matching1, theme1, existing artwork/preset tracking/exchange and envelopes1–8. Theme1 is unchanged and refuses an added scatter field. Accepting the first ordinary scatter source uses existing envelope3 rules; higher-domain cities stay at their actual required version/order. Loading/cancelling a preset does not upgrade a city. A B2 build can open resulting accepted scatter1 cities and safely refuses the unsupported detached preset through its older importers. No Schema11 migration.

One city file stores accepted empty/painted sources and their resolved existing stamp references. File-level preset metadata/slots are not persisted; keep source preset files separately. An accepted empty source uses one of64 source slots. Removing its last source uses the existing reviewed deletion/domain downshift rules; do not silently discard empties on Save/Open. Existing referenced decorative definitions/resources stay reference-protected and count once under current ownership rules; no image/entity duplication is introduced merely by a preset.

Record charge remains scatter root1 if first introduced, each new source1 and each variant1; no separate preset/slot record. Other source operations, custom masks and suppressed IDs remain charged under existing rules. Preserve64 sources,512 operations,8 variants/source,128 custom exclusions,4,096 suppressed IDs,131,072 candidate cells,4,096 derived instances/source,8,192 derived instances/city,9,216 joint records,10,240 relationships,20MiB city archive and32-entry/16MiB history, all image and work allowances. No artificial lowering of old limits either.

Determinism remains `sourceKey + seed + grid coordinates` with unchanged streams. Fresh keys, different destination obstacles or different bound stamp sizes can change a newly painted arrangement; a preset does not promise the source city's exact placements. Once accepted, instance identities stay stable under the existing laws across camera/view/Save/Open/unrelated edits. Spacing is the current within-source rule: two overlapping groves may overlap visually; no cross-source avoidance is added. Existing suppressions, local masks, custom stamps and both trackers remain exact when only the new source is used. Built-in pine north-up, filled/live polygon preview, E finishing the polygon only, persistent pending masks and separate Review/Apply remain mandatory. Physical conversion remains the existing separately reviewed operation with unchanged source suppression/history.

## Scene/action matrix — SP01–SP12

These are12 checklist rows, not12 new feature batches. Execute each in Firefox and Chromium on the same source/build with actual scene and work evidence; retain every older witness.

|ID / group|Scene and actions|Pass criteria|
|---|---|---|
|**SP01 / API**|Accepted built-in grove, empty source and custom-stamp grove with operations/custom exclusions/suppressions. Export twice; inspect the source/destination JSON and dirty-export refusal.|Stable exact settings-only bytes; shared definition becomes one logical slot, identical-name distinct definitions remain separate; no implicit IDs/coordinates/assets; source/city/revision/events/history unchanged; dirty state is not silently exported or cleared.|
|**SP02 / API**|Valid profile extremes, all four built-ins, seed0/max, density0/1, spacing/clearance0/32, weight1/100, scale0.25/4 and rotation0/360. Reject malformed/unsupported/oversized files and public inputs.|Exact closed grammar and64KiB cap; min/max/unique slot closure; no negative zero/coercions/accessors/sparse arrays/duplicate escaped JSON keys/invalid Unicode; inspection preserves an unrelated pending Review; no retained state or authority.|
|**SP03 / API**|Custom slots sharing/differing names, multiple variants sharing a slot, missing/functional destination stamps and mapped image-bearing decorative definitions. Bind to existing stamp, explicit built-in replacement, then omit/duplicate a mapping.|No auto-name/fingerprint adoption; all mappings explicit and freshly context-valid; no variant dropping/merging or asset import; valid shared mapping preserved; invalid/unresolved Add refuses without changing the old clean draft or accepted city; borrowed art preview is bounded.|
|**SP04 / API**|Occupied grove keys/names and all other visual domains. Add a profile, cancel before Add, change/reload city while reading, repeat after accepted import; try another import/export while dirty.|Add creates only one fresh unpainted draft, selected but drawing unarmed; zero accepted allocation/revision/events/history/placements; name is not identity; stale reads cannot take over; dirty draft is protected; repetition is an independent source.|
|**SP05 / Law**|New imported source in a13-building scene: brush/release, polygon/cursor preview, E finish, erase and custom exclusion. Review/Cancel, then Review/Apply/Undo/Redo.|Zero paint before user action; live filled polygon/cursor line and persistent pending overlays; E finishes drawing only; actual derived distribution preview comes from native Review; one exact-consent reversible edit accepts settings plus paint; Cancel retains accepted state.|
|**SP06 / Law**|Township with roads/paths/water/bridges/protected regions, existing planted sources/suppressions and customized Canvas/Palette. Paint a destination area; test exclusion flags and several visual modes/zoom levels.|Current clearance/protection and physical picking/geometry laws retained; old sources and instance identities remain exact; new-source spacing follows current within-source semantics; no camera-dependent reseed; false flags do not grant physical edit permission.|
|**SP07 / Law**|Built-in pines with nonzero stored rotation; decorative stamp with actual pixels and large/rotated/holed footprint; unsupported/removed/rebound reference. Paint/review and separately use existing physical conversion.|Pines point north in every supported view; other rotation controls retain behavior; mapped stamps use existing native visual geometry/images without duplicated resources; bad references refuse; referenced deletion stays protected; conversion follows original physical consent/access/history and suppression rules.|
|**SP08 / Law**|Cities containing09C1/09C2 tracking, matching/manual art and existing source overrides. Save an imported empty source, paint it later, and exercise stale/wrong/repeated consent and coupled history.|Empty source derives0 instances and persists; paint later is a separate explicit edit; both trackers/materials/art/matching/old sources remain exact; independent Apply proves current references/context; one revision/event/Undo for each accepted ordinary action, no partial updates or silent rebase.|
|**SP09 / Supplement**|Source export/import across cloned/current cities requiring envelopes1–8; accept empty and painted sources; Save/Open and actual latest/previous recovery; frozenB2 opens resulting city and refuses detached file.|No new city field/domain/version; correct existing closure/downshift; accepted empty sources retained; draft/metadata/binding controls absent from saves; exact current-format portability and corruption/oversize refusal; stale binding to another city is rejected.|
|**SP10 / Supplement**|Exact64-source and8-variant caps; 63→64 succeeds,65 refuses. Joint9,216 record boundary with both trackers; retained operation/custom/suppression/candidate/instance/archive/history boundaries; wrong bindings and low-work meters.|Correct1+source+variant charge and complete joint census, no preset/asset pixel charge; every fixed limit retained; valid boundary success where all other limits permit, explicit atomic refusals otherwise; no truncation, copied masks, variant shrinking, hidden reseeding or nested meter reset.|
|**SP11 / Supplement**|Actual100/1,000/2,048-building cities: stage/accept small empty preset, paint a bounded free-area patch and Review/Apply; physical move plus Undo/Redo, Save/Open offline; representative DPR1/2 and view controls.|Actual counts/fixtures and successful fresh Review/Apply work recorded; useful painted positive at each scale, not merely an empty-source claim; physical/source identity and native history preserved; original standalone/offline picking/drawing works; active graph/observer/current-UI seal inventory and frozen references verified.|
|**SP12 / Supplement**|Six import/sample/Add/discard cycles, export cancellation, held reads after Cancel/replacement/another Review, stale staged draft and Close/reopen; focus all8 slots/samples.|Bounded one-file/one-focused-sample ownership and released scratch/URLs/listeners; no accumulating bitmaps or source adoption; no late overwrite; Close's retained draft is truthful; no unexpected saved/viewing preferences or network calls; original Cancel/Reload semantics preserved.|

Extend existing Node contract/workbench/API/archive/history/gate files without changing the105-file roster. Cover exact schema/native grammar and golden source values, stable slot export/remapping, min/max/no-op states, zero-area persistence, key collisions, closures, full joint charges, stale/consent/refusal/source identity, canonical Save/Open and receipt mutation negatives. Test implementations must assert the named scenarios; boolean receipt flags alone are not proof. Never remove or weaken retained tests.

## Lane placement, evidence and approval

|Existing lanes, both browsers|Append after all retained09B2 and earlier witnesses|
|---|---|
|`current-api-chromium` / `current-api-firefox`|SP01–SP04|
|`current-law-chromium` / `current-law-firefox`|SP05–SP08|
|`palette-rp10-chromium-supplement` / `palette-rp10-firefox-supplement`|SP09–SP12|

Preserve16 Node shards +23 browser lanes =39 workers; the40th slot remains unallocated. Job wall30min, group900s, actions15s; all application/data/storage/history/work limits stay. Same-source/build/browser/producer/input/schema/run/attempt receipts and required aggregate remain strict. The now-qualified09B2 baseline lane walls are558/675s API,577/690s Law and632/741s Supplement (Chromium/Firefox). Recheck the exact qualified entry before adding work; these historical measurements are not a09B3 duration guarantee. Measure new groups/accumulated headroom before publication. If they cannot fit, report measured cost and propose a smaller slice or separately reviewed placement; never silently change lanes, deadlines or coverage.

Focused local implementation checks only; no duplicate full local CI. A completed approved batch still gets actual ordinary/completed push-range routing and unique105-file/39-worker preflight, authorized feature-branch push and full hosted qualification launch without waiting for completion. No push/CI was done for this proposal.

**Complexity: medium.** Most work is a small closed file format, explicit prop mapping and careful integration with existing dirty/stale source state. Rendering, placement laws, saves and transactions are reused. Trade-offs: no persistent preset shelf or metadata in a city; an accepted empty source consumes one source slot; custom graphics must already exist or be explicitly replaced; seed/source-key/obstacle differences mean different arrangements; combined-theme integration remains deferred.

A disposable existing-engine precheck, not09B3 implementation/qualification, confirmed empty ordinary sources at actual13/100/1,000/2,048 buildings:0 instances, four scatter records for the default two variants, unchanged physical project. At2,048, existing raw-source Review used65,475/2M and Apply2,998,110/4M work. This supports the architecture only; custom mapping, new UI and painted browser cases remain to be implemented and qualified. No implementation suite was run and Git remains unchanged.

**Requested decision:** approve focused09B3 as written: **scatter-preset1**, the companion schema/examples, one settings-only file≤64KiB, explicit destination prop bindings/built-in replacements, new-source draft workflow with optional accepted empty source, **two read-only API0.70.0 methods**, unchanged ordinary scatter Review/Apply/save formats, **SP01–SP12** and the proposed existing-lane placement. Preserve every test/limit/39 workers; use focused local checks and launch required qualification without waiting once implementation is approved. Later scope, merge/release/deployment stay deferred. Record authority and reverify a qualified09B2 entry before runtime implementation.

Preparation checks: Draft2020-12 schema validation passes for both documented preset objects and the standalone built-in file, plus both temporary binding examples.14 malformed structural fixtures and the non-importable examples wrapper refuse. SP01–SP12 are present exactly once. Existing native scatter validation/evaluation accepts the example profiles materialized as empty sources, including explicit built-in replacement and a real installed decorative-stamp binding, and rejects a missing-stamp binding. These are authoring/component prechecks only, not09B3 runtime or browser qualification. No runtime source, commit, push or CI dispatch was changed.
