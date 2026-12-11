# RCV-08A — Saved Appearance Contract

Review draft1 • December10,2026 Pacific • preparation approved; format adoption and08B implementation pending approval

## Decision and boundary

This is the exact saved-customization proposal needed for RCV08B. It supersedes the oversized RCV08 proposal only for the persistence contract described here. No application code, API version, accepted format, repository ref or workflow has changed during08A.

Keep one portable city file, physical Schema12, Palette1, current illustrated stamp packs, and scatter1. Propose envelope4, a new closed canvas1 state and API0.64.0 when08B is separately authorized. Catalogue definitions, pixel resources, matching rules, bulk imports and their proposed subordinate ceilings are removed from this contract. They belong to08C/D/E and need later format proposals; they are not empty reserved arrays in canvas1.

Baseline verified from GitHub:43b00ff4cbfeb17abe0eb19dc24e3a0d25e580a2, branch feature/new-world-native-foundation, draft PR165. RCV05 qualification48687301409 succeeded41/41 jobs, including the aggregate, in879s wall time including queue/teardown. Hosted qualification does not substitute for the owner’s artistic verdict. No new CI run was launched for08A.

## 1. What is saved

| Saved appearance | Scope | Defaults when no override exists |
|---|---|---|
| Built-in ground colors and variation | City, regional masks, compatible area objects | Current RCV03 tones and deterministic noise |
| Built-in road/path material, color, variation and inward rim | City, regional masks, matching road/path objects | Worn stone roads; packed-earth paths; current rims |
| Built-in river/lake/ocean color, variation and banks | City, regional masks, matching water bodies | Current RCV04 colors and static banks |
| Bridge deck color/variation/rim within existing wood/stone/iron family | City, regional masks, matching bridges | Current RCV05 family appearance |
| Roof profile/material/color and visual height | City, regional building choice, building object | Existing seeded Auto roofs/materials and3m visual height |
| Light direction/intensity/color and roof shadows | City only |135°,0.6,#fff1d0ff,shadows enabled |

Not saved here: Artistic/Hybrid/Physical mode, any detail visibility toggle, temporary roof/light preview override, selection, draft/review, caches, generated geometry, resolved pixels, camera, snap/hotkeys or edit authority. Camera/workspace preferences retain their existing separate mechanisms. Scatter remains in its own existing section; built-in pines remain north-up. Changing a saved appearance setting cannot alter physical geometry, height, width, IDs, permissions, relationships, access or wetness.

Palette is the authored editor. Workspace/Visual detail is the viewing editor. Current roof/light session controls become explicitly temporary Preview overrides; off initially, cleared on city replacement/open, and never silently copied into the city. A saved appearance edit still uses draft → Review → Apply. E retains existing contextual behavior, including polygon finish; no new global hotkey interception.

## 2. Exact canvas1 state grammar

The companion MappoStudio-RCV08A-Appearance.schema.json defines every structural field, enum and range. It is an offline authoring precheck, not contextual admission or an Apply certificate. No unknown fields, extension objects, resource arrays, artwork fields or rule fields are accepted.

Required root keys, in canonical writer order:

```json
{
  "format": "mappo-canvas-state",
  "formatVersion": 1,
  "requiredDomains": ["mappo.canvas-appearance/1"],
  "defaults": {},
  "regions": [],
  "objects": []
}
```

`defaults` is a closed object with optional `surfaces`, `roof`, `lighting`. It may be empty. A region row has exactly `regionId` and `settings`. An object row has exactly `targetId` and `settings`. Both arrays have unique IDs within that array. The same physical region may also have an object override for its own ground surface; these are different scopes, not duplicate rows.

Row `settings` has optional `surfaces` and `roof`, at least one required. Each present surface map, surface entry and roof/light object is nonempty. Lighting is forbidden in scoped rows. IDs use the existing native address syntax and must reference actual compatible records in the supplied accepted project; syntax alone proves nothing. Array length9216 is a structural outer bound, never9216 extra free rows: combined accounting below usually admits fewer.

### Surface map keys and exact fields

These are appearance-family keys, not a reinterpretation of Palette1 slot names.

| Surface key | Optional fields; at least one present |
|---|---|
| ground.background, ground.settlement, ground.region, ground.parcel | color, variation |
| road, path | material, color, variation, rimColor, rimInsetMetres |
| water.river, water.lake, water.ocean | color, variation, bankColor, bankStrength |
| bridge.wood, bridge.stone, bridge.iron | color, variation, rimColor, rimInsetMetres |

