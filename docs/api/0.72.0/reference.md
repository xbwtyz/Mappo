# Mappo public JavaScript API — 0.72.0

Development reference for Schema 12, application 0.4.0-dev. [Machine-readable manifest](manifest.json). [Compatibility and changelog](../CHANGELOG.md). Source baseline: qualified Royal Courtyard `9c651f670470d998216cc2d127947faef1b87188`, Native Qualification 47421992292; API 0.72.0 development contract.

## Contract and safety

Use `window.Mappo` after the offline editor has loaded. The facade, accepted snapshots and receipts are detached/frozen; there is no public host handle. The API is synchronous except event delivery. This is a local trusted same-page JavaScript API, not HTTP, remote execution or a sandbox for untrusted mods. No executable mod runtime is supported. Every mutation is independently verified; requests may be refused even if their syntax is valid. Do not assume a capability implies every target/geometry combination works. Only accepted state is exported. Coordinates and displacements use meters in the Cartesian XYZ world, planar edits use X/Y, angles use degrees, scale factors are dimensionless. IDs are opaque; indices are zero based, ring 0 exterior, subsequent rings holes; indexed edits require the current session/revision. Review replaces the previous review; selection/control changes may also invalidate it. Inspect effects and explicitly approve the complete ordered ID list (including any proposed demolition or dependent records) before Apply. Do not blindly approve effects in production integrations. A failed commit must not be retried automatically; inspect current revision and diagnostics, re-review if appropriate. Undo/redo is bounded; archive import or generation clears history. Import requires explicit replace consent and accepts only native Schema 12, no migration. API versions are independent of schema and app versions; pre-1.0 changes can break compatibility, check version and capabilities rather than assume. Request schemas document canonical inputs, not every runtime cross-field or geometric condition. Some legacy normalizers ignore unknown fields; don't depend on that.

## Methods

| Method | Arguments | Returns | Behavior |
|---|---|---|---|
| `world.generate` | request: { preset: "small" / "medium" / "large", seed: integer, name: string, replace: true, mode?: "city" / "roads-only" } | Receipt | Create fresh world; explicit replacement. Initial base revision 0. |
| `world.reset` | request: { replace: true } | Receipt | Regenerate last successful API generation with fresh identity; unavailable after archive adoption. |
| `world.exportArchive` | workspace?: { schemaVersion: 2, view: { camera: { x: number, y: number, zoom: number }, fitOnLoad: boolean } } | string | Export accepted native JSON, optionally overriding saved camera workspace. Never exports an uncommitted candidate. |
| `world.importArchive` | request: { text: string, replace: true } | Receipt | Validate and atomically adopt native archive; byte limit 20 MiB, no migration; reset generation/history. |
| `world.getSnapshot` | None | Snapshot | Detached accepted project and revision. |
| `world.getVertexSnapshot` | None | VertexSnapshot | Detached accepted project and session/revision reference. |
| `world.getEntities` | kind?: "settlement" / "region" / "junction" / "road" / "parcel" / "building" / "accessPath" | Entity[] | Read all entities or filter by kind. |
| `world.getEntity` | id: string | Entity\|null | Read one entity, null if missing. |
| `edit.vertexReference` | None | Reference | Current session/revision pair. |
| `edit.connectivityPolicy` | None | ConnectivityPolicy | Discover strict default, opt-in field, supported operations and explicit disconnect operation; immutable detached record. |
| `edit.lastFault` | None | Fault\|null | Latest runtime/presentation/subscriber fault. |
| `edit.diagnosticJournal` | None | Journal | Bounded detached diagnostic journal. |
| `edit.clearDiagnosticJournal` | None | undefined | Clear observational journal only. |
| `edit.preview` | request: operation record; reference?: { session: string, revision: integer } | Review | Build and independently verify candidate; indexed operations require reference. |
| `edit.apply` | reviewId: string; approvedIds: string[] | Receipt | Commit exact current review with ordered affected-record consent. |
| `edit.cancel` | reviewId: string | CancelReceipt | Cancel current review without changing accepted world. |
| `edit.history` | None | History | Current undo/redo counts and byte limits. |
| `edit.lastAttempt` | None | Attempt\|null | Last host review/apply attempt evidence; early admission errors may retain prior attempt. |
| `edit.undo` | None | Receipt | Undo last retained edit. |
| `edit.redo` | None | Receipt | Redo last retained undo. |
| `events.on` | type: "worldChanged"; callback: JavaScript function | unsubscribe function | Subscribe to asynchronous accepted-world notices; 64 distinct listeners maximum. |

## Preview operations

Pass the operation record to `edit.preview(request, reference?)`. Flags and optional fields are marked `?`. Translation and formation use the maximum possible native coordinate separation (200,000 m per axis); actual destination coordinates must remain within ±100,000 m. Vertex/path-point displacement remains limited to 100 m per axis; replication uses the native 200,000 m separation envelope with destination coordinates within ±100,000 m. Native geometry and work checks can refuse otherwise syntactically valid operations. Land operations support rectangles and explicitly authored polygons; network-wide duplication and arbitrary road curvature are not promised. Road/path point editing preserves endpoints, with dedicated lifecycle operations for junction changes. Road-targeted point edits can also remap stations and repair eligible dependent access; accessPath-targeted point edits retain both fixed terminals. Vertex recovery is limited to supported functional entrance geometry.

| Operation | Fields (besides operation) | Reference? | Behavior |
|---|---|---|---|
| `translate` | targetId: string; dx: number; dy: number; allowClearance?: boolean; allowReconstruction?: boolean; allowAccessLoss?: boolean | No | Coordinated single-root translation. Exclusive building access uses the shared stationary-network validated station/turn recovery, including eligible opposite-side reconnection. Recovery flags default false; reconstruction requires clearance. Optional `allowAccessLoss: true` currently enables single-building lifecycle recovery after preservation fails: retire eligible exclusive automatic access, move the building, try bounded regeneration with the previous width, or return an explicitly reviewed disconnected result if no route is found. Protected, manual or shared access is not silently retired; authority, geometry and exhaustion remain refusal conditions. Exact consent covers the building and retired/created IDs. Both offsets cannot be zero; target type and authority constrain recovery. |
| `translate-direct` | targetId: string; dx: number; dy: number | No | Direct translation without adaptive recovery.  |
| `translate-access` | targetId: string; dx: number; dy: number | No | Building translation with access repair.  |
| `translate-adaptive` | targetId: string; dx: number; dy: number | No | Building translation using adaptive clearance.  |
| `group-translate` | targetIds: string[]; dx: number; dy: number; allowClearance?: boolean; directOnly?: boolean | No | Group translation. Eligible stationary-road recovery may explicitly rebind to the opposite side of the same road when its former side is invalid, or to another eligible provider; all effects require review. Both flags default false; directOnly and allowClearance are mutually exclusive. |
| `rotate` | targetIds: string[]; angleDegrees: number; allowClearance?: boolean; pivot?: { x: number, y: number } | No | Rotate eligible roots about default or custom pivot. Angles normalize to [-180,180); zero-equivalent rotation refused. Clearance defaults false. |
| `scale` | mode: "resize" / "group" / "spacing"; targetIds: string[]; factor: number; pivot?: { x: number, y: number } | No | Resize one area, group-scale or scale spacing. Resize requires one parcel/building/region/settlement; group and spacing require at least two eligible areas. |
| `scale` (independent) | mode: "resize" / "group"; targetIds: string[]; factorX: number; factorY: number; pivot?: { x: number, y: number } | No | Positive factors 0.01–100, at least one different from 1. Supply both instead of factor. Optional `axisSpace: "local"` for single-building resize derives axes from its accepted pose; otherwise world axes. Reshape footprint and ports, retain rotation/height/IDs; geometry and access recovery may refuse. |
| `formation` | mode: "left" / "center-x" / "right" / "bottom" / "center-y" / "top" / "centers-x" / "centers-y" / "gaps-x" / "gaps-y"; targetIds: string[] | No | Align or distribute areas. Distributions require at least 3 areas; 12 maximum. |
| `replicate` | mode: "copy" / "copy-mirror-x" / "copy-mirror-y" / "mirror-x" / "mirror-y"; targetIds: string[]; dx: number; dy: number | No | Copy or mirror parcels/buildings, including already disconnected single-entrance functional buildings. Regions and settlements support copy and reflected copy. Only explicitly selected roots are copied: outgoing administrative links between selected roots are remapped to their fresh copies, links to unselected parents retain their original targets, and unselected incoming members remain unchanged. No automatic recursive expansion; in-place territorial mirror is not supported. Disconnected copies retain function and port, create no access path, and expose `connectivity.createdDisconnectedIds` as exact new reviewed building IDs (strict mode, no existing access loss). Connected copies still require validated access. In-place mirror requires zero offsets; ordinary copy requires nonzero offset. Selection is bounded by native entity capacity (9,216); actual replication is governed by remaining entity/relation capacity and shared review/apply work budgets, not a separate eight-root limit. |
| `frontage` | targetId: string; polygonIndex: integer; edgeIndex: integer | Required | Relocate functional entrance to exterior edge.  |
| `land-create` | minX: number; minY: number; maxX: number; maxY: number | No | Create independent rectangular parcel.  |
| `land-reshape` | targetId: string; minX: number; minY: number; maxX: number; maxY: number | No | Reshape supported rectangular parcel.  |
| `land-split` | targetId: string; axis: "x" / "y"; cut: number | No | Split rectangular parcel at interior coordinate.  |
| `retire` | targetId: string | No | Review demolition of parcel/building.  |
| `group-retire` | targetIds: string[] | No | Atomic retirement of 2–9,216 distinct parcel/building/road/junction roots. Exclusive procedural access companions retire automatically; surviving required dependencies, incident roads, locks or explicit policies refuse the entire request. No implied additional demolition roots. Exact consent and one-step undo/redo. |
| `junction-create` | x: number; y: number | No | Create junction.  |
| `junction-retire` | targetId: string | No | Review junction retirement.  |
| `road-create` | startId: string; endId: string; width: number | No | Create road between existing distinct junctions.  |
| `road-create-crossroads` | startId: string; endId: string; width: number; targetId: string | No | Explicit selected straight road, one exact T/X intersection; preserves width, splits segments and reuses or creates junction. Refuses overlaps, protected records, invalid access and further incompatible contacts. No demolition. |
| `road-merge` | targetId: string (junction) | No | Merge two compatible straight roads at a degree-two junction, within a 1 nm perpendicular construction bound from the joined centreline. Prefer authored retained road, then canonical ID; explicitly retire other road and junction, remap access stations and preserve existing geometry. No allocation. |
| `junction-weld` | sourceId: string, targetId: string | No | Explicitly retire the source junction and rewire unserved incident road endpoints to the surviving destination. Preserve road IDs, width and interior controls; reject loops, overlap, protected and dependent source records. No allocation. |
| `road-width` | targetId: string (road); width: number (0.01–100000 metres) | No | Change absolute width of an isolated or connected road, subject to bounded junction-local corridor validation. Preserve centreline and identity; adjust eligible exclusive procedural public access terminals, preserving station where valid or reconstructing on the same road and side. Review exact automated effects. Widening also attempts eligible same-provider/same-side repair of access paths obstructed by the changed corridor. Unsupported or protected paths and invalid geometry refuse. No allocation or demolition. |
| `road-reshape` | targetId: string (road); interior: array of 0–126 exact `{x,y}` points in metres | No | Replace ordered interior control points, retaining endpoints and width. Empty array straightens. Preserves valid access; remaps stations or repairs eligible exclusive procedural paths on the same road and side. Exact effects require consent. Ordinary reshapes allocate nothing; eligible strict exact-crossing reshapes may propose reviewed junction and road creation, including eligible served providers with retained or reconstructed same-side access; unsupported/protected routes refuse. No retirement; invalid or protected results refuse. |
| `road-retire` | targetId: string | No | Review road retirement.  |
| `road-split` | targetId: string; distance: number | No | Split a straight road at distance from start. Construct a shared junction within 1 nm of the original centreline and requested segment lengths, then independently verify resulting geometry, connectivity and eligible access-station remapping. Intersection predicates remain exact. |
| `policy` | targetId: string; kind: "rule"; actor: "manual" / "automated"; action: "rotate" / "translate" / "reshape" / "connect" / "detach" / "rebind" / "create" / "retire" / "reconstruct"; decision: "allow" / "deny" / "inherit" | No | Set or remove an authority rule.  |
| `policy` | targetId: string; kind: "lock"; aspect: "pose" / "geometry" / "existence" / "function"; enabled: boolean | No | Set or remove a protection lock.  |
| `vertex-move` | vertices: { targetId: string, polygonIndex: integer, ringIndex: integer, vertexIndex: integer }[]; dx: number; dy: number; allowAccessLoss?: boolean | Required | Move polygon vertices.  |
| `vertex-delete` | vertices: { targetId: string, polygonIndex: integer, ringIndex: integer, vertexIndex: integer }[]; allowAccessLoss?: boolean | Required | Delete polygon vertices.  |
| `vertex-insert` | edge: { targetId: string, polygonIndex: integer, ringIndex: integer, vertexIndex: integer }; fraction: number; allowAccessLoss?: boolean | Required | Insert polygon vertex along edge.  |
| `edge-move` | edge: { targetId: string, polygonIndex: integer, ringIndex: integer, vertexIndex: integer }; dx: number; dy: number; allowAccessLoss?: boolean | Required | Move polygon edge.  |
| `corner-move` | edges: two exterior edge addresses; dx: number; dy: number | Required | Move adjacent orthogonal sides; holes unchanged. Affected functional frontage requires supported nested recovery. |
| `building-ring-add` | targetId: string; polygonIndex: integer or null; points: local point[] | Required | Append hole (indexed polygon) or exterior part (null); preserve original records and pose. |
| `vertex-frontage` | edit: supported vertex/edge/corner request; replacementEdge?: integer; allowAccessLoss?: boolean | Required | Edit simple functional exterior with frontage recovery. |
| `path-point-move` | targetId: string; pointIndices: integer[]; dx: number; dy: number | Required | Move interior path points.  |
| `path-point-delete` | targetId: string; pointIndices: integer[] | Required | Delete interior path points.  |
| `path-point-insert` | targetId: string; segmentIndex: integer; fraction: number | Required | Insert a point within a path segment.  |

