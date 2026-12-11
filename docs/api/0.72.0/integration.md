# Royal Workshop — integration and modding guide

API 0.72.0 / native Schema 12 / development app 0.4.0-dev.

[Reference](reference.md) · [Quickstart](quickstart.md) · [Manifest](manifest.json)

## Supported integration boundary

Use the frozen `window.Mappo` facade from trusted same-page JavaScript. Mappo is offline-capable; there is no REST server, cross-origin messaging protocol, RPC endpoint, plugin loader, package manager, or security sandbox for arbitrary code. Do not access private host state or dispatch fake UI events to bypass the public contract. Scripts running in the same page have the same trusted execution context as the editor. The API is not a separate permission boundary against malicious JavaScript.

Check the API version and required capability names at startup. For 0.x development versions, pin the version you verified and refuse unknown contract versions until tested. Schema version is not an API compatibility guarantee.

## Integration workflow

1. Discover capabilities, read an immutable snapshot and choose current record IDs.
2. Construct a supported operation using canonical fields, meters and zero-based indexes. For indexed edits use the reference returned by the same vertex snapshot.
3. Call `edit.preview`. Inspect every effect, including dependent records and retirements. No accepted-world changes occur during preview.
4. Obtain explicit human consent to the full ordered effect list. Call `edit.apply(review.reviewId, review.effects.map(e => e.id))` only after approval, or `edit.cancel(review.reviewId)` to abandon it. Do not sort, deduplicate or fabricate the list.
5. Inspect the receipt, refresh the accepted snapshot and update your own presentation. A newer review or UI interaction can invalidate a pending review. Never silently resubmit with a fresh token.
6. On refusal, read structured diagnostics. A committed presentation fault can coexist with a successful receipt; inspect revision/history and do not apply twice. If the world has changed, obtain fresh input and explicit approval before another edit.

The API is synchronous except asynchronous event notices. Keep at most one active review per world. Do not promise concurrent editing transactions. Events are notifications after accepted changes; they are not edit permission, a complete event-sourced log or a substitute for reading current accepted state. Unsubscribe when your integration closes. A faulty subscriber is isolated from accepted commitment.

## Geometry and authorship

Coordinates are meters; rotations are degrees; geometry is planar for the current edit engines. Supported root kinds and dependent relationships vary by operation. A supported capability does not imply arbitrary geometry or guaranteed success. Preserve identities and respect permission rules and locks. Choose the least destructive mode suited to user intent: direct translation, access repair, coordinated recovery, or explicitly authorized clearance/reconstruction. A recovery proposal is not permission to demolish. Do not remove locks just to force a candidate through.

Read the actual accepted geometry, not cached screen coordinates. For building frontage and polygon/path point edits, acquire a fresh session/revision reference and use zero-based indexes. Road network duplication, arbitrary curved-road authoring and general-purpose custom generators are not available through this version.

## Persistence and diagnostics

Export accepted native archive JSON text with `world.exportArchive()` (optional validated camera workspace). Import with `world.importArchive({text,replace:true})` only after explicit replacement confirmation. Native Schema 12 is required; older saves are not migrated. Import validates and atomically replaces the accepted world, clears history and invalidates old references. Generation similarly replaces the world and establishes a new session. Keep external integration metadata separate from the native archive; unknown archive fields are not extension slots.

Use `edit.lastAttempt()`, `edit.lastFault()` and `edit.diagnosticJournal()` for bounded observation. Avoid sharing archives or record identifiers unnecessarily. The diagnostic journal is not an authoritative audit ledger. Do not expose internal candidate plans or claim guaranteed repairs. Review and Apply have independent work ceilings; no unbounded retry loop.

## Extension roadmap (not shipped capabilities)

The approved Open Kingdom roadmap includes namespaced declarative metadata, declarative generators and asset/style contracts at later bounded milestones, each subject to actual admission and validation. No executable mod runtime is authorized. An isolated interactive API playground belongs to Royal Renaissance; it is not currently implemented. The versioned documentation and machine-readable manifest will be published alongside a release only after explicit deployment authorization.

## Development and compatibility

New public contract changes must update the human reference, manifest, executable examples or regression evidence, and compatibility/changelog record in the same bounded batch. The manifest describes canonical request records and response vocabulary, not a complete implementation of native authority, geometry or transaction validation. Machine-readable schemas may not capture all cross-field or JS descriptor constraints. Treat the native validators and actual receipts as the authority; never bypass them because a JSON schema accepted a request.