Colors are lowercase opaque `#rrggbbff`; no CSS expressions, alpha/transparency, URLs or color-space objects. Existing imported Palette alpha remains fully supported and unchanged. Road/path `material` is exactly `worn-stone` or `packed-earth`; bridge family is not editable through this state. Variation and bankStrength are finite0..1. Rim inset is finite0..1 metres. Zero is valid; negative zero is invalid everywhere.

Variation1 reproduces current deterministic variation;0 removes stochastic variation while retaining the material’s structural joints/planks/marks. An explicit color replaces the corresponding built-in base tone before existing material shading/lighting; it does not tint imported art. Defaults must reproduce the qualified old appearance, not approximate it with a new swatch.

A requested rim stays inward: effective inset=min(requestedInset,0.2×physicalCarrierWidth). A missing inset uses the current default min(0.18m,0.2×width), or min(0.3m,0.2×width) for bridges. Display the effective value when clamped; the saved request is retained exactly. No physical width mutation. BankColor changes the land-side bank tint; the current water-side tone remains. BankStrength scales both existing static bank strengths;0 disables those optional halos. No new bank-width field or animation.

Missing road/path material inherits, ultimately worn stone/packed earth respectively. Missing other surface fields inherit, ultimately the current material/terrain/water generator defaults. These defaults remain implicit rather than expanding every object into a stored recipe.

### Roof and lighting fields

| Object | Optional fields; at least one present |
|---|---|
| roof | profile: auto/flat/gabled/hipped; material: auto/tile/slate/thatch/stone; color: opaque color; visualHeightMetres: finite0..30 |
| lighting | directionDegrees: finite0..360; intensity: finite0..1; color: opaque color; shadows: boolean |

`auto` is a real explicit value that selects the existing seeded per-building choice; it is different from an absent inherited field. Roof color changes the built-in base tone, still subject to lighting. Visual height is appearance only; it does not change the existing physical building-height field. Existing concave/holed/multipart/unsupported shapes retain the inspectable flat fallback. Existing manually attached imagery suppresses procedural roofs and their derived shadows as it does today.

No coercion, unit guessing, rounding, negative zero, NaN, Infinity, sparse/accessor arrays, inherited properties, symbols, duplicate/escaped duplicate keys or unsafe prototype keys. Existing strict scanner, UTF-8, string-token, nesting/value-count and canonical-number safeguards remain mandatory. A JSON Schema validator alone cannot prove these requirements.

### Contextual target applicability

City and regional settings may define all surface families and roofs, but only city settings may define lighting. An object row may define only:

| Actual kind | Allowed object settings |
|---|---|
| settlement / region / parcel | Corresponding ground.settlement / ground.region / ground.parcel surface only |
| road / accessPath | road / path surface respectively |
| waterBody | Only water.<actual waterKind> |
| bridgeSpan | Only bridge.<actual appearance>, treating omitted physical appearance as wood |
| building | roof only |
| junction | No canvas1 object setting; use inherited incident-road appearance or the existing explicit Palette junction style |
| imageResource / assetDefinition / other | None |

No phantom, retired, incompatible or duplicate target. A bridge iron row cannot address a wood bridge and cannot reclassify it. Settings masked by attached imagery or an explicit Palette binding are still valid saved intent; the editor labels them masked, rather than deleting them.

## 3. Resolution, region order and rendering boundary

For each individual built-in field: default generator → city field → matching regional fields, lowest-to-highest → object field. Absence inherits. Fields merge individually; entire parent recipes are not copied into children. An explicit value equal to today’s parent is retained because it may intentionally resist future parent changes. Null and saved “reset” sentinels are forbidden.

Surface regional settings use exact accepted region masks in world coordinates, including holes and boundary contact, and clip their visual application. Building roof settings choose one whole-roof configuration at the center of the building’s world-space physical bounding box. This is a documented style anchor, even when it lies outside a concave footprint. Boundary contact counts as membership; a point strictly in a region hole is outside. Rotating/moving the physical building may legitimately change its regional roof choice. No camera-dependent membership or physical deformation.

The regions array is semantic priority order; last matching defined field wins. To preserve existing Palette priority, the relative order of IDs shared by canvas.regions and palette.regions must match. A direct appearance request with conflicting shared order refuses INVALID_INPUT. Canvas-only region rows may be reordered freely while that condition holds.