## Response records

Field descriptions below are informational; the runtime owns exact effects and receipts. Do not fabricate any review token, geometry reference or effects list.

### Reference

`session` (string); `revision` (integer).

### Snapshot

`revision` (integer); `project` (Schema 12 project).

### VertexSnapshot

`reference` (Reference); `project` (Schema 12 project).

### Entity

`id` (string); `kind` (entity kind); `origin` (string); `geometry` (native geometry); `payload` (kind-specific record).

### Review

`reviewId` (opaque string); `baseRevision` (integer); `intent` (normalized intent); `effects` (Effect[]); `work` (number); `requiresConsent` (true). Optional: `strategy` (string); `allowClearance` (boolean); `directOnly` (boolean); `attempts` (array); `vertexPlan` (record); `connectivity` (record, exposed for explicit disconnect or permissive opt-in: `{ mode: 'permissive', authorizedLossIds: string[] }`, exact newly disconnected existing consumers, sorted; empty if none). Strict replication may also expose `{ mode: 'strict', authorizedLossIds: [], createdDisconnectedIds: string[] }`, identifying fresh copies that remain disconnected. This is reviewed evidence, not persisted state or a permission override. The usual exact affected-record consent still applies.

### Effect

`id` (string); `kind` (string); `action` (string). Optional: `actor` (string).

### Receipt

`reason` (generate|open|apply|undo|redo); `baseRevision` (integer); `revision` (integer); `worldId` (string); `effects` (Effect[]); `history` (History). Optional: `work` (review/apply meter records (apply only)); `presentationFault` (Fault).

### CancelReceipt

`canceled` (true); `revision` (integer).

### History

`undo` (integer); `redo` (integer); `limit` (integer); `bytes` (integer); `byteLimit` (integer).

### Attempt

`stage` (review|apply); `baseRevision` (integer); `success` (boolean); `work` (meter record|null). Optional: `message` (string); `diagnostic` (Diagnostic); `diagnosticCauses` (Diagnostic[]).

### Fault

`stage` (string); `committed` (boolean); `revision` (integer|null); `kind` (string); `message` (string). Optional: `diagnostic` (Diagnostic).

### Journal

`version` (1); `entries` (observations[]); `bytes` (integer); `limits` (record).

### Diagnostic

`version` (1); `code` (diagnostic code); `category` (string); `message` (string); `affectedRecordIds` (string[]); `recoverability` (string). Optional: `geometryRefs` (record[]); `work` (record).

### WorldChanged

`type` (worldChanged); `reason` (generate|open|apply|undo|redo); `revision` (integer); `worldId` (string).

## Diagnostic codes (version 1)

Errors are thrown; native diagnostic details are available when `error.diagnostic` exists. A presentation failure after a verified commit can be reported in a successful receipt; do not repeat the committed edit. Unexpected runtime faults can lack a native diagnostic. `lastAttempt()` is observational, not a guarantee that an early refused request reached the host.

| Code | Category | Recovery classification |
|---|---|---|
| `INVALID_INPUT` | invalid-input | user-action |
| `UNSUPPORTED_CAPABILITY` | unsupported-capability | none |
| `GEOMETRIC_CONFLICT` | geometry | candidate-recovery |
| `RELATIONSHIP_CONFLICT` | relationship | candidate-recovery |
| `AUTHORITY_RESTRICTION` | authority | user-action |
| `RESOURCE_EXHAUSTED` | resource | none |
| `STALE_REVIEW` | transaction | user-action |
| `CONSENT_REQUIRED` | transaction | user-action |
| `INTERNAL_VERIFICATION_DEFECT` | internal | none |
| `CANDIDATE_UNSUPPORTED` | unsupported-capability | candidate-recovery |
| `CANDIDATE_UNAVAILABLE` | candidate | candidate-recovery |
| `MOVE_STATION_CONFLICT` | relationship | candidate-recovery |
| `MOVE_ALTERNATE_CONFLICT` | relationship | candidate-recovery |
| `OPTIONAL_RECONSTRUCTION_CAP` | resource | none |
| `NO_VERIFIED_CANDIDATE` | candidate | user-action |

## Capabilities

- `world.read`
- `world.generate`
- `world.reset`
- `world.archiveExport`
- `world.archiveImport`
- `world.archiveWorkspace`
- `world.initialGenerate`
- `edit.land`
- `edit.retire`
- `edit.policy`
- `edit.translationModes`
- `edit.requestReview`
- `edit.roadLifecycle`
- `edit.junctionLifecycle`
- `edit.roadSplit`
- `edit.roadCrossroads`
- `edit.dynamicCrossroads`
- `edit.roadMerge`
- `edit.junctionWeld`
- `edit.roadReshape`
- `edit.roadWidth`
- `edit.groupTranslate`
- `edit.formation`
- `edit.replication`
- `edit.groupDirectOnly`
- `edit.attemptEvidence`
- `edit.structuredDiagnostics`
- `edit.rotate`
- `edit.rotationClearance`
- `edit.scale`
- `edit.resize`
- `edit.groupScale`
- `edit.spacingScale`
- `edit.customPivot`
- `edit.frontage`
- `edit.vertices`
- `edit.vertexTopology`
- `edit.vertexFrontage`
- `edit.pathPoints`
- `edit.revisionBoundReferences`
- `edit.presentationFaults`
- `edit.diagnosticJournal`
- `edit.preciseDiagnosticRefs`
- `edit.applyReviewed`
- `edit.cancelReview`
- `edit.history`
- `events.worldChanged`

## Resource ceilings

- `coordinateMeters`: 100,000
- `displacementMetersPerAxis`: 200,000 (translation/formation; destination envelope still applies)
- `vertexDisplacementMetersPerAxis`: 100
- `replicationDisplacementMetersPerAxis`: 200,000
- `entities`: 9,216
- `relations`: 10,240
- `verticesPerRing`: 128
- `ringsPerPolygon`: 16
- `polygonsPerEntity`: 8
- `pathPoints`: 128
- `archiveBytes`: 20,971,520
- `reviewWork`: 2,000,000
- `applyWork`: 4,000,000
- `historyEntries`: 32
- `historyBytes`: 16,777,216
- `subscribers`: 64
- `journalRecords`: 64
- `journalBytes`: 131,072
- `localRecoveryBytes`: 1,048,576

See the native validators for dependent geometry and policy limits. A capability is not permission or a promise of successful recovery. See the [Royal Handbook](quickstart.md) for executable examples and the [Royal Workshop](integration.md) for integration guidance. Release publication remains separately authorized.

### Record capacity and edit budgets

A Schema 12 project can contain up to **9,216 entities** and **10,240 relationships**. Physical entities and counted visual records share a **9,216-record** ceiling. A project with 9,000 entities has room for at most 216 additional counted visual records, subject to individual artwork, image and format limits. The archive ceiling is 20 MiB.

Structural admission allows 6,000,000 work units. Review allows 2,000,000 and Apply or replay allows 4,000,000. History holds up to 32 entries within 16 MiB of accounted storage. Fitting the record limits does not guarantee that a particular edit will finish. For example, copying 1,024 connected buildings can exhaust the access-route search budget. Try a smaller selection.

### Moving and widening roads

