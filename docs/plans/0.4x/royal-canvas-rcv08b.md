# RCV-08B — Saved Customization

Review draft1 • December10,2026 Pacific • implementation not started

## Status and requested decision

The owner approved the RCV08A Saved Appearance Contract and requested this focused08B scope/matrix. That approved contract, its closed authoring schema and examples are the format authority. This proposal requests bounded implementation approval; it does not start implementation, change accepted formats/API, publish a commit or launch CI.

Entry source:43b00ff4cbfeb17abe0eb19dc24e3a0d25e580a2 on feature/new-world-native-foundation, draft PR165. Independently rechecked branch head and run48687301409:41/41 jobs succeeded, including combined completeness. Owner artistic review remains distinct from automated qualification. Reverify the exact entry head before implementation.

## Outcome and focus

The user can change the built-in city appearance in Palette, preview it, Apply it deliberately, save the normal city file, and reopen with the same accepted choices. Scope is customization, persistence and necessary compatibility integration only. No artwork catalogue, automatic matching, bulk importing or new pixel-resource management.

Before: procedural defaults exist, while roof/light/display settings are session controls and built-in road/path materials are fixed. After: approved surface/roof/light settings become accepted visual authorship with explicit City/Region/Object inheritance and Undo/Redo. Workspace remains the temporary viewing surface. A visual edit still cannot modify Engine F geometry, IDs, physical heights/widths, access, connectivity, wetness or edit authority.

Relative complexity: medium-high. Numeric/color controls are modest; the significant work is preserving accepted metadata through archive/history and existing copy/split/retire/Palette operations. Those integrations cannot be omitted merely because the new UI is small. If measurements show an unmanageable08B slice, return with a narrower proposal before substantial workaround work, rather than silently weakening08A.

## Included controls

Use Palette → Appearance, with City / Selected region / Selected object scopes and compatible sections Ground, Water, Roads and paths, Bridges, Buildings, Lighting. Reuse one form/editor; an Inspector shortcut opens it. There is no multi-selection authoring tool or batch artwork operation in08B.

| Family | Exact controls | Scope / initial behavior |
|---|---|---|
| Ground | Color and variation for background, settlement, region and parcel | City/region; compatible individual area object. Original tones/noise when unset. |
| Roads / paths | Worn stone or packed earth; base color; variation; rim color/inset | City/region/matching object. Worn-stone roads and packed-earth paths initially. |
| River / lake / ocean | Base color, static variation, land-bank tint, bank strength | City/region/matching water body. Original water/banks when unset. |
| Bridges | Deck color, variation, rim color/inset | City/region/matching bridge; keep actual wood/stone/iron family. |
| Roofs | Auto/Flat/Gabled/Hipped; Auto/Tile/Slate/Thatch/Stone; color; visual height | City/region/building. Original seeded Auto/fallback and3m when unset. |
| Lighting | Direction, intensity, color, roof shadows | City only. Original135°,0.6,#fff1d0ff, enabled shadows when unset. |

Use precisely08A keys, ranges, canonical colors, per-field inheritance, target applicability, default generators and inward-rim clamp. No extra opacity, material, bank-width, roof-shape, physical-height, artwork or pack fields.

Each control shows effective value/source and whether a local override exists. Use inherited removes a field, not copies its parent. Explicit Auto/equal-to-parent values remain deliberate values. Distinguish Reset city defaults from Reset all saved appearance. A Palette material or attached image masking the setting is explained; the editor never clears imported work automatically. Junctions inherit actual incident road appearance as08A specifies, without a new junction-object settings panel.

## Authoring and viewing flow

1. Select scope and compatible appearance section. If an active physical tool/review blocks authoring, use the existing one-active-edit/review behavior; do not silently cancel it.
2. Adjust controls. A live draft preview appears without changing accepted state, save output, allocation or history. Dirty scope changes require an explicit discard/cancel choice; they cannot silently target another object.
3. Review presents changed scopes, inherited/local values and actual work/storage consequences. Apply is deliberate; Cancel restores the exact accepted appearance. Numeric inputs and keyboard navigation remain available.
4. Apply once, then Undo/Redo and ordinary Save/Open retain the choices. A failed/stale Apply leaves all accepted sections/history unchanged.

