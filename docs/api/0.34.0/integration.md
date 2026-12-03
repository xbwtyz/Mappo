# Royal Workshop — integration and modding guide

API 0.34.0 / native Schema 12 / development app 0.4.0-dev.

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

Dynamic Crossroads DC-3A (development candidate): strict `road-reshape` may propose exact X/T construction at multiple sites on eligible unserved roads. Inspect all automated companion effects before Apply; no implicit proximity connection, dependent closure, or permissive access loss. The request shape remains unchanged; final version advancement follows DC-5.

DC-3B development candidate: coordinated `translate` for road/junction and `group-translate` with network-only roots may propose `dynamic-crossroads` after a direct geometric refusal. Direct-only and permissive access modes remain unchanged. Approve actual root and topology effects together; no demolition or implicit weld. Served roads require DC-4.

DC-4A development candidate: stationary served roads split by dynamic crossroads retain their physical access route; the original station selects a continuing fragment and the reviewed connection may rebind to that new road ID. Ambiguous cut proximity, protected rebinds, moved served providers and obstructed routes still refuse.

DC-4B development candidate: strict dynamic crossroads can preserve or reconstruct eligible exclusive automatic access on the original provider's continuing fragments and repair actual moving-road obstruction on stationary providers. Same-side only, no access identity retirement or new access allocation. Unsupported/protected routes refuse.