A move may leave independent centerlines separate while the road surfaces touch or overlap. Review identifies an affected pair when it detects contact. For example, two 4 m roads can move to 1 m apart. Widening one to 4.01 m then fails with `GEOMETRIC_CONFLICT` because widening checks the full proposed widths. Move the roads farther apart first. Shared junctions allow local contact. A warning neither permits a crossing nor changes the effects submitted for consent.

Single-road translation moves all interior controls and both junctions rigidly; single-junction translation keeps incident road interiors fixed. Bent-road direct remapping requires a unique continuing station, and coordinated translation/rotation can attempt eligible same-provider access repair. Bent-road alternate-provider translation, clearance and group network translation remain deferred.

Group translation admits selected bent roads and moves every selected interior control and shared endpoint once. Unselected incident interiors remain fixed. Co-moving access is rigid; same-provider repair and continuing stations are supported where valid. Bent-road clearance and moving-bent alternate-provider translation remain deferred.

Royal Access A: movement discovery ranks public roads by physical corridor proximity, then actual route length, bends, continuity and stable ID. Frontage and functional vertex frontage retain length-first priority using the same score. Candidate validity and authority remain mandatory. Other recovery callers retain their qualified policies until Access B.

Royal Access B1: group/rotation/resize and road-induced alternate recovery share route ranking; replication uses length-first shared score. Coordinated building translation can replace a verified direct candidate with a strictly better verified repair, including equal-proximity shorter routes. Existing preservation-first strategy admission, bounded route families and bent alternate restrictions remain.

### Group route quality (0.72.0)

Nondestructive group translation may compare additional verified candidates after initial success. A replacement improves at least one affected access route under the shared proximity/length/bends/continuity/ID score and worsens none. Direct-only skips recovery; rigid co-moving paths retain their stations. Clearance is only a fallback. Attempt evidence can include multiple verified candidates, and its work includes comparisons. No new request/response fields.

### Rotation and scale route quality (0.72.0)

Rotation and scaling now also compare optional nondestructive candidates when meaningful improvement is possible. At least one affected route must improve and none worsen. Rigid co-rotation and clearance fallback retain their prior semantics; existing resource, authority and exact replay rules apply.

### Royal Playground

`world.generate({preset:'medium',seed:42,name:'Road Playground',mode:'roads-only',replace:true})` creates a fresh connected native road network with straight and bent roads, no buildings, parcels or access paths. Administrative settlement/region records remain. `mode` defaults to `city`; `world.reset({replace:true})` retains the last API generation mode. Save/import uses ordinary native archives. No new world schema or edit permissions.


## Access service — Royal Access Emancipation

Capability `edit.accessService`. Use `edit.preview` with `{operation: "access-disconnect" | "access-reconnect" | "access-regenerate", targetId: buildingId}`, then exact `edit.apply` consent. Disconnect removes the exclusive automatic path and its two relations, retaining the building, required function and named entrance. Reconnect creates a validated route with new IDs and a default 1 m width. Regenerate replaces an eligible authorized exclusive path and retains its width, with a new permanent path and relation identity. Authored/imported/duplicated paths remain preservation-preferred by default; applicable explicit automated retirement, reconstruction and relationship detach/retire permissions must all resolve to allow. With `transferPolicy: true` on `access-regenerate` only, direct rules on the old path/binding/connection are transferred one-to-one to their reviewed replacement IDs, preserving actor/action/decision. Review exposes `policyTransfers: {from,to,actor,action,decision}[]`; affected-record consent covers the old and replacement IDs. Locks cannot transfer or be overridden. Both original and transferred creation permissions are checked; new path origin is `reconstructed`, never a relabeling of the old path. No implicit policy deletion; without a successor (disconnect) direct policy rows still block retirement. Preview does not change the accepted city; cancel, stale review, permission and resource failures leave it unchanged. Manual/protected/shared/externally referenced paths and explicit retired-record policy rows are not automatically erased. The automatic movement collection cannot yet transfer policy through a detached intermediate state; the explicit service is the first qualified transfer surface. No provider search during Apply. Derive connectivity from the presence of the building's outgoing access-binding in a validated snapshot; zero means disconnected, one means connected. Earlier Schema 12 builds reject disconnected archives. Existing editing operations do not yet automatically disconnect a building when repair fails; explicit access service is required until Unification. No new stored connectivity flag.


### U-06 movement connectivity policy

`edit.preview({operation:'group-translate', targetIds, dx, dy, allowAccessLoss:true})` opts in to the detached shared lifecycle recovery fallback for building/parcel groups. `directOnly:true` conflicts with `allowAccessLoss:true`. Strict default and existing preservation strategies are unchanged. Single-building opt-in also discovers unrelated corridors affected by staged geometry and may use the collection strategy. Any new disconnection must be an exact independently verified affected consumer, not an arbitrary ID list. Review exposes `connectivity.authorizedLossIds`; exact effect consent remains mandatory. Road/junction lifecycle fallback, movement-induced policy transfer, and dedicated UI mode controls remain later gates.

Opt-in building/parcel movement now also compares feasible regeneration with verified preservation if represented route quality may improve; a bounded optional comparison may retain the incumbent without new disconnections. Exact effects, policy, independent verification and strict legacy behavior are unchanged. The optional comparison uses a nonrenewable sublease of the same search treasury, not additional compute.


### U-07 transformation connectivity policy

`rotate` and all `scale` variants accept optional boolean `allowAccessLoss` (default false). Opt-in building/parcel transforms use the shared staged-geometry access inventory, preservation comparison and bounded lifecycle fallback; the exact normalized pivot, angle, affine footprint, entrance and root verification stay authoritative. A connected incumbent cannot be replaced by a disconnected candidate. Only genuine bounded no-route results may produce reviewed access loss; original and final authority, exact affected-record consent, independent replay and history remain mandatory. Road/junction rotation remains on the existing preservation contract until U-08. No change to local/world axis math or scale limits. UI mode controls remain U-09.


### U-08A network transformations

Opt-in `allowAccessLoss:true` on coordinated translate, group-translate and rotate includes road and junction roots. Shared endpoint/incident road closure is staged exactly as the existing transformation contract (selected bent road interiors move, unselected interiors stay fixed). The affected access inventory includes consumers of changed roads and original unrelated corridors intersected by new road geometry. Required fallback occurs before authorized clearance; optional comparisons never degrade connectivity. Root delta, original lifecycle permissions, fixed replay, exact consent, and unchanged strict defaults remain mandatory. Frontage, vertex/road reshape, welding, connected width, and shared topology are separate integration work.


### U-08B functional frontage and vertex frontage

`frontage` and `vertex-frontage` accept optional boolean `allowAccessLoss` (default false). The original connected entrance witness determines the exact chosen face, named port and any vertex lineage before detachment. The shared lifecycle engine can regenerate routes or authorize a genuine bounded no-route outcome; the detached root independently verifies the full world delta and exact port/geometry. Reference requirements and exact effects consent remain unchanged. Direct path-point editing, general polygon editing and road reshape are unchanged at this gate. Shared and policy-bearing automatic closures remain unsupported; selecting a new frontage on an already disconnected building is a separate follow-up.


### U-08C road reshape

`road-reshape` accepts optional boolean `allowAccessLoss` (default false). Opt-in uses the common recovery treasury and staged interior geometry, including changed-provider and unrelated obstruction consumers. Existing road reshape validation and independent root delta checks remain authoritative. A review exposes `strategy` (`road-reshape-preservation` or `access-lifecycle-collection`) and exact `connectivity.authorizedLossIds`; fixed replay may allocate replacement access identities, never change road identity, endpoints, width, class or rights. Strict non-crossing requests retain the previous reservation/effect contract; exact-crossing requests can include additional topology effects. Invalid geometry, missing permissions and exhaustion still refuse. Road width, permissive topology recovery, shared access and general polygon lifecycle remain separate gates.

`vertex-move`, `vertex-delete`, `vertex-insert` and `edge-move` accept optional boolean `allowAccessLoss` (default false). The shared recovery engine may regenerate or explicitly disconnect eligible affected access consumers, including unrelated obstructed corridors. Original exact polygon, continuing named port and independently reconstructed edge lineage remain authoritative. Requests that require an explicit frontage replacement still use `vertex-frontage`. No change to path-point operations or already disconnected frontage admission. Editor controls remain U-09.

U-08D2: `frontage` also accepts an already disconnected access-required building with one named entrance, in either policy mode. Select an existing unique exterior edge midpoint with clearance for the existing default explicit reconnect width (1 m); no former corridor width or station is inferred. Only the port point changes, not the footprint, relation inventory or allocation. The building remains disconnected, with no newly authorized loss. Use a separate `access-reconnect` review to attempt a route. The existing frontage picker supports this state. Combined disconnected `vertex-frontage` remains a separate parity audit item.

U-08D3: ordinary polygon edits and simple exterior-ring `vertex-frontage` also accept already disconnected single-port functional buildings with a unique exterior entrance. Existing port identity and edge ancestry are checked without inventing a binding or path. Ordinary edits retain the continuing port; combined edits derive an exact continued or explicitly selected face, with the default 1 m reconnect clearance. In permissive mode, the common collection may recover other connected consumers whose corridors are obstructed; the already disconnected root stays disconnected, and is not counted as new loss. Strict requests still require no new disconnections. Complex/multipart combined entrance relocation and ambiguous original frontage remain separate capability limits.

### U-09A — Discoverable connectivity policy

Capability `edit.connectivityPolicy` exposes `edit.connectivityPolicy()` returning `{defaultMode:'strict', optInField:'allowAccessLoss', permissiveOperations:string[], explicitDisconnectOperation:'access-disconnect'}`. Omit the flag or pass false on a listed operation for strict behavior; true opts in to the existing verified lifecycle policy, not unrestricted demolition. Unsupported operations reject the flag even when false; invalid booleans, hidden fields and accessors refuse before host dispatch. This includes legacy road normalizers that previously silently ignored unknown connectivity flags. Ordinary strict review response shape is unchanged; permissive and explicit disconnect reviews expose exact `connectivity.authorizedLossIds` (empty if no new loss). The editor and mods can discover the same supported surfaces; target geometry, authority, consent and work limits still apply. No persistent preference or change of default; direct-only group requests cannot opt in. The nested edit of `vertex-frontage` never accepts a separate policy; set it on the outer operation. Additive capability within unreleased 0.72.0 development contract; pin exact qualified runtime.


### Dynamic crossroads