For tested usage see the [Royal Handbook](quickstart.md). For every currently supported method and edit operation see the [Royal Reference](reference.md).

Crossroads: use explicit `road-create-crossroads` with selected existing `targetId`, `startId`, `endId` and `width`. One exact T/X intersection only; inspect all created/reshaped/rebound effects. Normal `road-create` retains strict noncrossing behavior. No automatic demolition or near-miss joining.

Road merge: explicit `road-merge` with `targetId` of a degree-two junction. Both roads must be compatible, straight and collinear. Review the retained road and both retirements; access station distances and side may change while physical access geometry stays unchanged. No automatic merging.

Road interior geometry: use explicit `road-reshape` with `targetId` and complete ordered `interior` XY array in world metres. Empty list straightens the road; endpoints remain junction references. Eligible continuing access is preserved, cumulative station values may be remapped, and invalid exclusive procedural routes may be reconstructed on the same provider and side. Road-targeted path-point edits use the same repair logic. Review all actual automated path and station effects; protected, unsupported or invalid results refuse. Ordinary reshapes allocate nothing; eligible exact-crossing strict reshapes may allocate reviewed topology. No demolition.

Road width: use `road-width` with `targetId` and absolute `width` in metres. CW-2 admits unserved and eligible served roads with isolated or connected endpoints when bounded junction-local contact is verified. Preview and approve the road reshape and any actual automated path/station effects. Prefer unchanged cumulative locator and side; bounded reconstruction remains on the same road and side. Shared, authored, unbound and longer unsupported paths refuse. Widening attempts bounded same-provider and same-side repair for actually obstructed access routes on other roads; invalid dependent geometry refuses. No allocation or demolition.

Single-road bent transformations: existing translate/translate-direct/rotate requests accept the selected road. Review endpoint, incident-road and actual dependent access changes; a single junction translation leaves incident interiors fixed. No bent-road alternate-provider translation or clearance support; group network transformations deferred.

Connected road groups use existing group-translate and rotate contracts. Explicitly select roads whose interiors should move; endpoint closure is automatic, but unselected bent interiors stay fixed. Review actual effects and retain all permissions.

Royal Access A shares deterministic route scoring across movement discovery and frontage. Existing provider continuity is a tie-break within the bounded candidate ordering; review actual route and connection effects. No globally optimal search is promised.

Royal Access B1 extends shared scoring to additional recovery callers, preserving fixed reviewed route replay. A coordinated building move may now review a better route even when direct movement is valid. Always inspect actual effects and obtain exact consent.

Group translation may now choose an improved independently verified route after initial success. Always inspect the final reviewed effects; a candidate attempt is not itself a commitment.

Rotation and scaling share group translation's route-quality comparison. Inspect final reviewed effects, including any changed access provider.

Road playgrounds use `world.generate` with optional `mode: 'roads-only'`, the existing size and seed and explicit replacement consent. The editor checkbox invokes the same API; reset retains mode, while imported archives are ordinary native worlds.

`junction-weld` is an explicit topology edit, not automatic snapping. Review the source retirement and all incident road reshape effects; request exact consent before applying. The destination junction retains identity. Served source roads are refused in this version.


Dynamic Crossroads: discover `edit.dynamicCrossroads`. Strict `translate` on a road/junction, network-only `group-translate`, and strict `road-reshape` may propose exact represented X/T construction on multiple sites. Review all effects; the start-side fragment retains the road ID, new fragments/junctions allocate fresh IDs, eligible served routes retain or repair their original access identities and same-side stations. No proximity weld, unrelated provider search, retirement, permissive access loss or mixed-group topology. Ordinary access preservation remains preferred for station-only refusals. Protected, ambiguous and infeasible edits refuse. Undo preserves allocator high water.

Development drag correction: dynamic crossroads may admit a proper X crossing with a bounded represented junction using the existing 1e-9 m split construction rule. Exact final geometry and access validation still apply. Ambiguous overlaps, endpoint identities, near misses and unresolved multiple approximate contacts remain refused; diagnostic includes blocker type and implicated road IDs.

