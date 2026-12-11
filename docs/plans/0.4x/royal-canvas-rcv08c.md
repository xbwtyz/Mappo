# RCV-08C — Artwork Catalogue

Review draft · December 10, 2026 Pacific

## Status and decisions

The owner requested starting08C. This document makes its saved-data decision concrete before runtime adoption, as required by the ratified08A contract. The current split is08A Appearance contract,08B Saved customization,08C Artwork catalogue,08D Automatic matching,08E Bulk import. The earlier oversized08 proposal's internal slice letters are superseded by that split.

Verified starting checkout: xbwtyz/Mappo, feature/new-world-native-foundation, draft PR165, head25397b81d42310c09e6b621323075fbf2376fb69.08B's exact-source qualification48699593051 is still running at preparation time; Fast Change Checks and Security Sentinel passed. No08B full acceptance claim is made. Read current results before implementation; a failed required08B check is a fire to resolve before dependent catalogue code.

The concrete review package is this scope/matrix, the companion Catalogue Contract, authoring schema and examples. These are proposals, not new supported runtime formats. No runtime/API changes, branch push or CI run are needed for this review package.

## Outcome and bounded scope

The user opens Palette → Artwork catalogue, adds one local picture or deliberately reuses a catalogue resource, gives the artwork a name/native size/anchor, previews it, and saves a reusable entry. Selecting an existing building allows a deliberate catalogue assignment with a preview and ordinary Review → Apply. A catalogue entry does not create a building, change a footprint or supply road access.

Included: a city-local catalogue; one-file-at-a-time PNG/JPEG/static WebP normalization through existing image safety code; reusable named definitions; one-building assignment; quarter-turn choice; clipped native-size previews; rename/definition edits; accepted/draft usage counts; explicit unassignment and reference-safe deletion; exact Undo/Redo and one-file Save/Open. Existing Inspector alignment remains the existing manual-image workflow, not a second transform editor for catalogue bindings.

Excluded: automatic matching, seeded/weighted rules, city/region artwork defaults, multi-selection assignment, folder/multi-file import, bulk operations, new theme/asset-pack exchange, SVG/remote/executable assets, arbitrary stretching/warping/mirroring, individual scatter selection, GPU/animation, general optimization or capacity changes.08D/08E/RCV09+ remain deferred. No merge/release/deployment/main/archive change.

## User flow

1. Palette → Artwork catalogue opens one editor. An active physical tool/review must be finished or cancelled through the existing controls; opening the catalogue cannot silently discard it.
2. Add one local image, or choose an existing catalogue resource explicitly. A detached draft shows thumbnail, decoded dimensions/pixels, entry name, native width/depth in metres, normalized anchor, allowed quarter turns and optional plain-text attribution. File names are labels; keys are independent identities.
3. Preview on a neutral scale swatch and, for assignment, the selected building's actual footprint. Show clipping, actual target ID, the native size and any masking by existing attached artwork. No physical change occurs. Changing selection/scope with a dirty form requires Apply or explicit Cancel.
4. Review names all changed entries/resources/bindings, affected buildings, resource/pixel totals and actual estimated archive/history costs. Apply independently validates once under the existing meter. Cancel, stale reads, city replacement and refusal preserve accepted state/history exactly.
5. Save the normal city file. Rename or edit an entry explicitly shows every catalogue-bound building affected. Existing attached images stay authoritative until removed through their existing reviewed action.

Native-size assignment deliberately does not include automatic fitting: the entry's width/depth and selected quarter turn determine the image pose; its anchor maps to the target's local bounding-box center. It clips to the complete physical footprint, including holes. The user can adjust the definition's dimensions after reviewing its named shared consequences. Later matching/fitting is a separate design decision.

## Ownership, precedence and editing

Attached inline/shared building artwork wins, then an explicit catalogue binding, then the08B procedural roof resolution. A masked binding remains explicit and is explained; the catalogue never removes attached work automatically. Physical mode hides artwork; Hybrid retains the established physical outlines. Roof-detail-off retains explicit artwork, consistently with existing manual artwork, while suppressing procedural roofs.

