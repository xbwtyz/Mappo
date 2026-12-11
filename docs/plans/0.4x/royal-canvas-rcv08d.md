# RCV-08D — Automatic artwork matching

December 10, 2026 Pacific. Owner approved starting08D. Exact saved matching format below is a proposal awaiting the separate data-contract review required by the ratified Royal Canvas contract. No runtime format or API changes are made by this document.

## Starting point and outcome

Repository xbwtyz/Mappo, branch feature/new-world-native-foundation, draft PR165;08C source02d8f5a323736b08ebbe4e5d94afc7dd577fbe47. Its Native Qualification run48708704618 was still running on entry:26 jobs passed,14 browser jobs pending, no failures observed. This is not full acceptance. Recheck exact-source results before dependent implementation; handle any fire before publication. Do not wait unnecessarily or rerun the existing full suite locally.

Today artwork is assigned to each building manually.08D adds opt-in, saved rules that choose compatible existing catalogue artwork automatically. Preview and explain the results before Review/Apply. The same city, rule seed, artwork and building IDs produce the same choice after pan/zoom, physical-registry reordering, unrelated edits and Save/Open. No rule is enabled implicitly on old saves. Existing attached images and manual catalogue bindings keep priority.

Initial matching is city-wide and rectangle-only. A rule filters native local footprint dimensions and existing functional class, references up to16 weighted catalogue entries and chooses only a permitted quarter turn that meets its declared size tolerance. Images retain their native metre dimensions and approved anchors, clip to the physical footprint, and never stretch, mirror, warp, reshape a building or manufacture road access. Unsupported/nonmatching buildings use their existing procedural roof. Region-specific rules and user-authored semantic tags are deferred; no meanings are inferred from filenames.

## User workflow

Palette → Artwork catalogue → Automatic matching opens one matching editor, with enabled toggle, rule name, priority, seed, footprint width/depth ranges, functional-class filter, native-size tolerance and weighted entry choices. Add/reorder-by-priority/edit/delete rules through a detached live preview. Show rule/entry/turn or a specific fallback reason for the selected building, plus matched/fallback/masked counts. Equal priorities use stable keys, not click order. Editing a seed deliberately changes variants; camera movement cannot.

Inspector exposes the resolved source: Attached image / Manual catalogue / Procedural override / Automatic rule / Procedural fallback. Choose Auto to inherit matching, or Procedural to suppress it. An existing manual binding must be removed using its existing reviewed action before a Procedural override can take effect; never erase manual work silently. Explain masked choices. Dirty forms stay pinned until Apply or explicit Cancel. Existing E and physical-tool context remain unchanged.

Review lists changed rules/overrides and the actual buildings whose effective artwork changes, including fallback. Report joint records, unchanged catalogue pixels, archive/history bytes and actual work. Apply independently recomputes and validates the candidate under the existing meter. One edit produces one revision/history step and exact empty physical consent. Cancel, stale input, exhausted work/history and malformed references preserve accepted data/history. Save remains one city file. Automatic matches are derived, never converted into accepted per-building bindings.

## Exact saved-format proposal

Keep catalogue1, canvas1, Palette1, scatter1, Schema12 and existing asset packs unchanged. Add optional root `matching`, format `mappo-artwork-matching`, formatVersion1, required domain `mappo.canvas-matching/1`. Nonempty matching requires portable envelope6 and that domain last in the existing fixed domain ordering; nonempty catalogue `artwork` and its domain must also be present. No matching pixel store exists. Envelope6 may include canvas/scatter/Palette under their unchanged grammars. Version6 without nonempty matching, mismatched domains, rules without catalogue, or empty accepted sections refuse. Supported envelopes1–5 retain their exact behavior. Clearing matching recomputes envelope5 while artwork remains, or the otherwise necessary old version after subsequent reviewed removals. Frozen08C refuses6 atomically. No Schema11 migration.