An existing Palette regional-priority edit must synchronize the shared canvas rows atomically: retain canvas-only rows at their current array indices; replace the shared-ID rows, as whole rows, at the remaining shared indices in the new Palette order. Show this appearance-order consequence in Review; Undo restores both arrays. A Palette edit that cannot validate/admit that coupled result refuses safely. This is an explicit08B integration requirement, not permission to reinterpret Palette1 bytes or reorder them during import. Combined imports with inconsistent order refuse rather than silently repair.

Explicit existing Palette surface/edge/junction styles keep the original full compositor, alpha, anchors and masks above procedural settings. RCV05’s conservative whole-carrier fallback when a relevant regional custom-style bound intersects the carrier is retained and explained in the editor. Canvas regional choices may therefore be masked beyond the actual custom mask on that carrier. No promise of arbitrary seamless mixed materials or removal of that fallback in08B.

A built-in junction uses the resolved procedural road appearance of the lexicographically smallest actual incident road ID at its physical junction point, unless existing explicit Palette junction/incident-road precedence supplies the appearance. An isolated junction retains the technical marker. Never derive topology from visual intersections.

Physical display ignores authored artistic settings as today; detail-off uses the original technical pass for that family. Hybrid retains physical outlines/picking. Unstyled existing saves and a cleared canvas must match the old rendering; inherited settings cannot reseed scatter or change original custom imagery.

## 4. Reset, canonical state and save envelope

Reset this field/scope removes only that override. It means Use inherited, not Restore an old cached pixel. City reset clears city defaults while leaving explicit region/object overrides intact. Reset all saved appearance is a separate reviewed clear of the entire canvas section; it leaves Palette, scatter, imagery and physical records unchanged. UI labels must distinguish those operations.

The empty root shown above is valid detached/API clear input. It is not valid as an embedded archive section. Clear/no-op input against an already absent canvas refuses INVALID_INPUT without adding history. Empty scope rows/empty nested objects refuse; the editor must remove them before Review. The host does not silently discard malformed or supposedly redundant authored data.

Canonical writer: UTF-8 without BOM/whitespace, existing safe JSON number spelling; root keys in the order shown; defaults fields surfaces,roof,lighting; surface-map keys in the table’s order; inside road/path use material,color,variation,rimColor,rimInsetMetres; other entries retain their applicable relative order, with water color,variation,bankColor,bankStrength. Roof order profile,material,color,visualHeightMetres; lighting directionDegrees,intensity,color,shadows. Region rows preserve semantic order; object rows sort lexicographically by full target ID. Scope rows write ID before settings. Input property order is not semantic; canonical comparison detects no-ops despite reordered object properties/rows. No rounding or loss of explicit equal-to-parent values.

Envelope4 adds optional root `canvas`; section presence, nonempty authored content, envelope4 and `mappo.canvas-appearance/1` are required together. Add that domain after all existing domains, including the scatter domain, in the existing strict domain registry. Canvas1 itself requires exactly its single domain and contains no images, so it adds no imagery capability by itself. All existing domain implication and presence checks remain.

Scatter presence continues requiring its exact domain: for old version3 it is required; version4 allows it optionally. Version4 without canvas is refused. Versions1/2 cannot contain scatter or canvas; version3 cannot contain canvas. Do not replace existing exact rules with a blanket formatVersion>=3 admission.

| Save content | Required envelope policy |
|---|---|
| Existing supported city, no canvas | Preserve existing1/2/3 admission and save selection; do not opportunistically upgrade it |
| Canvas, no scatter |4, appearance domain plus all other actually required domains |
| Canvas and scatter |4, both exact capabilities plus other actually required domains |
| Reviewed clear removes final canvas | Recompute using existing no-canvas rules:3 if scatter, otherwise existing1/2 rules |

One city file still contains everything it needs. Schema12 stays; Schema11 and earlier remain unsupported. Supported older saves open without inventing saved overrides from the last session’s controls. A frozen pre08B build must refuse4 atomically and preserve its current city; no lossy “open anyway” or silent style stripping. Envelope1/2/3 round trips, current Palette/stamp packs and scatter1 remain required regression cases.

## 5. API0.64.0 proposal and transaction semantics

Retain every existing public method/capability. Add only world.canvasAppearanceContract, world.canvasAppearanceInspection and edit.canvasAppearance capabilities, with the following methods. No API/runtime version changes occur during08A.