Strict coordinated `translate` for a road/junction and network-only `group-translate` may return strategy `dynamic-crossroads`; strict `road-reshape` may also allocate intersections. Actual exact represented X/T contacts only, with deterministic subdivision, same-width/class/rights fragments and retained original start-side ID. Existing eligible access identity/connection/side are retained; bounded same-side repair may shorten or reroute on continuing fragments, including actually obstructed routes. Review all new and changed record IDs before Apply. No new request fields, no retirement, no unrelated alternate provider, no direct-only/permissive or mixed-group topology, no implicit weld or rotation-induced topology. Ordinary access repair remains preferred on ordinary access failures. Undo preserves allocation high water. Existing protections and shared work limits remain mandatory.


Development correction: strict topology review may construct a proper crossing with a common represented junction proven within the existing road split construction limit (1e-9 m perpendicular deviation on each original span), even when exact binary64 intersection coordinates do not exist. Exact collision predicates, authority, final clearance and independent replay still apply. Public exact inspection remains read-only and may report unrepresentable-witness for those coordinates; no near-miss connection or overlap legalization. Pending exact-head qualification.

Development short-cap correction: Dynamic Crossroads and connected-width review can admit a straight degree-one dead-end terminal inside the combined-radius shared-junction contact disc if the two incident rays open by at least 45 degrees. Exact full geometry and remaining pair checks still apply; interior bends and other connected far junctions do not receive this exemption. Pending qualification.

Development local-control correction: an incident bent road can retain nearby interior controls if all contacting segment-pair regions form a single verified continuous region anchored at one shared junction, all touching interior controls lie within the combined-radius disc, and existing far-terminal/opening-angle constraints hold. Nonshared centreline contact and remote/disconnected recontact refuse. No geometry simplification or new request fields. Pending qualification.


### Royal Roadbuilder — `road-draw`

Capability `edit.roadDraw`: `edit.preview({operation:'road-draw',nodes:[{x:300,y:300},{junctionId:existingId}],width:6})`. One to twelve distinct nodes, each an exact XY coordinate in meters or an existing junction ID; one new node alone creates an isolated junction. Consecutive nodes create roads. Existing IDs remain; no global connectivity requirement. Exact/bounded proper X and exact T contacts reuse the Crossroads Forge, preserving existing start-side road identity and eligible access station bindings. Review contains all new records and required companion effects. Reject ambiguous overlaps, unresolved contacts, protected records and infeasible geometry; no partial apply. Undo retains allocation high water.

Editor: right-click Start road here, click to extend, E reviews then E applies, Esc cancels; Backspace removes the last node. Existing junction attraction ends drawing. A refused draft stays editable while the accepted base is current. Interior road clicks are not projected to a T site; exact T remains supported by API. Mounted RB-3A witness passed in both browsers on `c93fc47b8791847db333504d8a3b1a1c188c222c` (Scout 47184041225). API 0.72.0 version closeout pending exact-head qualification. Owner hands-on acceptance is separate.


### RL-1 — New Settlements

| Operation | Fields | Indexed reference | Description |
| --- | --- | --- | --- |
| `container-create` | containerKind: settlement / region; minX,minY,maxX,maxY: metres | No | Create independent rectangular container. |
| `container-reshape` | targetId; minX,minY,maxX,maxY | No | Reshape selected container; keep other records and relations unchanged. |
| `container-retire` | targetId | No | Retire selected container and exact incident administrative edges, never its contents. |

Capability `edit.containers`. No implicit owner assignment, no geometry-derived membership, no cascade. Exact consent includes all affected relationship IDs. Direct/inherited protections apply; incoming administrative links in scope-policy-bearing worlds are conservatively refused until explicit reconciliation is supported. No schema change. Spatial occupancy and hierarchy tree deferred. Candidate qualification pending.

## RL-2 — Royal Boundaries (API 0.72.0)

Capability `edit.landPolygons` adds four canonical requests: `land-create-polygon` (polygons), `land-reshape-polygon` (targetId, polygons), `container-create-polygon` (containerKind: settlement or region, polygons), and `container-reshape-polygon` (targetId, polygons). Each also requires operation. Supply 1–8 polygon objects with outer and holes arrays; each ring contains 3–128 {x,y} points in world meters, no duplicate closing vertex, counterclockwise outer and clockwise holes, up to 15 holes per polygon. Native validator refuses non-simple rings, touching/outside holes, and overlapping/touching fragments. No automatic repair or clipping. Rectangle and split requests retain previous behavior; split still rectangle-only. Reshape preserves identity, contents and unrelated relations; existing authority and exact effect consent apply. Use Land Liberation polygon modes and JSON coordinate input (load selection for editing); graphical drawing is planned for RL-4. Shared-edge attachment proof remains scoped for RL-3. No schema or work-limit change.

## RL-2B — Royal Census of Lands (API 0.72.0)

`world.getLandCensus(id)` (capability `world.landCensus`) returns a deeply frozen accepted-revision geographic inventory for a parcel, region or settlement: `containerId`, `revision`, `buildings` (stable ID and classification: contained, partial-overlap, boundary-contact, disjoint), `roads` (stable ID, centerlineContact, corridorContact), `counts` (contained, partialOverlap, boundaryContact, disjoint, occupied, roadCenterlineContact, roadCorridorContact), and `work` (spent, remaining, budget). All building and road IDs occur once, sorted by ID. Occupied counts contained + positive-area partial overlap only. Coincident land boundary is allowed for containment; boundary-only does not imply occupancy. Roads report inclusive contact separately for centerline and width/2 physical corridor, not occupied area. Uses actual accepted transformed footprints, holes and multipart geometry; no inferred ownership, membership or cached/persisted census. Separate 2M read work bound; exhaustion refuses the whole query. In the inspector choose Count occupants, then Select occupying buildings. No automatic recomputation on selection; refresh after accepted revision changes. Numeric area percentage intentionally deferred; no clipping engine or hierarchy UI.

## RL-3A — Royal Surveyors: administration (API 0.72.0)

Capability `edit.administration`: `admin-attach` with sourceId, targetId and relationKind (`admin-owner` or `member-of`); `admin-detach` with relationId; `admin-reassign` with relationId and targetId. All require operation and exact review consent. Destinations are settlements or regions; ownership is singular; memberships are independent; new links must not introduce cycles across either administrative edge type. Reassignment preserves relation ID; detachment retires only the link. Geometry and unrelated records are unchanged. Initial scope transfers with affected policy-bearing scopes or directly protected links refuse conservatively pending Royal Law II. Inspector Administrative links controls use this same API. No spatial ownership inference or hierarchy tree. Land merge and shared-edge proof remain RL-3B.

## RL-3B — Royal Surveyors: land consolidation (API 0.72.0)

Capability `edit.landConsolidation` adds `land-merge` (targetId, otherId) and `land-shared-edge` (targetId, otherId, cut), each with operation. Both require distinct accepted axis-aligned rectangular parcels adjoining along a complete edge. Merge retains targetId and exact rectangular union, retires otherId and its duplicate outgoing administrative links only, and requires matching owner/membership associations and permissions; direct policies on retired records refuse. Shared-edge moves the common coordinate in metres along its perpendicular axis, keeps both IDs and combined outer bounds, and preserves all administrative links. Both preserve all other physical records and access; no implicit demolition or inferred attachments. No new allocation, schema or general clipping. No persistent shared-edge constraint: this is an explicit coordinated two-parcel transaction. Inspector Land consolidation provides other parcel and cut input. Unsupported irregular merges or ambiguous policies refuse; full pointer editing follows RL-4.

### Living Canvas editor (RL-4A candidate)

Land tool → Draw on map → Start drawing. Click vertices; finish the current ring and begin a hole or part, or E to review, E to apply. Escape cancels; Backspace removes a current ring vertex. Existing geometry snapping applies. Ring winding is normalized from click order; native verification still decides legality. Replace selected boundary is explicit full replacement, not persistent attachment. Same polygon API as 0.72.0; no contract version change. Qualification pending.

### Royal Sculptor editor (RL-4B candidate)

Select region or settlement and open Vertices for existing point/edge handles, insertion/deletion and numeric controls. Container edits use detached polygon reshape requests. Parcel Land consolidation → choose other parcel → Place shared edge on map uses existing full-edge rectangle transaction. Hover previews coordinate; click reviews, E applies, Esc cancels. No persistent attachment or new API contract. Qualification pending.

### RW-1A — Effective authority audit

`Mappo.world.getAuthorityAudit(id)` returns a detached frozen accepted-revision explanation for an entity or relation ID: administrative scopes, applicable direct/scope rule and lock rows, and 18 manual/automated action decisions. Each decision shows `allowedWithoutOptIn`, `allowedWithDefaultAllowance`, `reason` and winning `sources`. Conditional default allowance is hypothetical; actual engine profile, guards, structural integrity and Review/Apply still determine legality. Scope follows administrative links, never polygon overlap. Bounded read-only query; no authority changes. Capability `world.authorityAudit`.

### Royal Lands owner acceptance (candidate)

Right-click Insert submenu offers Building, Parcel, Region and Settlement. Centered defaults: 10, 20, 60, 100 m square respectively; all require Review/Apply. `building-create` accepts `{operation:'building-create',minX,minY,maxX,maxY,height}` and creates an independent authored decorative localArea with no ports or automatic ownership/access, validates collisions and reserves exactly one permanent ID. Default UI height 3 m. Existing translate/rotate/scale operations now support independent region and settlement roots; contents and administrative relations remain unchanged. Single-object controls (Q/Move drag, keyboard nudge, rotation and scale handles) enabled; mixed-container group translation and replication not expanded in this gate. No new transform engine or schema. Capability `edit.buildingCreate`.

### Royal Assembly (RL-A2 candidate)

Explicitly selected regions and settlements may participate in existing group-translate, rotate and group scale requests alongside other eligible roots. Geographic containment and administrative membership do not expand the selection. The same independent delta verification, authority, bounded recovery, and exact Review/Apply consent apply. Network roots remain ineligible for scaling; local-axis resize is single-building only. Group retirement, replication and formation eligibility are unchanged. No new request fields, methods, capabilities or schema changes.

### Royal Construction (RL-A3 candidate)

`building-create` now accepts optional `frontage: 'auto' | 'south' | 'east' | 'north' | 'west'`. Omission preserves decorative behavior. A specified frontage creates an access-required building with a midpoint entrance and a verified public access path, binding and road connection in one Review/Apply transaction. Auto tries faces in nearest-provider order using the existing bounded access search and common work meter. If no legal route is found, nothing is committed. No inferred ownership, demolition or extra treasury. Right-click Insert → Building (functional) uses auto; Building (decorative) retains the original behavior.

### Royal Architect — initial building orientation (development)
Optional `angleDegrees` on `building-create` accepts finite degrees in [-360, 360], normalizes to [-180, 180), and rotates about the center of the unrotated bounds. Width/depth remain local dimensions. Frontage is a local face, rotated with the building. Automatic frontage ranking uses projected entrance positions, and the existing access service validates the final geometry. Omitted or zero orientation retains previous creation semantics. No intermediate accepted building, access loss, schema field or additional transaction. Qualification pending on the development branch.