Canonical matching root order: format,formatVersion,requiredDomains,rules,objects. Root fields and every nested record are closed. Key/name/target grammar, plain Unicode, unsafe JSON/accessor/prototype/sparse-array, duplicate key, nonfinite and negative-zero defenses reuse existing validators. Authoring schema: docs/reference/matching/1/schema.json. Detached examples are not city saves.

Rule canonical fields in order:

| Field | Exact meaning and bounds |
|---|---|
|key|Unique1..128 ASCII `[A-Za-z0-9:._-]+`|
|name|Nonblank1..256 well-formed Unicode characters|
|enabled|Boolean; disabled rules retain validated references|
|priority|Safe integer0..1000; greater value has priority|
|seed|Safe integer0..4294967295|
|criteria|Closed record: shape exactly `rectangle`; minWidthMetres,maxWidthMetres,minDepthMetres,maxDepthMetres all finite>0..100000 with min<=max; functionalClass exactly `any`, `decorative` or `access-required`|
|sizeTolerance|Finite fraction0..0.25, applied independently to both native image dimensions versus target local width/depth;0 requires exact dimensions|
|variants|1..16 unique entryKey rows; each closed `{entryKey,weight}` with existing catalogue entry key and safe integer weight1..1000|

Rules:0..64, canonical ASCII key order; variant rows canonical entryKey order, independently of UI ordering. Objects:0..9216 unique real building targets, full-ID ascending; each closed `{targetId,mode}` with mode `auto` or `procedural`. Absent object row inherits Auto; explicit Auto is retained as deliberate authorship. Empty detached matching is Clear and is omitted when accepted. These counts share the existing combined9216 allowance: nonempty matching contributes1 root +1 per rule +1 per variant +1 per object override. All other domains retain their existing accounting. Disabled rules count and must have valid references. No derived match/buffer/cache/source-receipt fields are saved.

## Deterministic resolution and geometry

Attached inline/shared artwork wins, then an explicit catalogue binding, then a matching object Procedural override, then the first eligible enabled rule, then the08B procedural roof. An Auto override inherits rules; neither Auto nor Procedural removes attached/manual work. Physical view hides all artwork; Hybrid outlines and Roof detail-off explicit-art behavior follow08C.

Only a localArea building with exactly one four-corner exterior and no holes qualifies initially. Convert local coordinates to the engine's existing millimetre grid; the four distinct points must equal the four corners of a positive axis-aligned local bounding rectangle. Do not snap or modify the accepted polygon. A rotated entity transform is supported; a nonrectangular, holed, multipart or internally rotated/non-axis-aligned polygon falls back explicitly. Dimension criteria use that rectangle's local width/depth; world camera and entity rotation do not alter eligibility. Functional filtering uses existing payload.functionalClass only.

For each rule in priority-descending/key-ascending order, consider only its declared variants and each entry's permitted quarter turns. Even turns use native width/depth; odd turns exchange them. Require abs(nativeDimension-targetDimension)/targetDimension<=sizeTolerance on both axes. No inferred scale or other fitting action. A shifted anchor may intentionally clip/leave uncovered areas; the dimensions test is not a coverage guarantee. Entry placement and world bounds still use08C's exact approved formula and independent validation.

For each variant retain the eligible turn minimizing the sum of the two dimension-relative errors; lowest quarter turn breaks equal errors. Drop variants with no eligible valid pose. If none remain, try the next rule. Sort eligible variants by entryKey and choose by cumulative integer weight using uint32 FNV-1a over UTF8 JSON.stringify([worldId,targetId,rule.key,rule.seed,"variant"]), starting2166136261, xor each byte then Math.imul(hash,16777619)>>>0. Ticket is hash modulo total eligible weight. This exact algorithm is versioned by matching1; map iteration or browser randomness is never a tie-break. Adding/removing eligible variants is an intentional definition change, not a stability promise.

## Lifecycle, references and bounded work