| Method | Exact request | Result contract |
|---|---|---|
| world.getCanvasAppearanceContract() | No request object | Deeply frozen kind canvas-appearance-contract, contractVersion1, stateFormat mappo-canvas-state, stateVersion1, requiredDomain, portableVersion4, authoringSchema (companion schema), limits (below) |
| world.inspectCanvasAppearance(q) | Exactly {text:string} | Deeply frozen kind canvas-appearance-inspection, inspectionOnly:true, physical:false, revision, summary, work |
| edit.previewCanvasAppearance(q) | Exactly {text:string,expectedRevision:nonnegative safe integer} | Existing review wrapper plus appearance summary below; requiresConsent:true, effects:[] for a pure appearance edit |

Inspection validates against the current admitted project, Palette and scatter under the existing6M preparation/read meter. It cannot clear/replace a pending review, allocate accepted IDs, change history, grant permission or publish a worldChanged notice. `text` is the complete canvas state JSON, not a city archive or patch. Never accept null as clear; use the valid empty state.

Inspection summary has exactly empty:boolean, regionRows, objectRows, surfaceEntries, roofEntries, lightingEntries, appearanceRecords, combinedRecords and canonicalBytes (all nonnegative safe integers except empty). work has success:true, limit:6000000, spent:nonnegative safe integer no greater than limit. Failures use the existing diagnostic path; a refusal is not a successful inspection.

Contract limits object has exactly combinedRecords:9216, relations:10240, archiveBytes:20971520, historyEntries:32, historyBytes:16777216, inspectionWork:6000000, reviewWork:2000000, applyWork:4000000. Rendering settings do not add capacity.

Preview routes through the same host as generic `edit.preview({operation:"canvas-appearance-edit",text,expectedRevision})`; no independent second editor. Both requests are closed. Revision must match the current session/revision. A new edit uses the existing one-pending-review behavior. The returned review intent is {operation:"canvas-appearance-edit"}, with baseRevision, existing numeric work, and appearance:{operation:"edit"|"clear",changedScopes,canonicalBytes,archiveDeltaBytes}. changedScopes is an ordered string array: defaults first if changed, then changed region IDs in candidate order (removed IDs afterward in previous order), then changed object IDs lexicographically. Entries use "defaults", "region:<full native ID>" or "object:<full native ID>"; each occurs once. archiveDeltaBytes is a safe signed integer; other byte counts are nonnegative safe integers. It is a metered estimate at Review, not a guarantee of Apply admission.

Apply/cancel use existing `edit.apply(reviewId,approvedIds)` and `edit.cancel(reviewId)`. Pure appearance edits require approvedIds exactly[]. That does not bypass visual consent: an explicit reviewed Apply remains required. Scoped metadata is not represented as fake physical create/reshape effects. Coupled cleanup in a physical edit retains every real physical effect/consent ID and adds its appearance consequence to Review without granting physical authority.

Review2M/Apply4M are unchanged. Apply independently revalidates the complete candidate envelope, combined budgets, target references, required domains and canonical reviewed appearance. Commit once, increment revision once, create one history step, clear redo as existing policy requires, and retain the existing Apply receipt/event semantics. No new event type or duplicate notification. Existing getSnapshot/exportArchive expose the accepted canvas section when present. There is no direct mutable setter or cached-certificate bypass.

Cancel, stale revision/session/review, replaced city, malformed input, exhausted work, archive or history refusal leaves accepted project/Palette/scatter/canvas and history untouched. Existing latest-review invalidation rules remain. No-op canonical changes refuse INVALID_INPUT. Unexpected verification mismatches use INTERNAL_VERIFICATION_DEFECT; stale handles use STALE_REVIEW; unsupported version/domain uses UNSUPPORTED_CAPABILITY; absent exact consent uses CONSENT_REQUIRED; budget exhaustion uses RESOURCE_EXHAUSTED. No new diagnostic-code family is needed.

## 6. Record, reference and history lifecycle

For nonempty canvas, planned records are1 root +1 if defaults is nonempty +1 per region/object row +1 per surface entry +1 per roof block +1 for city lighting if present. Count entries at every scope. Empty detached clear contributes0 accepted records. Combined physical entities + existing Palette planned records + existing scatter planned records + canvas planned records must remain<=9216. Relations remain<=10240. Each existing validator passing separately is not sufficient; the host/archive must enforce the joint sum. Canonical canvas bytes share the existing20MiB file and16MiB/32-entry history allowances; there is no free separate settings store.

Unchanged per-image input2MiB, dimensions2048, pixels1048576, shared world pixels4194304, archive depth64/value count1200000/token4096 and every existing work/geometry/scatter limit remain. Canvas1 adds no pixels. High-load preflight can pass while later history/Apply refuses; do not hide that distinction or raise a limit to make a scene pass.