Short-cap correction: the shared junction corridor check recognizes a bounded straight dead-end cap using actual network incidence, combined half-widths and an exact open-ray witness. No endpoint retirement, width change or global collision tolerance.

Junction-local bent-road contact now has a bounded continuous-contact witness, checked only after ordinary corridor validation refuses. It preserves actual interior controls and requires exact near-vertex connections between contacting segment pairs, a unique shared junction and the existing local opening/cap bounds.


Roadbuilder: check `edit.roadDraw` and API 0.72.0. Construct a standalone node or a chain with 1–12 distinct XY/existing-junction nodes. Review all effects, including split-road continuations and access rebinds, before applying. Do not retry refused crossings with destructive permissions. No implicit global connectivity or partial publication. RB-3A actual pointer and archive/API parity passed on c93fc47b8791847db333504d8a3b1a1c188c222c; version closeout pending.

RL-1: discover `edit.containers`; creation and reshape are independent of physical contents. Retirement reviews exact administrative edge removals and refuses unresolved policy transfers. No occupancy or hierarchy API yet.

## RL-2 — Royal Boundaries (API 0.72.0)

Capability `edit.landPolygons` adds four canonical requests: `land-create-polygon` (polygons), `land-reshape-polygon` (targetId, polygons), `container-create-polygon` (containerKind: settlement or region, polygons), and `container-reshape-polygon` (targetId, polygons). Each also requires operation. Supply 1–8 polygon objects with outer and holes arrays; each ring contains 3–128 {x,y} points in world meters, no duplicate closing vertex, counterclockwise outer and clockwise holes, up to 15 holes per polygon. Native validator refuses non-simple rings, touching/outside holes, and overlapping/touching fragments. No automatic repair or clipping. Rectangle and split requests retain previous behavior; split still rectangle-only. Reshape preserves identity, contents and unrelated relations; existing authority and exact effect consent apply. Use Land Liberation polygon modes and JSON coordinate input (load selection for editing); graphical drawing is planned for RL-4. Shared-edge attachment proof remains scoped for RL-3. No schema or work-limit change.

## RL-2B — Royal Census of Lands (API 0.72.0)

`world.getLandCensus(id)` (capability `world.landCensus`) returns a deeply frozen accepted-revision geographic inventory for a parcel, region or settlement: `containerId`, `revision`, `buildings` (stable ID and classification: contained, partial-overlap, boundary-contact, disjoint), `roads` (stable ID, centerlineContact, corridorContact), `counts` (contained, partialOverlap, boundaryContact, disjoint, occupied, roadCenterlineContact, roadCorridorContact), and `work` (spent, remaining, budget). All building and road IDs occur once, sorted by ID. Occupied counts contained + positive-area partial overlap only. Coincident land boundary is allowed for containment; boundary-only does not imply occupancy. Roads report inclusive contact separately for centerline and width/2 physical corridor, not occupied area. Uses actual accepted transformed footprints, holes and multipart geometry; no inferred ownership, membership or cached/persisted census. Separate 2M read work bound; exhaustion refuses the whole query. In the inspector choose Count occupants, then Select occupying buildings. No automatic recomputation on selection; refresh after accepted revision changes. Numeric area percentage intentionally deferred; no clipping engine or hierarchy UI.

## RL-3A — Royal Surveyors: administration (API 0.72.0)

Capability `edit.administration`: `admin-attach` with sourceId, targetId and relationKind (`admin-owner` or `member-of`); `admin-detach` with relationId; `admin-reassign` with relationId and targetId. All require operation and exact review consent. Destinations are settlements or regions; ownership is singular; memberships are independent; new links must not introduce cycles across either administrative edge type. Reassignment preserves relation ID; detachment retires only the link. Geometry and unrelated records are unchanged. Initial scope transfers with affected policy-bearing scopes or directly protected links refuse conservatively pending Royal Law II. Inspector Administrative links controls use this same API. No spatial ownership inference or hierarchy tree. Land merge and shared-edge proof remain RL-3B.

## RL-3B — Royal Surveyors: land consolidation (API 0.72.0)