Rules are live presentation policies: physical resize/class changes can change eligibility; movement across the coordinate envelope can invalidate an artwork pose. The preview explains the new effective result; fallback never blocks an otherwise valid physical edit solely because an auto picture cannot fit. Physical authority and effects remain Engine F's. Identity-preserving edits retain matching overrides; copy remaps explicit Auto/Procedural rows to new building IDs and uses new IDs for deterministic variants. Retirement removes exact override rows in the same physical history step. Equal compatible merge overrides may coalesce; unequal explicit choices refuse until separately resolved. Whole-city Save/Open and Undo/Redo restore exact authored matching state.

Catalogue deletion/replacement must validate matching references in both Review and independent Apply. Even disabled rules keep their entries alive. Entry deletion with rule users refuses and names them; remove/repoint those rules in a prior reviewed matching edit. Replacing a shared image or editing native size/turns explains affected automatic users as well as manual bindings. No implicit deletion/cross-domain cleanup, stale match cache, hidden rule pruning or silent attachment. Clearing the catalogue while rules reference it refuses; clear matching first. Resource-only catalogue remains valid, with only procedural overrides if explicitly saved.

Old-format stamp capture discloses that automatic rule results and matching object choices are not exported, and requires existing explicit acknowledgement when applicable. Do not bake a resolved auto image, serialize source city rules into a stamp or falsely promise preservation. Source rules/choices stay intact. Existing attached portable artwork and stamp pack behavior remain unchanged; instantiated old stamps inherit destination matching.

Cache derived eligibility/plans by immutable project/catalogue/matching identities and visual mode. Reuse accepted plans during pointer events; do not run a whole-city x catalogue search on every pointer move. Pure resolver runs use bounded native meters, sorting and image-independent geometry. Max64 rules x16 variants x4 turns is a subordinate search shape, not free work or a promise to edit every maximum-density combination. Charge all searches, sorting, hash text and named-change scans. Unused/invalid poses become explained fallbacks; actual meter exhaustion refuses the edit atomically rather than publishing a partially matched scene.

API0.66.0 proposes world.getArtworkMatchingContract(), world.inspectArtworkMatching({text}), world.explainArtworkMatch({targetId}), edit.previewArtworkMatching({text,expectedRevision}), and generic edit.preview({operation:"artwork-matching-edit",text,expectedRevision}). Inspection/explanation are fresh readonly6M and preserve pending reviews; Review2M, independent existing Apply4M and exact[] consent. Existing cancel/history/events stay authoritative. Snapshot adds optional matching; Review adds matchingImpact with named effective changes/counts/costs. No new diagnostic family.

Every existing image/input/archive/history/geometry/work allowance stays: combined9216 records,4194304 world decoded pixels,1048576 pixels/image,2048 dimension,2MiB compressed image input,20MiB archive,32 entries/16MiB history,6M preparation/inspection,2M Review,4M Apply. No new images in08D. Below/at/above rule/variant and joint boundaries require independent admission and safe refusal evidence; no higher capacity, timing tolerance or performance target is inferred.

## Scene/action matrix

D01–D12 means the twelve required08D checks. Each runs in Chromium and Firefox, using exact frozen H13/T100/C1000/M2048 fixtures where applicable. Pixel comparisons are within each browser, not cross-browser tolerances.