Existing Workspace/Visual detail retains Artistic/Hybrid/Physical and detail toggles as session-only. Existing roof/light controls become clearly labeled temporary Preview overrides, off initially, cleared on open/replacement, with Reset preview override. No silent promotion of temporary values into saved authorship. Existing camera/preferences persistence is unchanged. E must still finish active polygons or commit the relevant existing edit as before; no competing global shortcut.

## Storage, API and architecture

Adopt the approved canvas1 state, envelope4 presence/domain rules and API0.64.0 additions exactly. Preserve Schema12, Palette1, scatter1, supported envelopes1/2/3 and existing illustrated packs. One portable city file. Frozen older builds must refuse4 safely. Clear of the final canvas section recomputes the existing otherwise-required envelope; do not opportunistically upgrade unstyled saves.

Engine F remains physical authority. Add a small closed appearance validator/canonical encoder/resolver and reusable host transaction support; presentation modules consume immutable resolved settings. Do not create a parallel accepted document or physical editing engine. Reuse existing native strict scanner, authority/admission, history, API manifest, contextual geometry helpers and renderer passes. New module/test metadata must be registered; no generated HTML hand edits.

The authoring schema is a precheck only. Runtime must reject unsafe/duplicate keys, invalid UTF-8, negative zero/nonfinite/range errors, incompatible/dangling IDs, unknown capabilities/fields and inconsistent shared region order, under the existing meters. Inspection stays read-only and cannot displace a pending review. Both preview API entry points reach the same host. Existing Apply/cancel/events remain authoritative; no new setters or fictional physical effects.

Keep existing explicit Palette and attached-art precedence, alpha, anchors, masks and conservative whole-carrier regional fallback. Do not tint imported art. Preserve current rendering when canvas is absent/cleared, same-world physical picking and editor overlays, and north-up pines. Roof regional choice uses the approved world bounding-box-center anchor; surface regional choices use physical region masks, including holes.

Use bounded disposable resolution/cache data keyed by relevant immutable settings, geometry and scope order. Recompute affected memberships when physical edits change them; no per-pointer whole-city validation, world-sized raster or camera-based reseeding. Do not broaden08B into a renderer optimization campaign.

## Necessary integration work — not extra feature campaigns

| Existing operation | Required08B behavior |
|---|---|
| Palette regional-priority edit | Synchronize shared appearance-region order exactly as08A specifies; name that consequence in Review and Undo/Redo both arrays atomically. |
| Move / rotate / resize | Preserve explicit object overrides and re-evaluate applicable region membership. |
| Copy / replication | Remap compatible explicit overrides onto new IDs within the same transaction; region copies preserve the approved priority relationship. |
| Split | Compatible descendants inherit source settings without changing physical split behavior. |
| Retire / delete | Name and remove exact now-invalid scoped rows in the same physical review/history step; Undo restores everything. |
| Merge / bridge-family change | Refuse conflicting/incompatible explicit overrides until resolved in a prior reviewed appearance edit; no hidden winning style. |
| Old stamp capture/export | Disclose that existing packs cannot carry canvas overrides and obtain the08A-required acknowledgement before omission. Keep source-city settings and existing portable imagery. |
| Old stamp placement | Use destination city/region appearance; do not invent a procedural-style pack format. |

The stamp acknowledgement is a concrete UX/consent integration obligation, not permission to add unapproved request/save fields. Reuse existing reviewed consent where it represents the omission explicitly; if transport needs a contract change, present that exact change for approval before implementation. Existing supported no-override stamp operations remain unchanged. No silent loss on copy, export or cleanup.

## Scene/action matrix

Each row is mandatory in Firefox and Chromium. Use frozen inputs with exact IDs/counts and source/resource hashes. H13 is an actual13-building close scene with all built-in families; T100 is a100-building mixed town; C1000 and M2048 retain actual1000/2048 counts, with dense/sparse/irregular variants where existing scale witnesses require them. Include overlapping/holed regions, custom/transparent Palette, attached imagery, stamps and existing scatter in representative scenes.

P means compare the entire accepted physical project before/after a visual-only edit. For physical operations compare complete canonical records/effects against the existing authoritative operation and assert the approved metadata consequence. Screenshots alone are not proof of editing or portability. Pixel checks compare a browser to its own reference; do not require cross-browser pixel identity.