Development addition (Royal Engraver): `building-ring-add` accepts exactly `operation`, `targetId`, `polygonIndex` (existing zero-based polygon index for a hole, null for a separate exterior), and `points` (ordered building-local x/y ring; correct winding required). Requires the current session and revision reference as the second argument to edit.preview, like other indexed edits. Adds exactly one ring without changing existing geometry, transform, payload, allocation or relationships. Existing strict geometry and access validation, authority and exact reviewed consent apply; no reconstruction or implicit access loss. Contextual Add hole / Add separate polygon part commands also expose existing land ring operations.

### Royal Courtyard (qualified)
Normal side and corner grips on a single holed building now submit the existing independent scale request (opposite side/corner anchor; local axes when rotated), transforming all rings and entrance points. Direct `corner-move` and vertex edits retain boundary-only semantics. No new scale operation or changed access-loss default.

## Royal Law II (0.72.0)
`world.getAdministrativeImpact(request)` accepts admin-attach, admin-detach or admin-reassign with the existing fields. Returns accepted revision, affected surviving records/scopes, changed effective decisions, authorityPreserved, work and authorization:false. Both actor types, both default-allowance scenarios and hard-lock guard modes are compared. This read-only report neither changes a pending review nor grants permission; failures return no partial report. Existing2M read meter.

`edit.previewLaw(request)` uses ordinary `edit.apply`, `edit.cancel` and history. Supported canonical requests:
- admin-attach/admin-detach/admin-reassign with existing fields plus preserveAuthority:true. Original authority and cycle checks apply; every surviving affected record must retain effective permissions. Legacy edit.preview behavior is unchanged.
- land-split (targetId, axis, cut), land-merge (targetId, otherId), or container-retire (targetId), plus policyLineage:"preserve". Split copies compatible direct rules to new IDs; merge transfers retired direct rules to surviving equivalents. Conflicting decisions, hard-protected lifecycle records and changes to surviving effective authority refuse. Container retirement still refuses explicit policies on removed records. Reviewed policyTransfers enumerate from/to/actor/action/decision; no silent drop or duplication.
- policy with kind:"recovery-preset", targetId and mode:"protect"|"adapt"|"inherit". Writes deny/allow/removes direct automated rules for the nine existing actions. Manual rules and all hard locks remain unchanged. Owner consent is required; these presets do not add capabilities or bypass original engine validation. Recommendations use origin only as advice.

All requests are descriptor-checked; unsupported fields refuse. Schema12, persisted record vocabulary, all work/history/archive limits and strict validation remain unchanged. Broader rule-bearing container retirement, general policy conflicts, world-wide policy scopes and complex composition are not claimed complete.


## Royal Waters — API 0.72.0

`waterBody` is a supported entity kind. Create it through `edit.preview({operation:"container-create-polygon",containerKind:"waterBody",waterKind:"lake",name:"Lake",polygons:[{outer:[{x:500,y:500},{x:520,y:500},{x:520,y:520},{x:500,y:520}],holes:[]}]})`, inspect the detached review and apply its exact effects through the existing consent path. Water type is river, lake or ocean; name is a nonblank string of at most256 characters. Rectangular container-create also supports the same required waterKind/name fields. Query with `world.getEntities("waterBody")`.

Use container-reshape-polygon for bank/island edits and container-retire for explicit deletion. Accepted water requires portable format2 with requiredDomains:["mappo.waters/1"], still Schema12. Plain worlds retain format1; unsupported required domains refuse before adoption. Water blocks building footprints and unbridged road/access corridors in both edit directions. No bridge API or automatic crossing solver is active in RW-02. Unknown keys, malformed geometry, policy conflicts and work exhaustion refuse without accepted-world mutation.


## Royal Bridges — RW-03

`bridge-create` takes `intervals`, `name`, `deckWidth`. Each interval is `{carrierId, fromDistance, toDistance}` in metres from the carrier’s canonical start; reverse direction is explicit. `bridge-reshape` adds `targetId` and supplies the complete intended intervals/name/width. `bridge-retire` takes `targetId`. These use `edit.preview`, exact consent and `edit.apply`.

`crossing-create` takes `carrier` and explicit `spans`. A road carrier is `{kind:"road", nodes:[{x,y},{x,y}], width}`; either node may instead be `{junctionId}`. This command constructs one road between explicit endpoints, which may be over water when its declared span covers the terminal. A pedestrian carrier is `{kind:"accessPath", points:[{x,y},...], width}`. Spans are `{fromDistance,toDistance,name,deckWidth}`. No bridge is guessed or inserted without its declared stations and width. Full native topology, contact, access and authority laws still run on the complete final city. Crossroads and recovery solvers are not implied.

`water-crossing` takes `water` (a normalized `container-create` or `container-reshape` water request with polygons or bounds) and `bridges` (complete `bridge-create` / `bridge-reshape` commands). It adds water beneath explicitly chosen crossings atomically. Each record may appear only once. One compound Apply creates one Undo entry; failures leave the accepted city/history exact.

Decks are derived swept-disc corridors with round caps/joins. Each end cap must be entirely dry or lie at its actual carrier terminal (station0 or exact terminal length), and deck width must cover every carrier. Road chains require an actual shared junction, which may be wet. Shared road junctions use the original exact corridor-contact law; every incident arm needs its own wet coverage. Isolated wet junctions, inferred near-miss connections and mixed road/path interval chains remain unsupported. Deck overlap with buildings or unrelated carriers refuses. Unrelated territory overlap does not confer ownership. Bridge commands honor hard protections on both bridge and carrier.

Carrier moves/reshapes keep absolute metre stations; they never rescale or clamp stations. Out-of-range anchors or invalid coverage refuse. Split/merge/weld remapping and compound retirement recovery are RW-04. Ordinary operations without supported dependency handling must refuse rather than destroy a span.

Portable format2 requires `["mappo.waters/1"]` for water-only and `["mappo.waters/1","mappo.bridges/1"]` for bridges, including dry spans without water. Unsupported domains refuse before adoption. Format1 has neither water nor bridges. No downgrade or Schema11 migration.


## Automatic-first bridge amendment — API0.47

`automatic-crossing` takes `{operation:"automatic-crossing",edit:...}`. Supported edits are the existing normalized `road-draw` (1–12 explicit nodes), a new `path-create` with exact XY `points` and positive `width`, or normalized water `container-create` / `container-reshape` with bounds or polygons. Water targets must be water bodies. Normal editor tools use this path automatically; low-level explicit commands keep their strict original contracts.

The constructor stays on intended carriers. It considers the full-width corridor against every filled water body, including holes. Per carrier it creates one span covering the necessary wet extent, or reuses a valid existing span. Polygon boxes propose a finite set of approach stations with one deck-width default approach allowance (never a legal shoreline setback). Exact swept-disc checks select dry approaches or actual carrier terminals and full independent final-city validation decides acceptance. Defaults are conservative and not guaranteed shortest bridges. No unlimited search, rerouting or inferred junctions. Unsupported multi-span repair, uncovered wet corridors, locks, collisions and exhaustion refuse atomically. A supported extension keeps the continuing bridge ID, appearance and width. Multiple affected carriers share the original meter and transaction.

`bridge-customize` takes `targetId` and one or more of `appearance`, `deckWidth`, `length`. Appearance is one of `wood`, `stone`, `iron` and changes only drawing. Width stays positive, covers the actual carrier and respects all collisions/dry ends. Length is positive metres from the retained start anchor toward the current end direction; it changes the end station only. The simple length control supports a single carrier interval; multi-carrier chains retain advanced explicit editing. No percentage scaling, clamping or alternate route. Invalid requests retain city/history exactly.

`bridge-create` and `bridge-reshape` optionally accept `appearance`; omission on reshape preserves an existing choice. Absence on a stored bridge draws as wood, preserving the prior bridge record grammar. A present appearance field is required serialized data and needs format2 domains `["mappo.waters/1","mappo.bridges/1","mappo.bridge-appearance/1"]`. The preceding reader refuses this unknown required domain before adoption. Files without the field retain the preceding water/bridge domain matrix. Unknown appearance presets refuse; no lossy downgrade or old-schema migration.

All auto bridge effects are included in the existing complete Review, exact consent and one Undo entry. Apply/Redo replay the reviewed records; import, selection and painting never construct new bridges. Dry road drawing delegates to the original road builder and preserves its contact/access recovery behavior. Existing tests, budget caps, offline distribution and historical references remain.


## Whole-water movement — API0.48

`edit.preview({operation:"water-translate",targetId,dx,dy})` moves one existing river, lake or finite ocean. Both displacements are finite within the original ±200000m translation envelope and at least one is nonzero; the resulting coordinates still fit the unchanged ±100000m world bound. Every outer/hole ring and multipart polygon is translated by exactly the requested represented displacement, preserving ID, type, name, origin and relative shape. No outline regeneration, percentage transformation or river-route reconstruction.

The mounted editor also routes ordinary strict `translate` and `translate-direct` requests targeting a water body through the same water movement intent. Its native host executes the normalized water operation through its existing land transaction path; lower-level historical translation-only builders are not a separate water API. Building recovery modes, demolition, access-loss flags and mixed group translation are not introduced for water. Single-water Q-drag, numeric fields and accumulated keyboard nudges use the same intent. A root-only trusted drag release can use the existing strict routine gesture consent; any bridge creation/adjustment requires the full ordinary Review/Apply with its actual complete effects.

Water movement derives all translated polygons from the actual accepted water record, checks manual translate authority and the existing shoreline reshape protections, and invokes bounded automatic crossing construction on the complete detached target. New required spans allocate through the same host; continuing spans retain identities/customizations where valid. Dry bridges left behind remain explicit structures. Buildings, isolated wet junctions, locked carriers, unsupported topology and exhausted work refuse atomically. No other accepted water or territory moves implicitly. The verifier independently reconstructs from the accepted base and compares every record, allocation and effect before original final-city admission; one successful movement is one Undo entry. Apply/Redo replay the reviewed proposal, not a new search.

Portable grammar/domains remain unchanged from API0.47; no new required save domain or migration. Existing structural/work/geometry/history caps remain. Actual2K water campaign and broader carrier lifecycle qualification are separate gates, not inferred from this capability.

Water deletion, translation and automatic shoreline reshaping retire previously wet bridge spans when all complete carriers and decks become dry against all water bodies. Retirement is a visible consented effect in the same transaction. Carrier records and relationships remain unchanged; unrelated already-dry authored bridges remain. Protections and retirement-policy reconciliation still apply. Cancel preserves the accepted city; Undo restores the exact bridge payload and geometry.