Capability `edit.landConsolidation` adds `land-merge` (targetId, otherId) and `land-shared-edge` (targetId, otherId, cut), each with operation. Both require distinct accepted axis-aligned rectangular parcels adjoining along a complete edge. Merge retains targetId and exact rectangular union, retires otherId and its duplicate outgoing administrative links only, and requires matching owner/membership associations and permissions; direct policies on retired records refuse. Shared-edge moves the common coordinate in metres along its perpendicular axis, keeps both IDs and combined outer bounds, and preserves all administrative links. Both preserve all other physical records and access; no implicit demolition or inferred attachments. No new allocation, schema or general clipping. No persistent shared-edge constraint: this is an explicit coordinated two-parcel transaction. Inspector Land consolidation provides other parcel and cut input. Unsupported irregular merges or ambiguous policies refuse; full pointer editing follows RL-4.

### RW-1A — Effective authority audit

`Mappo.world.getAuthorityAudit(id)` returns a detached frozen accepted-revision explanation for an entity or relation ID: administrative scopes, applicable direct/scope rule and lock rows, and 18 manual/automated action decisions. Each decision shows `allowedWithoutOptIn`, `allowedWithDefaultAllowance`, `reason` and winning `sources`. Conditional default allowance is hypothetical; actual engine profile, guards, structural integrity and Review/Apply still determine legality. Scope follows administrative links, never polygon overlap. Bounded read-only query; no authority changes. Capability `world.authorityAudit`.

### Royal Lands owner acceptance (candidate)

Right-click Insert submenu offers Building, Parcel, Region and Settlement. Centered defaults: 10, 20, 60, 100 m square respectively; all require Review/Apply. `building-create` accepts `{operation:'building-create',minX,minY,maxX,maxY,height}` and creates an independent authored decorative localArea with no ports or automatic ownership/access, validates collisions and reserves exactly one permanent ID. Default UI height 3 m. Existing translate/rotate/scale operations now support independent region and settlement roots; contents and administrative relations remain unchanged. Single-object controls (Q/Move drag, keyboard nudge, rotation and scale handles) enabled; mixed-container group translation and replication not expanded in this gate. No new transform engine or schema. Capability `edit.buildingCreate`.

### Royal Construction (RL-A3 candidate)

`building-create` now accepts optional `frontage: 'auto' | 'south' | 'east' | 'north' | 'west'`. Omission preserves decorative behavior. A specified frontage creates an access-required building with a midpoint entrance and a verified public access path, binding and road connection in one Review/Apply transaction. Auto tries faces in nearest-provider order using the existing bounded access search and common work meter. If no legal route is found, nothing is committed. No inferred ownership, demolition or extra treasury. Right-click Insert → Building (functional) uses auto; Building (decorative) retains the original behavior.


## Royal Waters — API 0.72.0

`waterBody` is a supported entity kind. Create it through `edit.preview({operation:"container-create-polygon",containerKind:"waterBody",waterKind:"lake",name:"Lake",polygons:[{outer:[{x:500,y:500},{x:520,y:500},{x:520,y:520},{x:500,y:520}],holes:[]}]})`, inspect the detached review and apply its exact effects through the existing consent path. Water type is river, lake or ocean; name is a nonblank string of at most256 characters. Rectangular container-create also supports the same required waterKind/name fields. Query with `world.getEntities("waterBody")`.

Use container-reshape-polygon for bank/island edits and container-retire for explicit deletion. Accepted water requires portable format2 with requiredDomains:["mappo.waters/1"], still Schema12. Plain worlds retain format1; unsupported required domains refuse before adoption. Water blocks building footprints and unbridged road/access corridors in both edit directions. No bridge API or automatic crossing solver is active in RW-02. Unknown keys, malformed geometry, policy conflicts and work exhaustion refuse without accepted-world mutation.


## RFS-03 — Portable functional stamps

`world.exportAssets({definitionIds})` supports decorative, functional or mixed selections. A format1 `mappo-asset-pack` uses requiredDomains `["mappo.assets/1"]` for decorative-only rows or `["mappo.assets/1","mappo.functional-assets/1"]` when any functional row is present. Decorative row fields remain key/name/assetKind/height/polygons. Functional rows additionally require exactly one supported exterior entrance in ports, retaining its key, local point and entrance role. Domain inventories and closed row fields are checked atomically.