Identity-preserving move/rotate/resize retains object overrides and re-evaluates only relevant region membership/visual caches. Retiring a target removes its exact scoped row only as a named part of the same reviewed physical transaction; removing a region also removes its regional row. Undo restores both physical records and scoped rows. No dangling references, hidden cascades or automatic unrelated resets.

Replication remaps explicit object overrides onto corresponding newly allocated copies in the same accepted transaction, sharing no mutable objects. Copied regions copy their regional row directly after the source priority row, while obeying the shared Palette-order constraint. Split descendants inherit compatible explicit source settings; a merge of unequal explicit settings refuses unless the user resolves the conflict in a prior reviewed appearance edit. Equal settings may coalesce once. A reviewed bridge-family change with an incompatible existing canvas override likewise requires clearing that override first; never silently reinterpret its family.

Existing stamp/asset pack formats are unchanged and cannot carry canvas1 object overrides. Before capture/export would omit an explicit canvas override, show that limitation and require explicit acknowledgement to capture the existing supported physical/artwork content only; the source city’s saved appearance is retained. Instantiated old-format stamps inherit the destination city/region settings. Existing attached imagery remains portable as before. Expanded procedural-style stamp/theme exchange is deferred to later format work; no silent preservation claim.

All these integration consequences belong in08B acceptance, including legacy Palette priority/history paths. They are not implemented by this document. If they cannot fit existing work budgets or a manageable08B slice, return with measured evidence and a narrower proposal before substantial workaround work.

## 7.08A document checks and08B qualification obligations

The authoring schema was checked with a Draft2020-12 validator:3 positive detached examples accepted and16 malformed structural examples rejected. These checks do not prove runtime scanner behavior, actual target references, region-order agreement, negative-zero rejection, metering, renderer pixels, history or compatibility. The example file is explicitly not a loadable city save. No production validator, UI, host or CI was changed.

| ID | Contract / future runtime witness | Required evidence before08B acceptance |
|---|---|---|
|A01|Closed grammar and field bounds|Every enum/range, unknown field, invalid color, zero/-0, nonfinite/duplicate/unsafe JSON, empty row and incompatible target exercised|
|A02|Inheritance and reset|Per-field city/region/object behavior, explicit Auto/equal-to-parent, whole clear, no-op and source labels|
|A03|Region priority/anchors|Overlap/hole/boundary, building bounding-box anchor, Palette shared-order consistency and coupled priority Undo/Redo|
|A04|Existing art precedence|Custom Palette alpha/anchors/masks and attached artwork unchanged; documented conservative carrier fallback|
|A05|Save compatibility|Old1/2/3;4 with/without scatter; missing/extraneous domain/section; clear downgrade; frozen older build safe refusal|
|A06|Transaction/API|Exact method/capability manifest, one review, stale/replacement failures, exact[] consent, independent Apply, one history/event lifecycle|
|A07|Ownership across physical edits|Move/copy/split/retire, conflicting merge/family changes, acknowledged stamp limitation, complete Undo/Redo and Save/Open|
|A08|Budgets|Combined counts at/below/above limits across all appearance sections, canonical-byte/history pressure and original2M/4M refusals|
|A09|Session versus authorship|No session fields saved; temporary overrides clear on open; Physical/detail-off fallback; original camera/preferences unaffected|
|A10|Integrated scale/offline|13/100/1000/2048 scenes, both browsers/DPRs, pan/zoom/repaint determinism, all existing gestures and north-up pines|

08B must retain all existing tests and immutable seals,16 Node shards plus23 browser lanes (39 workers),30-minute qualification walls,5-minute planner/aggregate and existing900-second scenario/action guards. Preflight actual routing, register source/test metadata and require exact-source/build/run/attempt evidence. No new target/tolerance, omitted witness or expanded capacity is approved here. No full CI for this documentation-only08A pass.

## Approval requested after08A

Approve the canvas1 closed grammar, envelope4/current-save compatibility rules, API0.64.0 additions, inheritance/priority/lifecycle decisions and unchanged budgets as written. Then prepare the focused08B implementation scope/matrix for its own approval. Format approval is not implementation authority;08C/D/E and RCV09+ remain deferred. No merge/release/deployment or Schema11 migration.

Owner-visible decisions to notice: older builds refuse the new save; temporary viewing changes are not city authorship; explicit overrides survive equal parent values; shared region order stays consistent with Palette; conflicting merges do not choose a hidden winner; old-format stamps cannot silently promise procedural overrides. These are proposed product behaviors for review, not deployed behavior.