A road draw ending on a bridge carrier can form a dry or wet shared T-junction through the existing crossroads solver. The bridge keeps its ID and payload; directed intervals remap onto the continuing split road fragments. The same independent complete-delta proof and complete incident-arm bridge coverage checks apply. Automatic wet road drawing composes detached exact crossroads topology and required bridges before actual final-city admission. No intermediate invalid city is accepted.

Mounted rejection guidance highlights the genuinely reported accepted objects, offers per-issue and per-object camera focus, and separates readable suggestions from technical diagnostic details. The code/category/affected-record and failed-request contracts remain authoritative. Suggestions require a new Review and are not verified alternate edits; missing map locations and exhausted/incomplete analysis remain explicit. See the Royal useful diagnostics development checkpoint for bounded evidence and local verification.

Grouped road translation preserves bridge joins through explicit dependent bridge effects. For a proven complete carrier translation, an exact old terminal-length marker is rederived at the new canonical terminal; interior metre anchors remain unchanged. This uses no tolerance, clamp or proportional rescaling. Original collision, access, authority and independent-delta checks still apply, and the user must explicitly include other roads they intend to move.

For an existing bridge-chain join, moving the shared junction may reshape a neighboring road instead of translating it as a whole. When both continuing carriers retain the same explicit endpoint identity, the joined interval terminal follows that junction through the new canonical carrier length. Interior metre markers and unjoined reshape ends keep their original rules; physical validation, bridge protections and explicit dependent-effect consent remain required.

Movement at a bridge-carrier junction may include an eligible free public straight dead end and its endpoint as automated translations. Eligibility is bounded by the existing exact local-junction-cap law and original topology; protections and functional connections remain authoritative. These are explicit consented companion effects in the same transaction, not additional selected roots. The mounted editor highlights the unvalidated proposed follower during translation and explains/focuses it in Review. The request/effect grammar and all existing limits remain unchanged.


### Independent bridge section ends

`edit.preview({operation:"bridge-end-adjust",targetId,intervalIndex,end,distance})` adjusts the `start` or `end` of a zero-based bridge interval, using its carrier’s existing metre-station direction. An outer end uses ordinary bridge reshaping. An internal end may only shorten strictly inside its existing interval. It partitions at that join: the leading section retains the original bridge ID and the trailing section reserves one new ID, preserving name, appearance and width. Roads, paths, junctions and other intervals are unchanged. Both effects require exact consent, commit atomically and share Undo/Redo. Full independent physical validation requires dry full-width ends and complete wet coverage across all retained water. An exposed wet gap refuses. Source-specific rules, locks or incident associations refuse separation pending explicit reconciliation; no policy cloning or relationship loss. No new runtime limit, station tolerance, automatic scaling or older-schema migration.


### RW-04 supported carrier lifecycle

Ordinary `road-split` remaps bridge intervals onto the continuing children, retaining bridge identity, width and appearance. A split may create a wet junction when the remapped bridge intervals cover both new terminals. `road-merge` retains the original straight/collinear/identical-width/class/rights and authority restrictions; it remaps forward/reversed metre stations and coalesces only exactly continuing intervals on the retained carrier. Existing eligible `junction-weld` remaps explicit bridge-join endpoint identities and canonical terminal stations. Uncovered wet, ambiguous or dependent-provider cases refuse atomically. No branch is chosen by a bridge solver.

Road width/curve and road/pedestrian path-point edits include any necessary supported bridge adjustments in the same complete Review, with original bridge geometry permission even when its station bytes stay unchanged and its deck moves with a carrier. Existing narrower-deck rejection remains: widen the bridge first if a road would exceed it. Interior metre anchors do not use percentage scaling or clamping.

`edit.preview({operation:"bridge-carrier-retire",targetId})` explicitly proposes retirement of one eligible unserved road or free pedestrian carrier and the affected crossing sections. The existing bare `road-retire` guard is unchanged; ordinary editor Delete on a bridged road uses this explicit combined request. Served paths/roads and unresolved policies refuse rather than losing access. A wholly unsupported deck retires with its carrier; a contiguous retained bridge portion keeps the old identity/customization. A gap that divides a surviving multi-carrier bridge is unsupported: separate its sections first. Exact consent covers every companion. Full-group retirement includes a bridge only when every declared carrier is being removed; partial routes refuse truthfully. Bridge-only retirement still refuses when it would leave retained water unbridged. Water deletion preserves unrelated authored dry bridges.

All supported effects commit and replay once, use the unchanged budgets and history/archive limits, and are independently checked against the original accepted base. No older-schema migration or broad network reconstruction is added.

Rotation/scaling that would change a bridged carrier or bound crossing access path refuses as unsupported; use supported movement and bridge handles. Original bridge geometry protection also applies when moving its bound building.

### Covered wet terminals and junctions — owner-approved amendment

Automatic road/path drawing may end over water. Bridge intervals may end wet only at exact actual carrier terminals; interior wet ends and exposed wet gaps refuse. Road drawing may form shared wet T/X junctions through the existing exact crossroads constructor, with independent bridge coverage per incident arm. End caps form the shared planar deck; there is no separate platform record, inferred connection, elevation or new asset type. Wet pedestrian endpoints are supported, but mixed road/path chains and implicit road/path connections remain unsupported. Original authority, topology/contact laws, work, structure, history and archive limits remain. Small mounted acceptance journeys do not establish cumulative2K water qualification.

### Royal Waters RW-05 — measured2K acceptance

The current implementation is locally tested in Chromium and Firefox on a cumulative2,048-building waterfront session, including automatic crossings, appearance/dimensions, islands/banks, carrier bends/wet splits, diagnostic recovery, dry-deck retirement and exact history/offline Save/Open. See [bounded evidence and measured timing](../../development/checkpoints/royal-waters-rw05.md). No command fields, domain versions or limits changed. Full-width/shoreline/authority rules remain exact, history chunk sharing remains lossless, and unsupported geometry or exhausted work still refuses atomically. Hosted qualification is pending; these cases do not guarantee arbitrary2K edits or target latency.

### Water deletion and bank editing follow-up

A shortened, wholly dry head/tail carrier may leave an out-of-range interval in a continuing bridge. Automatic completion can remove only that terminal route section, preserving bridge identity/customization and every road/path record. It cannot divide the route or waive the remaining bridge's dry-abutment/full-coverage proof. Review, authority and exact history apply. See [dry terminal-section correction](../../development/checkpoints/royal-dry-route-tail.md).

Continuous multi-carrier bridge repair preserves the existing interval route, internal joins, bridge ID and payload while adjusting eligible outer abutments. It does not choose between multiple decks, repeat a carrier, infer branching topology or bypass independent coverage/authority. Carrier-width road decks may meet explicitly bound access paths only through the existing exact road-terminal proof; wider decks and wet unbridged paths receive no exemption. See [bounded multi-carrier correction](../../development/checkpoints/royal-multi-bridge.md). No command fields, domain versions or limits changed.

Carrier movement also retires an affected previously wet bridge once its complete carriers and deck become dry against all remaining water. Direct, grouped and coordinated movements include the guarded retirement in the same reviewed effects/history entry. Unrelated already-dry bridges and still-required coverage remain. See [dry-carrier correction](../../development/checkpoints/royal-dry-carrier.md). No new command fields or runtime limits.

Existing `container-retire` on water now includes previously wet bridge retirement when all complete carriers/decks become dry against all remaining water. Review includes every companion; protection, policy reconciliation and exact consent apply. Unrelated already-dry decks remain, and any still-required crossing remains. No new request fields or domain versions. See [implementation/evidence](../../development/checkpoints/royal-water-usability.md).

The Water panel labels construction width as New river width, offers Edit banks through the existing point/edge tools, and lets Redraw selected shoreline target a selected part exterior or island ring. Other rings/parts remain exact. These controls construct the existing complete polygon-reshape request; they do not create a retained centerline, global-width resize command or new geometry authority.


### Bridge terminal representation

New or changed bridge terminal stations use the deterministic direct-square-root cumulative segment sum. Validation recognizes the exact canonical, direct and scaled terminal sums; this is exact endpoint recognition, not a tolerance. Unchanged saved anchors and interior metre stations retain their values. Explicit guarded split/merge/weld remaps are applied once before the same independent final-city validation. See the [systematic lifecycle evidence](../../development/checkpoints/royal-bridge-lifecycle-matrix.md). No method, domain or schema change is introduced.


## Royal Collection — RA-01

`world.getAssetDefinitions()` returns accepted non-spatial decorative definitions. `edit.preview({operation:'asset-capture',targetId,name})` captures a supported decorative building as a new immutable definition without changing the source. `edit.preview({operation:'asset-instantiate',definitionId,x,y,angleDegrees})` places a new materialized building with a fresh identity and an `assetDefinitionId` reference. The x/y pose is the captured local origin, not its bounding-box center. Angles follow existing placement normalization. Both operations use ordinary Apply/Cancel, consent, authority, history, metering and independent replay.

Definitions have identity local-area poses, validated local polygons and positive height. They are absent from map bounds, occupancy, render and hit-test plans. Attached instances must exactly match definition polygons and height; only their poses vary. Shape/height changes require explicit RA-02 detach before ordinary customization. Assets require portable format2 and `mappo.assets/1`, alongside any water/bridge domains. Standalone asset packs are supported by RA-03; image resources remain separate.


## Independent Creation — RA-02

`edit.preview({operation:'asset-detach',targetId})` removes only `assetDefinitionId` from a supported attached decorative building. It keeps the same building ID, local/world geometry, height, function, origin and all policies/relationships. The shared definition and sibling instances remain exact. The UI **Detach to edit** button (also in building context commands) runs this reviewed operation and its verified Apply in one explicit action. The public API still requires ordinary review-ID consent and Apply.

`edit.preview({operation:'building-height',targetId,height})` changes only an independent decorative building's height. Attached instances must detach first. Height uses existing positive coordinate bounds and geometric admission; unchanged height, unsupported kinds, denied authority and hard locks refuse. Geometry and every other record remain unchanged. Existing scale/vertex tools edit the independent footprint.

`edit.preview({operation:'asset-retire-definition',targetId})` retires one unused definition. It refuses any surviving references and any directly targeted rule or lock requiring explicit reconciliation. No instance detach, garbage collection or policy deletion is implicit. The Collection shows reference counts and disables **Remove stamp** while copies remain linked; unused removal is reviewed in the main editor. All operations use the same fixed work/identity/history/archive bounds and independent exact-delta replay. RA-02 itself adds no asset packs or functional stamps; RA-03 pack exchange is specified below.


## Across Kingdoms — RA-03