`edit.preview({operation:"asset-import",text})` and ordinary complete-consent Apply allocate fresh non-spatial definitions. A pack contains no world IDs, policies, access routes, instance scales or per-copy frontage. Importing a functional template never connects a source route. Each later `asset-instantiate` discovers and independently verifies access in the destination. The Collection imports immediately without E and displays Requires road access. Export is read-only; repeats allocate independent identities. Mixed import cancellation, refusal, stale Review, Undo/Redo and Save/Open retain the same transaction guarantees. Original structural/geometry/authority/work/search/history/archive limits remain unchanged.


## RI-01 — Image facades on physical footprints

Capabilities `edit.buildingImagery` and `world.portableImagery` advertise these three closed reviewed requests:

- `{operation:'building-image-attach',targetId,imagery}` replaces or adds appearance on an existing decorative/functional building, preserving geometry, access, identity and template physical constraints.
- `{operation:'building-image-remove',targetId}` removes only artwork.
- `{operation:'building-image-create',polygons,height,imagery}` creates a new decorative polygon building and its pixels in one reviewed transaction.

`imagery` is `{format:'rgba8',width,height,rgba:[...]}`. Each canonical base64 chunk has at most4092 characters (full chunks encode3069 bytes), preserving the unchanged4096-token archive limit. Concatenated bytes contain exactly width*height*4 RGBA8 channel bytes. Dimensions are positive integers at most2048; each image is at most1,048,576 pixels and accepted city imagery at most4,194,304 pixels counting every materialized copy. The UI accepts static PNG/JPEG/WebP up to2MiB, inspects dimensions before decoding and normalizes visible decoded pixels/alpha. No source file metadata, executable format or external URL is adopted.

City format2 requires `mappo.imagery/1`; Schema12 and every existing byte/token/depth/work/history/search/entity/relation/geometry limit remain unchanged. Old readers refuse this unknown required domain. Actual world geometry alone determines collision, water interaction, selection and access. Full artwork defaults to an aspect-preserving local bounding-box cover without polygon/hole clipping, following the building pose; RI-02 supplies independent alignment controls. Save/Open and Undo/Redo preserve exact accepted chunks. Image-bearing stamp capture refuses until RI-03 rather than dropping pixels.

All three edits require ordinary exact consent and original creation/reshape authority. Pixel metadata cannot grant permission or access. Malformed data, forged actual deltas, missing domains, exhausted resources, stale reviews and cancellation leave accepted state unchanged. Inline pixels are counted in archive/history storage; no unmetered persistence side store exists.


## RP-01 Palette foundation

API0.72.0 exposes `world.getPaletteContract()`, `world.inspectStylePack({text})`, `world.inspectPaletteState({text})`, `world.resolvePaletteStyle({text,slot,point,targetId})` and `world.resolvePaletteJunction({text,junctionId})`. These inspect detached data only. Results are frozen and have no install/edit authority. Built-in fallback is represented by null binding/recipe. State resolution uses the current accepted physical context and a fresh6M meter; pack inspection uses2M. No Palette state can yet be stored in a city envelope, applied or rendered. RP-02 and subsequent batches introduce those capabilities separately.

See [the exact Palette data contract](../../reference/PALETTE_FORMAT.md). Existing illustrated packs and city formats remain unchanged.


## RCV-08D automatic matching

`world.getArtworkMatchingContract()` returns matching1 and its closed authoring schema. `world.inspectArtworkMatching({text})` validates a detached policy without changing a pending review. `world.explainArtworkMatch({targetId})` reports the selected building’s actual source and fallback reason. `edit.previewArtworkMatching({text,expectedRevision})` and `edit.preview({operation:"artwork-matching-edit",text,expectedRevision})` share Review, `edit.apply(reviewId,[])`, Cancel and history.

Matching1 is saved as optional matching in envelope6 with mappo.canvas-matching/1, requiring the existing nonempty artwork catalogue. No matched images or per-building auto bindings are saved. Existing manual artwork wins; rectangle-only native-size matching uses stable seeded weighted choices. Inspect the contract for exact fit, priority, hash and unchanged work/resource rules. Earlier builds refuse6; clearing matching returns to otherwise necessary envelope5.