Each binding snapshots entry/resource references, not decoded browser objects. Definition changes are deliberately live for its named bindings after Apply; unrelated entries keep their keys and bytes. Move/rotate/resize preserve bindings and rederive placement from the accepted footprint. Copy/replication remaps explicit bindings to created building IDs. Retiring a building removes its now-invalid binding in the same reviewed transaction/history step. Conflicting merges refuse until a prior reviewed unassignment resolves them. IDs, geometry, policies, relationships, access, height and existing art remain governed by Engine F.

Deleting an entry with bindings refuses. An explicit combined unassign-and-delete review may name every affected building and show its restored procedural/attached fallback. Deleting a referenced resource refuses; no implicit cross-domain cleanup or cascade. Unused resources are visible and removable through Review. Undo retains required bytes within the existing history budget. Existing stamp/Palette resources are never garbage-collected by this catalogue.

Existing stamp packs cannot carry a catalogue binding. Capture must disclose omission and require the established explicit acknowledgement; source catalogue/binding remains. Already attached portable artwork keeps its current supported export behavior. No silent baking, catalogue-pack promise or export-format change.

## Saved-format decision proposed

Adopt a separate optional root `artwork`, catalogue format1/domain `mappo.canvas-artwork/1`, with envelope5 required only while that section is nonempty. Keep08B canvas1/domain unchanged. This avoids reopening the ratified closed canvas1 grammar or reserving matching fields prematurely. API0.65.0 adds contract/inspection/preview through the existing Apply/cancel/history machinery.

One city file; Schema12, Palette1, scatter1, existing asset/image-placement formats stay unchanged. Supported envelopes1/2/3/4 remain supported without upgrades when no catalogue exists. Clearing the last catalogue state recomputes the otherwise required envelope, including4 when08B settings remain. Older builds safely refuse5. No Schema11 migration. The companion contract/schema defines exact fields and canonical ordering; approval must cover this new format before runtime changes.

The earlier256-definition/256-resource bounds are proposed subordinate ceilings, not previously qualified allowances. Every catalogue record joins the existing9216 combined allowance. Per-image1,048,576 pixels, dimensions2048, shared4,194,304 pixels,20MiB archive,32 history entries/16MiB bytes,6M preparation/inspection,2M Review/4M Apply and all other existing limits remain. Sharing one resource inside this catalogue counts its pixels once; existing physical/Palette/canvas pixels remain counted, with no assumed cross-domain deduplication. Full ceilings are not a promise of editable high-load images; successful modest edits and safe refusals must be distinguished.

## Scene/action matrix

Each row is required in Chromium and Firefox. Use frozen H13 close, T100 town, C1000 and M2048 scenes as relevant, with exact IDs/counts and image hashes. Include opaque/transparent art, rotated/concave/holed/multipart footprints, existing manual/shared imagery, stamps,08B settings, Palette and scatter. Compare whole accepted physical projects for catalogue-only edits; screenshots are supplementary. Compare canonical authoritative records/effects for actual physical operations. DPR1/2 and offline standalone apply to image/mode evidence.