`world.exportAssetPack(definitionIds)` returns deterministic JSON text for one or more accepted decorative definitions. It is read-only and uses a fresh existing2M read allowance; invalid/duplicate/missing/wrong-kind selections refuse. The file has format `mappo-asset-pack`, formatVersion1, requiredDomains `["mappo.assets/1"]` and a nonempty `definitions` array. Each strict row has `key`, `name`, `assetKind:"decorative-building"`, `height` and `polygons`. Keys are unique bounded pack-local tokens, not adopted world IDs. Polygons use the existing validated local footprint vocabulary, including holes and multipart shapes.

`edit.preview({operation:'asset-import',text})` parses the complete UTF-8 JSON pack with the existing native scanner and bounds, validates every template against original structural/geometry laws, checks destination creation scope/capacity and reserves fresh local definition IDs. Imported records use origin `imported`. Apply adopts all definitions atomically under exact consent and independent replay; Cancel/refusal leaves accepted records, allocation and history unchanged. Repeated imports and matching names preserve separate definitions without overwrite or semantic deduplication. The normalized intent retains immutable text and replay repeats validation under the same root meter.

No world ID, city geometry, administrative link, permission, instance, access path, callback, URL/resource, executable code or unknown field is imported from the pack. Unknown required domains/versions and unsupported kinds refuse. Scanner depth64, values1.2M, token4096 and archive20MiB remain unchanged; definitions count toward9,216 entities and work/history limits still apply. An upper byte bound is not a promise that every maximum-size pack fits the unchanged Review budget.

The Collection offers per-stamp **Export**, export-selection checkboxes, **Select all / Export selected**, and **Import stamps**. File selection explicitly authorizes the UI to run the validated Review and exact-consent Apply immediately; no E press is required. Undo reverses the complete import. The public edit.preview API still requires its ordinary explicit Apply/Cancel. A city/session change while reading the local file requires selecting it again; malformed or non-UTF-8 files never replace the city. Existing city Save/Open already preserves its Collection and does not require standalone export.

## Collection management — API0.72.0

`asset-rename` accepts exactly `operation`, `targetId`, and nonblank `name` (up to256 characters). It changes only a definition name; identity, immutable template geometry/height and all instances remain exact. Original manual reshape authority applies. An unchanged name refuses.

`asset-remove-preserve` accepts exactly `operation` and `targetId`. It explicitly detaches every linked building and retires the definition in one reviewed transaction. Every building keeps its ID, pose, geometry, height, origin and policies; only its reference field is removed. Review lists every detach and the definition retirement, requiring complete consent. Each copy requires original manual detach authority, and the definition requires retirement authority. Direct definition policies must be resolved explicitly; no policy is silently deleted. Any refusal preserves the entire accepted city and history. Undo restores the definition and all links together. The older `asset-retire-definition` remains unused-only.

The Collection offers case-insensitive name search and added/name ascending/name descending sorting without mutating city state. Select exportable stamps includes all supported decorative definitions, including filtered stamps; export uses only explicit checked identities. Rename is a complete one-click edit after Save name. Remove stamp uses the main Review/Apply/Cancel controls and explains how many linked buildings will become independent.

## Functional stamp capture and placement — RFS-01

The existing asset-capture request also captures an access-required building with exactly one supported entrance. Definitions use assetKind:functional-building with name, height and one validated local ports record. Attached instances must match the definition's function, geometry, height and entrance. Template geometry/height/entrance remain immutable.

asset-instantiate on a functional definition uses the original functional construction/access-service transaction. Review includes the new building, accessPath, access-binding and connection, all with fresh local identities. Exact consent and one Apply adopt the complete connected result. No source path/provider/policy is copied. Failed/canceled/stale or insufficiently consented edits preserve accepted state. Work is shared across construction and access; every limit is unchanged.

City archives require mappo.assets/1 and mappo.functional-assets/1 under format2/Schema12. Unknown domains refuse before adoption. RFS-03 standalone exchange supports functional/mixed packs with the required functional domain; see Portable functional stamps below. Decorative-to-functional conversion and entrance selection are RFS-02.

## Entrance choice and functional lifecycle — RFS-02

asset-functionalize accepts exactly operation, definitionId, name, polygonIndex, edgeIndex and fraction. The source must be a decorative definition. Name is nonblank and at most256 characters; polygonIndex is an integer0..7, edgeIndex0..127 and fraction a finite number strictly between0 and1. Indices must identify an actual exterior source edge. Original creation authority and scope apply. Review creates one fresh functional definition with the same validated polygons/height and one local entrance interpolated on that edge. Exact consent/Apply, independent reconstruction, atomicity/history and existing work limits apply. Source and old copies are unchanged.

asset-detach also supports functional instances, removing assetDefinitionId, assetScale and assetFrontage while preserving complete function/access. building-height also supports independent functional buildings under original reshape authority; attached edits still refuse. Conversion does not replace existing definitions, convert old instances, copy permissions or establish a road connection until a new copy is placed. Functional standalone exchange remains RFS-03.

## Scaled stamp placement — API0.72.0

asset-instantiate accepts optional scale: a finite positive multiplier no greater than the existing coordinate bound100000; actual geometry must also satisfy every existing coordinate/edge/clearance limit. Omit it for the exact prior unit-size behavior. Local polygons and functional entrance points are materialized at that multiplier; height remains the template height. Non-unit copies retain assetDefinitionId plus assetScale, validated independently against the complete scaled template. Move/rotate retain scale; shape customization still requires explicit detach. Detach and definition removal preserve geometry/function/access and remove both asset reference metadata fields.

Scaled copies require mappo.asset-scale/1 in format2 city archives alongside assets and, when applicable, functional-assets domains. Unknown required features refuse in older readers. Schema12 and all existing work/search/history/archive/inventory/numerical limits stay unchanged. Preview keys/buttons do not run candidate search; clicking uses the ordinary atomic construction/access Review/Apply at the actual resized entrance.

## Per-copy functional frontage — API0.72.0

asset-instantiate accepts optional frontage:{polygonIndex,edgeIndex}, a closed record of integer indices bounded by existing polygon0..7 and vertex0..127 limits and checked against the actual template. Only functional definitions support this choice. The port keeps the definition's key/role and is materialized at the chosen exterior edge midpoint after scale. The original template's default port and every existing copy remain unchanged. The API still returns Review and requires exact consent/Apply; auto commit is the explicitly owner-requested mounted second-click workflow, not a public mutation shortcut.

New linked copies record assetFrontage and require mappo.asset-frontage/1 in city archives. Independent structure/geometry/relationship and actual-delta verification cover the complete scaled template, chosen wall, resulting port and destination access. Detach/definition removal drops the reference/scale/frontage metadata while preserving materialized geometry and valid function/access. Invalid/hostile/missing-edge, decorative-conversion, forged-port/metadata and unknown/missing-domain inputs refuse atomically. Every existing limit, schema and default request remains unchanged.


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

## RI-02 artwork alignment

`building-image-align` reviews `{operation,targetId,placement}`. Placement is a closed `{x,y,ux,uy,vx,vy,opacity,clip}` record: a building-local centre and full right/up artwork axes. Axes must form a nondegenerate frame; every component stays within the existing coordinate bound. Opacity is 0..1. Clipping uses the union of the physical polygon parts minus their holes. Appearance never changes picking, physics or access.

Attach/create additionally accept optional `placement`. The mounted importer supplies an explicit initial fit; existing RI-01 saves and requests without placement retain their earlier fit behavior. Whole-object transforms carry explicit artwork. Nonuniform scaling can create skew, which later artwork rotation/size controls preserve. Footprint vertex edits keep explicit artwork fixed. Image removal removes alignment too; city archives require `mappo.image-placement/1`. Image-bearing stamp capture stays gated to RI-03.

## RI-03 illustrated stamps and shared imagery

Image-bearing `asset-capture` converts the selected building's inline pixels into one immutable nonspatial `imageResource` entity and creates a stamp referencing it. Both effects and the source conversion are reviewed atomically under original authority. Capturing an already shared image reuses its resource. Each resource uses one ordinary allocated entity ID and the unchanged entity/pixel/archive/history allowances.

Buildings and definitions use `imageResourceId`; definitions also store exact `imagePlacement`. A building has either inline imagery or a shared reference. Physical shape, height, function and entrance are retained by capture; per-copy artwork remains independently editable. Placement scales artwork with the footprint and obtains fresh destination access for functional stamps. Source access relationships are never copied into a template.

`image-resource-retire` reviews `{operation,targetId}` and refuses any building/definition owner or protection. Removing a stamp detaches its copies while retaining their artwork; unused resource deletion is explicit. City Save/Open includes all resource bytes and references and requires `mappo.shared-imagery/1`. `world.getEntities('imageResource')` exposes resources read-only.

RI-04 supports portable illustrated stamp packs; ordinary image-free export is unchanged. No image data or permissions are silently omitted.

## RI-04 portable illustrated stamp packs

`world.exportAssetPack(definitionIds)` exports an individual stamp or mixed selection. Image-free packs retain their exact format1 representation. A selection containing artwork uses `{format:'mappo-asset-pack',formatVersion:2,requiredDomains,definitions,resources}`. Each resource is `{key,imagery}` with validated normalized RGBA8 chunks. Illustrated definitions add `imageKey` and exact `imagePlacement`. Shared images occur once per pack. All keys are pack-local tokens, never destination IDs.

Format2 domains are exactly `mappo.assets/1`, optional `mappo.functional-assets/1`, then `mappo.imagery/1`, `mappo.image-placement/1`, `mappo.shared-imagery/1`. Every resource must be referenced. Unknown/duplicate fields, missing resources, orphan resources, unsupported domains, malformed pixels, invalid geometry, excessive bytes/pixels/entities or work refuse before adoption. Metadata, source pose, permissions and relationships are not imported.

`asset-import` uses its existing closed text request. The ordinary Review allocates fresh definition and resource identities, validates the complete destination and applies everything atomically. Repeated imports create independent definitions/resources while retaining within-pack image sharing. Functional placement obtains fresh destination access using the existing frontage workflow. City Save/Open, Undo/Redo, resource ownership and deletion remain intact.

All existing archive, image, work, history and inventory bounds remain unchanged. RI-04 has focused exchange and adversarial coverage; the separate RI-05 campaign owns final cumulative image-bearing actual2K qualification.


## RP-01 Palette foundation

API0.72.0 exposes `world.getPaletteContract()`, `world.inspectStylePack({text})`, `world.inspectPaletteState({text})`, `world.resolvePaletteStyle({text,slot,point,targetId})` and `world.resolvePaletteJunction({text,junctionId})`. These inspect detached data only. Results are frozen and have no install/edit authority. Built-in fallback is represented by null binding/recipe. State resolution uses the current accepted physical context and a fresh6M meter; pack inspection uses2M. No Palette state can yet be stored in a city envelope, applied or rendered. RP-02 and subsequent batches introduce those capabilities separately.