RCV-09C1 adds `world.getCanvasPresetUpdateContract`, `world.inspectCanvasPresetUpdate`, `edit.previewCanvasPresetUpdate` and `edit.previewCanvasPresetTracking`. One canvas-preset2 family can be tracked through envelope7/root presetUpdates; v1 presets remain untracked. Updates require the same lineage and a strictly newer revision. All choices are explicit per displayed union path. Local changes pin owned city defaults; Reset local restores selected owned base fields and unpins; Untrack preserves appearance. All edits use Review/Apply, exact empty physical consent and atomic history. Claimed source metadata is saved only for tracked v2 presets. See ../../plans/0.4x/royal-canvas-rcv09c1.md.


RCV-09C2 adds `world.getArtworkUpdateContract`, `world.inspectArtworkUpdate`, `edit.previewArtworkUpdate` and `edit.previewArtworkTracking`. One artwork-pack2 family uses compact baseline metadata, whole-entry pins/tombstones and explicit orphan cleanup. Envelope8/root artworkUpdates stores comparison state without historical pixels. Existing v1 packs and09C1 preset updates are unchanged. All edits use Review/Apply and exact empty physical consent.


RCV-09B2 adds world.getThemeContract(), world.inspectTheme({text}) and edit.previewThemeImport({text,selection,expectedRevision}), plus generic theme-import. Theme1 is a detached snapshot containing optional materials, appearance, artwork and matching templates. Explicit selection; rules skipped by default; fresh copies; one atomic Review/Apply and Undo. Existing local preset changes pin owned fields; artwork tracking is not adopted. No new city root/domain/envelope. See ../../reference/theme/1/schema.json and ../../plans/0.4x/royal-canvas-rcv09b2.md.


## RCV-09B3 scatter settings presets

`world.getScatterPresetContract()` and `world.inspectScatterPreset({text})` are read-only. Inspection validates the complete64KiB UTF8 settings file with a fresh6M meter, reports supplied metadata/slots and eligible existing decorative definitions, and preserves unrelated pending Review. It does not install assets, map same-name props automatically, stage an edit or issue admission authority.

The Vegetation and props editor explicitly maps temporary slots and adds a fresh unpainted ordinary scatter1 draft. Existing `edit.previewScatter({text,expectedRevision})`, independent Apply and history remain the edit route. No persistent preset root, shelf, tracking family, theme1 extension or envelope change. Applied cities remain compatible with09B2; detached preset files are safely refused by that build. See [the preset schema](../../reference/scatter-preset/1/schema.json) and [editor guide](../../guides/native-editor.md).


## RCV-09B4 theme2 scatter composition

`world.getThemeContract()` retains its original theme1 fields and adds `supportedFormatVersions:[1,2]` and `versions["2"]`. `world.inspectTheme({text})` accepts both versions without touching unrelated Review; v2 supplies `rows.scatter`, eligible definitions and `selection.scatter` defaulting to Skip.

`edit.previewThemeImport({text,selection,expectedRevision})` and generic `theme-import` retain their outer fields. A theme2 selection adds exactly one `{sourcePresetKey,mode,bindings}` row per profile. Mode is `skip` (bindings:[]) or `add-empty`; selected profiles require explicit scoped09B3 prop bindings. Four profiles/eight aggregate declared slots maximum; whole file validates even when skipped. Theme Apply accepts ordinary unpainted sources atomically with other selected parts; subsequent painting is a separate normal scatter edit. Existing-source replacement, prop payloads and combined tracking are absent. Complete census, archive/history and6M/2M/4M limits remain.

See [theme2 authoring schema](../../reference/theme/2/schema.json) and [the editor guide](../../guides/native-editor.md). Theme1 export remains the default without selected scatter sources. New profiles add no painted areas or instances. Frozen09B3 refuses detached theme2 files safely and opens their applied cities through unchanged envelopes1–8.

## Combined updates of existing tracked parts

Use world.inspectThemeUpdate for update-bundle1, then build the exact closed selection described in [the reference](reference.md). Every part starts Skip. Explicitly choose a material destination; names/identical pixels never authorize ownership. Only same-family strictly newer files can update existing installed/tracked parts. Ordinary snapshot appearance/artwork is not adopted. Call edit.previewThemeUpdate and present the complete themeUpdateImpact before applying its reviewId with exact[] effects. One successful group is one Undo; a failing final component accepts none of the group. Existing individual updaters remain available. Do not chain three public Apply calls to simulate this transaction. Keep original artwork files because compact native tracking does not retain old pixels for a complete base-file export.