| ID | Scene and actions | Required evidence | Proposed existing lane |
|---|---|---|---|
|C01|H13; add PNG/JPEG/static WebP singly; include duplicate filenames and two entries explicitly sharing one resource|Header/decode safety reused; keys independent of names; exact pixels/alpha and joint counters; no physical mutation; no accidental deduplication|API|
|C02|Swatch and H13; change native dimensions/anchor/allowed turns; inspect quarter turns|Declared metre scale and formula; exact footprint/hole clipping; no stretching, fit inference or camera reseeding; bounds refuse safely|API|
|C03|H13/T100; assign/unassign one decorative and functional building; existing attached art;08B roof overrides|Truthful precedence and masking; visible selected target; physical project/access/height unchanged; fallback restores exact accepted roof/manual art|API|
|C04|T100; rename/edit shared definition and resource; dirty selection/tool changes; Cancel/Review/Apply|Named affected bindings, stable unrelated keys/bytes, one accepted revision/history step, no hidden retarget or second active editor|API|
|C05|Overhang/concave/holed/multipart/rotated buildings, DPR1/2, Artistic/Hybrid/Physical and roof detail-off|Native pose/clipping and alpha correct; exact picking and geometry; consistent explicit-art/detail-off semantics; custom Palette and north-up pines retained|API|
|C06|Repeated browse/add/cancel/clear and pan/zoom/reopen|Detached buffers released/invalidated, bounded caches, deterministic placement, no added records/history/network activity; stale reads cannot install|API|
|C07|Entries with multiple bindings and resources shared by several entries; delete/unassign/delete-resource; cancel/refuse/replay|Exact reference closure; in-use deletion refuses; explicit combined change names all fallbacks; no cross-domain deletion; full Undo/Redo and Save/Open|Law|
|C08|Bound buildings; move/rotate/resize, copy/replicate, retire, supported equal/conflicting merge|Authoritative physical effects/IDs retained; bindings remap/clean up exactly; conflicts refuse; complete Undo/Redo; no dependency on screenshots alone|Law|
|C09|Existing illustrated/unillustrated stamps; capture with catalogue binding, decline/acknowledge, export and instantiate|No silent style preservation claim/baking; source binding retained; existing portable art/pack grammar unchanged; destination uses existing supported behavior|Law|
|C10|Both API preview paths, pending review plus read-only inspection, stale/repeated Apply, substituted/hostile data|Closed request/schema/semantic gates; accessors/duplicate keys/nonfinite/-0/dangling IDs refuse; independent Apply and exact empty physical consent; event/history atomicity|Law|
|C11|Frozen valid envelopes1–4 and new5; combinations with08B/Palette/scatter; missing/excess domains and old build|Exact open/save/clear downgrade, canonical bytes and old-build atomic refusal; no silent grammar repair or Schema11 migration|Supplement|
|C12|Actual100/1000/2048 scenes; below/at/above catalogue/joint pixel/record/archive/history/work bounds; modest image edit and heavy refusal|Every existing allowance retained; both success and refusal proved independently; physical edit/recovery after styling; actual counts, work, bytes and cold/warm timings; no frame-rate claim|Supplement|

Retain16 Node shards +23 browser workers =39. Proposed additive placement uses only the existing two current-api, two current-law and two RP10-supplement workers. Current08B added group times were23.9/11.7/62.4s Chromium and27.7/14.2/242.5s Firefox; these are planning inputs, not08C cost estimates. Measure only new affected groups during08C work before publication; if combined lane estimates threaten30-minute walls, bring a concrete rebalance for review. Preserve5-minute planners/aggregate,900-second group/RP10 guards and individual action timeouts. No new worker or deadline authority is inferred.

Receipts bind actual source/build/run/attempt/browser, producer/fixture/image hashes, exact ordered rows, meaningful actions, full-state comparisons and budgets. Aggregate rejects missing/stale/foreign/reordered/false-success evidence. Preserve every old case, historical byte seal, module/test registration and105-file Node inventory unless additive tests are explicitly registered.

## Implementation and verification cadence after approval

1. Record exact bounded08C/format approval; verify live08B head and qualification before dependent runtime changes.
2. Implement metered catalogue validation, canonical bytes, joint accounting, envelope/API and host/history/lifecycle boundaries with focused positive/refusal tests.
3. Add the single catalogue panel and immutable renderer bindings; qualify actual affected gestures and image ownership in both browsers.
4. Use targeted local checks for the changed path or reproduced failure. Do not rerun the full hosted suite locally. Preserve every existing hosted test; run exact-range planners before pushing.
5. Push the authorized feature branch with its completed-batch marker and launch one required same-source hosted qualification without waiting for completion. Corrective reruns require an actual change/failure. Provide the exact standalone and honest pending/qualified status.

Before runtime adoption, review the new catalogue1/envelope5/API0.65.0 proposal together with C01–C12 and lane placement. This separate saved-format review comes from ratified08A's explicit exclusion of catalogue/resource fields and requirement for later proposals. Once approved, routine in-scope implementation/fixes need no repeated permission. No08D/08E or later batch, merge or release authority is requested.