| ID | Scene | Actions | Required pass evidence | Proposed lanes |
|---|---|---|---|---|
|B01|H13 ground, road/path widths, bends, T/X and dead-end gap|Change every supported ground/road/path field; compare variation0/1 and rim clamp; Review/Cancel/Apply|P; all controls reach saved state/rendering; correct material defaults and inward rims; gap/topology unchanged; no-op refuses|API|
|B02|River/lake/ocean, islands/overlap, wood/stone/iron decks and path bridge|Change water/bank/deck settings; bank strength0/1; pan/zoom and physical deck inspection|P; correct land/water banks and draw order; family cannot be reclassified; stable anchors and effective rim bounds|API|
|B03|Rotated rectangular, concave, holed/multipart and manually illustrated buildings|Change/reset roof profile/material/color/visual height; explicit Auto versus inheritance; inspect fallback|P; fields persist; visual height never changes physical height; unsupported roofs clip/fall back; attached imagery wins|API|
|B04|H13 under authored city light and temporary preview|Review/Cancel/Apply light/shadows; temporary override on/reset; reopen; all display modes/detail-off|P; saved lighting survives; preview values clear; Physical/technical fallback unchanged; no session data serialized|API|
|B05|T100 overlapping/holed regions, object overrides and roof anchors|Set city/region/object fields independently; reset field/scope/city/all; move/rotate building across boundary|Per-field sources correct; equal-to-parent stays explicit; holes/boundaries/bounding-box anchor correct; physical operation retains original law|API|
|B06|Explicit solid/transparent/image Palette styles and attached artwork|Change masked built-ins; clear a binding only through existing reviewed action; zoom round-trip and repeated redraw|P; exact original compositor/alpha/anchors/art ownership; truthful masked controls and conservative carrier fallback; no frame-state drift|API|
|B07|Dirty form with selection changes, active polygon/physical tool and existing review|Attempt scope/tool changes; cancel draft; keyboard input; E in existing contexts; restart/open|P; no hidden retarget, lost draft or second editor; correct focus/contextual keys; temporary overrides reset, preferences preserved|API|
|B08|Accepted edits with scatter/Palette and pending review|Inspect via API; preview through both entry points; stale/replacement/refusal; Apply exact[] consent; Undo/Redo; Save/Open|Exact manifest/request shapes and read-only inspection; one revision/history step; original event behavior; full accepted-state atomicity|Law|
|B09|Regions with shared and canvas-only priority rows|Raise/lower existing Palette region; test inconsistent direct state; Cancel/Apply; Undo/Redo/reopen|Approved shared-order algorithm exactly; other rows retain indices; coupled review visible; no silent import repair or partial history|Law|
|B10|Objects with saved overrides; copied region; road/area split and merged candidates|Move/rotate/resize; copy/replicate; split; retire/delete; equal/conflicting merge; bridge-family change|Existing physical effects/IDs/authority preserved; metadata remap/cleanup exact; conflicts safely refuse; complete Undo/Redo and Save/Open|Law|
|B11|Existing illustrated/unillustrated stamps with and without canvas overrides|Capture/export with omission disclosure; decline/acknowledge; instantiate; copy attached artwork|No silent procedural-style loss claim; acknowledgement honored; source unchanged; supported pack grammar/imagery and destination inheritance preserved|Law|
|B12|Frozen current-schema envelopes1/2/3 and new4, with/without scatter|Open/save each valid combination; clear final canvas; missing/excess domain/section; frozen old build opens4|Existing supported cases retained; canonical no-op behavior; exact upgrade/downgrade rules; old-build atomic refusal; no Schema11 migration|Supplement|
|B13|Hostile settings and combined budget boundaries|Unsafe/duplicate fields, negative zero/nonfinite, incompatible targets; below/at/above combined records/archive/history/work|Closed runtime validation beyond authoring schema; all three appearance sections counted together; original limits; independent Apply refusal atomicity; success distinguished from safe refusal|Supplement|
|B14|T100/C1000/M2048 mixed styled cities and repeated lifecycle|Cold/warm paint, pan/zoom/drag, saved edit, Undo/Redo, Save/Open; repeated draft/cancel/clear; offline single HTML at DPR1/2|Record actual counts/timing/resource deltas; bounded cache lifecycle; deterministic reopens; no new frame-rate claim; all retained gestures/scatter/pine behavior|Supplement|

B01–B07 include real mounted controls and semantic state assertions, not direct host calls alone. B08–B13 include module/compiled parity, API witnesses, independent admission and negative tests. B10 includes actual mounted representative operations as well as engine fixtures, not screenshots of unrelated gestures. B12 must use an immutable older build for refusal evidence. B14 uses matched baselines and distinguishes headless CI from owner-hardware observations.