See [the exact Palette data contract](../../reference/PALETTE_FORMAT.md). Existing illustrated packs and city formats remain unchanged.


## RCV-07 persistent visual distributions

`world.getScatterContract()` returns the read-only scatter1/envelope3 contract. `world.inspectScatter({sourceKey})` returns bounded admitted instances/summary and work without physical or edit authority.

RS-05 preserves the grid sampler and cell identifiers. The source's `algorithm` field in the saved city determines spacing and exclusions. Existing `grid-jitter-1` sources keep their original rules, including the historical bound for warped artwork. `grid-jitter-2` uses the full projected image. Both display the visible overhang. Inspection returns the placement radius.

Keep the algorithm on every existing key when submitting a complete state. Review and Apply assign `grid-jitter-2` to newly introduced keys, including new sources submitted with the original sampler name. An in-place algorithm switch or unknown name refuses. Read back the accepted state before the next edit. Settings-only preset 1 and theme 2 files keep the `grid-jitter-1` sampler field and contain no placements. Importing their settings creates new sources under the corrected rules. Older readers can reject a city containing a new source. Keep a separate copy for older builds.

`edit.previewScatter({text,expectedRevision})` reviews complete scatter-state JSON. `edit.previewScatterConversion({sourceKey,instanceId,definitionId,expectedRevision})` reviews one instance converted using an existing decorative stamp. Fields are exact; unknown/accessor fields refuse. Both use `edit.apply(reviewId,approvedIds)` or `edit.cancel(reviewId)`. Source-only edits have no physical effects and use an empty consent list. Conversion requires exactly listed physical effects and atomically suppresses the visual instance. Undo/Redo covers both halves. No clearance or reconstruction authority is inferred.

Single portable save: envelope3 adds scatter state/domain while Schema12/Palette1 remain unchanged. Existing current-schema envelope1/2 saves remain supported; older builds refuse3. See the ratified RCV-07 format proposal for exact source grammar, bounds, identity/hash vectors and refusals.

## Saved customization — RCV08B

`world.getCanvasAppearanceContract` returns canvas1/envelope4 bounds and the closed authoring schema. `world.inspectCanvasAppearance({text})` validates against the current physical/Palette/scatter context without mutation. `edit.previewCanvasAppearance({text,expectedRevision})` and `edit.preview({operation:"canvas-appearance-edit",text,expectedRevision})` share the same host. Use existing `edit.apply(reviewId,[])` or cancel. Empty state clears; absent fields inherit. See ../../plans/0.4x/royal-canvas-rcv08a-contract.md for exact fields, priorities, ownership and safe refusal semantics. No catalogue or matching support is added.


## Artwork catalogue — RCV08C

world.getArtworkCatalogueContract() returns the ratified closed catalogue1 authoring grammar and limits. world.inspectArtworkCatalogue({text}) is read-only contextual validation under6M. edit.previewArtworkCatalogue({text,expectedRevision}) and edit.preview({operation:'artwork-catalogue-edit',text,expectedRevision}) share the existing host. Apply using edit.apply(reviewId,[]), or Cancel using the existing API. Explicit nonempty catalogue state requires envelope5; clearing it recomputes envelopes1–4 from the remaining state. getSnapshot includes artwork only when present. Native-size, clipped building bindings do not mutate the accepted physical project. Existing attached artwork keeps priority. Reference cleanup, resource ownership, shared pixels and history remain metered; no matching, bulk imports or new pack format is exposed.


## RCV-08D automatic matching

`world.getArtworkMatchingContract()` returns matching1 and its closed authoring schema. `world.inspectArtworkMatching({text})` validates a detached policy without changing a pending review. `world.explainArtworkMatch({targetId})` reports the selected building’s actual source and fallback reason. `edit.previewArtworkMatching({text,expectedRevision})` and `edit.preview({operation:"artwork-matching-edit",text,expectedRevision})` share Review, `edit.apply(reviewId,[])`, Cancel and history.

Matching1 is saved as optional matching in envelope6 with mappo.canvas-matching/1, requiring the existing nonempty artwork catalogue. No matched images or per-building auto bindings are saved. Existing manual artwork wins; rectangle-only native-size matching uses stable seeded weighted choices. Inspect the contract for exact fit, priority, hash and unchanged work/resource rules. Earlier builds refuse6; clearing matching returns to otherwise necessary envelope5.


RCV-09C1 adds `world.getCanvasPresetUpdateContract`, `world.inspectCanvasPresetUpdate`, `edit.previewCanvasPresetUpdate` and `edit.previewCanvasPresetTracking`. One canvas-preset2 family can be tracked through envelope7/root presetUpdates; v1 presets remain untracked. Updates require the same lineage and a strictly newer revision. All choices are explicit per displayed union path. Local changes pin owned city defaults; Reset local restores selected owned base fields and unpins; Untrack preserves appearance. All edits use Review/Apply, exact empty physical consent and atomic history. Claimed source metadata is saved only for tracked v2 presets. See ../../plans/0.4x/royal-canvas-rcv09c1.md.


RCV-09C2 adds `world.getArtworkUpdateContract`, `world.inspectArtworkUpdate`, `edit.previewArtworkUpdate` and `edit.previewArtworkTracking`. One artwork-pack2 family uses compact baseline metadata, whole-entry pins/tombstones and explicit orphan cleanup. Envelope8/root artworkUpdates stores comparison state without historical pixels. Existing v1 packs and09C1 preset updates are unchanged. All edits use Review/Apply and exact empty physical consent.


RCV-09B2 adds world.getThemeContract(), world.inspectTheme({text}) and edit.previewThemeImport({text,selection,expectedRevision}), plus generic theme-import. Theme1 is a detached snapshot containing optional materials, appearance, artwork and matching templates. Explicit selection; rules skipped by default; fresh copies; one atomic Review/Apply and Undo. Existing local preset changes pin owned fields; artwork tracking is not adopted. No new city root/domain/envelope. See ../../reference/theme/1/schema.json and ../../plans/0.4x/royal-canvas-rcv09b2.md.

## Scatter presets (RCV-09B3)

`world.getScatterPresetContract()` returns the deeply frozen scatter-preset1 schema, temporary prop binding grammar and limits. `world.inspectScatterPreset({text})` validates the entire settings-only file under a fresh6M meter and returns file settings, metadata claims, unresolved slots, eligible existing decorative definitions and UTF8 file cost. It preserves accepted state, allocations, history, events and unrelated pending Review. Neither method stages or accepts an edit.

Use Visual detail → Vegetation and props to export a clean accepted source or import a preset, explicitly map every prop slot and Add as new draft source. Paint through the existing scatter tool and use `edit.previewScatter`/`edit.apply`; API edit inventory, scatter1, both trackers and envelopes1–8 are unchanged. No new generic operation, saved root, asset import, automatic binding or persistent preset family.


## RCV-09B4 theme2 scatter composition

`world.getThemeContract()` retains its original theme1 fields and adds `supportedFormatVersions:[1,2]` and `versions["2"]`. `world.inspectTheme({text})` accepts both versions without touching unrelated Review; v2 supplies `rows.scatter`, eligible definitions and `selection.scatter` defaulting to Skip.

`edit.previewThemeImport({text,selection,expectedRevision})` and generic `theme-import` retain their outer fields. A theme2 selection adds exactly one `{sourcePresetKey,mode,bindings}` row per profile. Mode is `skip` (bindings:[]) or `add-empty`; selected profiles require explicit scoped09B3 prop bindings. Four profiles/eight aggregate declared slots maximum; whole file validates even when skipped. Theme Apply accepts ordinary unpainted sources atomically with other selected parts; subsequent painting is a separate normal scatter edit. Existing-source replacement, prop payloads and combined tracking are absent. Complete census, archive/history and6M/2M/4M limits remain.

See [theme2 authoring schema](../../reference/theme/2/schema.json) and [the editor guide](../../guides/native-editor.md). Theme1 export remains the default without selected scatter sources. New profiles add no painted areas or instances. Frozen09B3 refuses detached theme2 files safely and opens their applied cities through unchanged envelopes1–8.

## RCV-09C3A — tracked theme-part update coordinator

`world.getThemeUpdateContract()` returns immutable update-bundle1 and exact selection schemas, tracked-only behavior and fixed bounds. `world.inspectThemeUpdate({text})` validates every incoming component under one6M meter, returns eligible material target lists and per-component comparison rows, and starts every component at Skip. It preserves a pending Review. `edit.previewThemeUpdate({text,selection,expectedRevision})` proposes one atomic update of existing tracked parts; generic `edit.preview` accepts the same fields with `operation:"theme-update-bundle"`. Apply uses exact[] physical effects and independent4M admission; Review has2M. The returned `themeUpdateImpact` names selected/skipped parts, native families/from/to revisions, local choices, pins/tombstones, cleanup, matching outcomes and combined costs.

The detached file has exactly format=mappo-theme-update-bundle,formatVersion=1,requiredDomains=[mappo.theme-update-bundle/1],name,metadata,materials,appearance,artwork. Materials contains up to4{key,pack} wrappers (64 recipes/32 resources aggregate), appearance is null or canvas-preset2, artwork is null or artwork-pack2 (32 entries/resources). Every child validates including skipped parts. No new saved wrapper/root/domain/envelope, install/adoption, matching or scatter update, combined untrack/reset or bundle export is provided. Wrapper metadata is file-only; component metadata persists according to its unchanged native contract.

Selection is exactly{materials,appearance,artwork}. Material rows are{sourceLibraryKey,mode,libraryKey,choices}, one per file wrapper. Skip requires null target/empty choices; update requires an explicitly chosen installed same-family strictly-older library and exactly one native{key,decision:keep|incoming} per comparison row (coordinator limit256). Appearance is{mode,choices}, using exact native{path,decision:keep-local|use-incoming} rows (50 maximum). Artwork is{mode,choices,cleanupResourceKeys}, using exact native{sourceEntryKey,decision} rows (64 maximum) and up to32 explicit eligible superseded-image cleanup keys. Every mode is skip/update. Absent/skipped parts require empty choices/cleanup. At least one part must be update. Changing a selection/file clears incompatible target/choice/cleanup state; stale/replaced cities refuse acceptance.

Palette Keep retains actual local customizations/required removed recipes under its original law; untouched base recipes can refresh. Appearance/artwork Keep preserves local/current values and native pin/tombstone behavior. Selected bases advance even with all visible local choices kept. Unselected parts remain exact. Existing matching rules can render differently after an artwork update even though their settings are unchanged. Undo/Redo and portable Save/Open include the ordinary changed sections and native trackers, not the detached wrapper. Schema12 and supported envelopes1–8 remain unchanged. See [bundle grammar](../../reference/theme-update-bundle/1/schema.json), [example](../../reference/theme-update-bundle/1/example.json) and [integration guidance](integration.md).