|ID|Scene and actions|Required evidence|Existing lane|
|---|---|---|---|
|D01|H13 rectangles; add rule and dimension/class filters; enable/disable|Draft/Cancel exact, opt-in only, rule eligibility explained, complete physical data unchanged|API|
|D02|Nonsquare rectangles and declared native sizes/anchors/turns|Independent eligibility and native-pose oracle; tolerance boundary below/at/above,0/90/180/270 permitted turns, no stretch or physical change|API|
|D03|Weighted variants, priority ties and fixed seeds; reorder registry, pan/zoom, unrelated edits, Save/Open|Independent stable hash/weight/tie oracle; no camera/randomness/order reseeding; seed edit deliberate|API|
|D04|Attached/shared images, manual catalogue, object Auto/Procedural, overlapping rules|Exact precedence/masking/source labels, explicit reset and fallback; no hidden removal|API|
|D05|Concave/holed/multipart/internally rotated and world-rotated rectangles; Artistic/Hybrid/Physical/detail-off at DPR1/2|Unsupported shapes explained; clipped native-size pixels and physical picking unchanged; old art, Palette, roofs and pines retained|API|
|D06|Dirty editor, repeated preview/cancel/clear/reopen and city replacement|Pinned scope, stale work refusal, bounded cache/buffer lifecycle, no network, no pointer-driven full search|API|
|D07|Rule/entry/resource users; delete/repoint/replace shared resource or native dimensions|Closed references even when disabled; named auto/manual users; no hidden cleanup, exact history and fallback|Law|
|D08|Matched/overridden buildings; move/rotate/resize/class change, copy, retire and compatible/conflicting merge|Engine F effects/IDs retained, live eligibility recomputed, rows remapped/cleaned exactly, Undo/Redo/Save/Open|Law|
|D09|Auto/manual/procedural source buildings; stamp capture decline/acknowledge/export/instantiate|No silent baking/preservation claim; source retained, old portable imagery unchanged, destination inherits own rules|Law|
|D10|Both preview entrypoints, readonly explain/inspect with pending review, hostile/stale/repeated Apply|Closed grammar, duplicate/unsafe JSON/accessor/nonfinite/-0/ref/consent refusals, independent recomputation, one revision/event/history step|Law|
|D11|Supported1–5 and new6 with catalogue/canvas/scatter/Palette combinations; clear and frozen08C reader|Exact domain/section/version admission, canonical bytes, downgrade, old-reader atomic refusal, no Schema11 migration|Supplement|
|D12|Actual100/1000/2048 buildings and near/below/at/above64 rules/16 variants/joint record/archive/history/work ceilings|Measured cold/warm resolver/render costs and actual counts; ordinary success vs safe high-load refusal, exact recovery, unchanged limits|Supplement|

Retain105 existing Node files, every current witness and immutable seal. Append mandatory08D receipts to the existing two API, two Law and two RP10 Supplement workers, with strict actual source/build/run/attempt/browser/producer/fixture identity and false-green negative verification. No worker is added:16 Node+23 browser=39. Preserve30-minute worker walls,5-minute planners/aggregate,900-second group/RP10 guards and15-second action timeouts. Measure only the new affected groups locally; if combined observed costs threaten the approved schedule, return with a concrete rebalance for review. Do not pre-authorize a deadline/schedule change.

## Approval boundary and next steps

The owner has approved08D as a feature batch. The remaining decision is the exact matching1/root-matching/envelope6/API0.66.0 saved-data contract and D01–D12 above. This review is required by the ratified contract: “Settle exact grammar, capability domains, units, anchor conventions, defaults, bounds, migration/support policy for supported current-schema content and fallback behavior in a separately approved format proposal before accepting new saved data.” The current closed catalogue1 intentionally contains no rules. A general08D go-ahead does not define these unwritten bytes or justify silently reopening catalogue1.

After format ratification, record its exact bounded authority, verify baseline CI, implement with focused checks, independently review consumers/history/archives/physical edits, run both browsers' new groups, preflight actual ordinary/completed change routing, push the authorized feature branch and launch the required full qualification without waiting for hosted completion. All existing tests and limits remain. No bulk/folder import08E, region rules/tag editing, pack exchange09+, GPU/optimization, scatter movement, merge, release or deployment is included.


Owner ratified the exact matching1/envelope6/API0.66.0 and D01–D12 proposal on December10,2026 Pacific. Implementation authorized; later batches remain deferred.08C subsequently independently verified41/41 successful jobs in48708704618.