## Qualification placement and compute limits

Propose additive receipts in six existing workers; every retained witness stays in its current lane and remains required:

- API: current-api-chromium / current-api-firefox carry B01–B07.
- Law: current-law-chromium / current-law-firefox carry B08–B11.
- Supplement: palette-rp10-chromium-supplement / palette-rp10-firefox-supplement carry B12–B14 after their complete existing RP10 supplement; do not count old receipts as new08B evidence.

Measured RCV05 job durations from48687301409: API481s Chromium/596s Firefox; Law473s/513s; Supplement266s/203s. These include job overhead and different workloads, and are planning evidence only—not a guarantee that08B will fit. Time every additive group locally on isolated, immutable artifact directories before publication. Do not overload one lane or run concurrent harnesses against a directory that another harness can rewrite.

Retain16 Node shards +23 browser workers =39 workers within the owner’s40-worker allowance, unchanged job names/count,30-minute job walls,5-minute planner/aggregate and original900-second RP10 guards/action timeouts. Each new08B evidence group also has a900-second elapsed receipt bound and measures actual work. Approval of this proposal would authorize this specific additive placement, not arbitrary rescheduling, removals, new workers or deadline increases. If the measured combined lane is likely to exceed its existing wall time, stop for a concrete rebalance proposal before pushing; do not drop cases.

Every receipt binds actual source/build/run/attempt/browser, producer/fixture hashes, row IDs, meaningful actions, physical/state comparisons and limits. Aggregate must reject missing, duplicate, stale, foreign, reordered or falsely successful evidence. Required groups/rows must be executed; safe application refusals are not failed harnesses and cannot masquerade as successful edits.

Preserve combined9216 record allowance,10240 relationships,20MiB archive,32 history entries/16MiB history bytes, existing per-image/shared-pixel limits,6M inspection/preparation and2M Review/4M Apply, plus every other existing safeguard. Canvas1 adds no images or separate allowance. Rendering measurements inform later optimization; no new timing threshold, capacity raise or guarantee of high-load editing is inferred.

## Implementation order and publication cadence

1. Record08A ratification and bounded08B approval in repo instructions/checkpoint once implementation is authorized; adopt exact schema/API and capture qualified old references.
2. Implement metered state validation/canonical accounting, envelope/API/host/history integration and required physical/Palette lifecycle adapters with positive and refusal tests.
3. Connect saved immutable settings to existing renderers and the single Palette editor; preserve old default/artwork paths and session separation.
4. Execute the focused matrix, review the diff from producer/consumer perspectives, verify deterministic standalone bytes and affected old regressions, measure lane placement, register module/test inventory and preflight checked-in ordinary/completed exact-range planners.
5. Use ordinary change-relevant routing during non-sensitive incremental work; saved-data/history/physical-boundary changes keep their existing full-qualification escalation. A completed batch receives its mandatory same-source full gate. No promise of a single CI run if sensitive intermediate changes require more. Do not stamp qualification markers on documentation-only pushes.
6. Push the approved development branch, launch required qualification without waiting for completion, deliver the exact standalone/checkpoint, and report implemented versus qualified accurately. Owner visual acceptance and release/merge gates remain separate.

These are dependent implementation steps inside one bounded feature, not authorization to absorb08C/D/E. Do not duplicate the full hosted CI suite locally; use focused producer/consumer tests and the required affected mounted witnesses. Preserve all existing tests and historical seals; new cases receive explicit metadata and aggregate coverage.

## Exclusions and approval wording

No catalogue, new artwork pixels, automatic matching/variants, bulk import, expanded pack exchange, new material families beyond08A, saved quality presets, animation/GPU/backend work, individual scatter movement, physical-rule change, new global allowances, merge, release, deployment, main/archive changes or Schema11 migration.

Recommended approval: “Approve RCV08B Saved Customization against the ratified08A contract and B01–B14 matrix, including the named additive six-worker placement within the existing39-worker schedule. Preserve every test, application/work/storage limit, deadline and historical seal. Implement only this scope, push the authorized development branch, and launch required qualification without waiting for hosted completion. No08C/D/E or later campaign, merge or release authority.”

Until that approval arrives, this remains a review document. No runtime/API/format changes, branch writes or new CI were performed while preparing it.
