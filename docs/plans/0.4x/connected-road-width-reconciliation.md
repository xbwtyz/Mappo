# Connected-road width reconciliation — Royal Highways continuation

**Status:** Planned, owner-directed documentation update (2026-12-02 Pacific). Early priority in post-Renaissance road development, subject to owner usability acceptance and existing development approval/qualification gates. No runtime changes or implementation authorization in this record. No new schema or legacy migration.

## Observed limitation

During the R9.1 hands-on inspection the owner reported a bent road attached to another road and an attempted width edit yielding:

> UNSUPPORTED_CAPABILITY — Native road edit: connected junction width reconciliation not yet supported

Verified at qualified source [29914353, world-road-edit.js, lines 335–365](https://github.com/xbwtyz/Mappo/blob/29914353954075dad31e562d75db0fd94c7bc55b/src/native/world-road-edit.js#L335-L365). `nwRoadWidthPlan` currently refuses if any other road shares the target's start or end junction, before its widening-specific corridor proximity checks. This blocks even reductions that would otherwise be valid. Existing road-width support is bounded to isolated endpoints and eligible dependent access reconstruction; [API 0.33.0 reference](../../api/0.33.0/reference.md) correctly documents this limit. Exact input archive, road IDs and requested width were not provided; the screenshot is a qualitative reproduction, not a measured fixture. No claim that the specific geometry must pass all future checks.

## Required behavior

- Independent absolute widths in metres on connected roads, both narrowing and widening, without forcing adjacent roads to adopt the edited width. Preserve centreline, road ID, junction IDs, topology and unaffected widths.
- Handle straight continuations, bends (including the reported bent-road fixture), degree-three T/Y junctions, and degree-four crossroads. Determine a bounded legitimate shared-junction contact region from intrinsic endpoint identities, local geometry and widths. Legitimate corridor contact at that junction is not a collision. Do not exempt entire incident roads: reject overlap outside the permitted local region, recontact, unconnected crossings, or other physical obstruction as applicable. Acute angles, short segments, unequal widths and near contacts require explicit verification. Define the junction/corridor rule before modifying the existing refusal.
- Reconcile impacted building access paths and road-station terminals on the edited road or affected junction vicinity. Prefer preserving valid stations/provider/side, then bounded valid reconstruction under existing access rules and authority. Preserve unrelated access; never silently delete or rebind protected records. Wider recovery or demolition remains a separate explicit reviewed capability, not implied by resizing.
- Keep the public `edit.preview({operation:'road-width',targetId,width})` request shape where sufficient; use actual verified host review and exact ordered effects, independent delta/relationship/geometry validation, atomic apply, cancel, undo/redo, archive round-trip. No implicit widening of neighbors, geometry repair by renderer, invented junction identity, speculative infrastructure or additional compute treasury. Preserve manual versus automated permissions and hard locks. Refusal retains accepted world/history and reports specific reason/record IDs.

## Bounded implementation sequence (proposed)

1. **CW-1 — Contact contract and fixtures:** establish junction-local occupancy rules and conservative limits; reproduce connected bend, unequal widths, acute angles, short segments and actual non-junction collisions. Confirm existing geometry/authority and access assumptions. Use shared predicates and existing metered validation; do not merely remove the guard.
2. **CW-2 — Connected width transaction:** admit valid narrowing/widening for degree-two, T/Y and cross configurations under the contract, preserve identities and graph, independently verify exact delta, test collision and protection refusals.
3. **CW-3 — Dependent access reconciliation:** repair only eligible impacted access terminals using existing reconstruction machinery, verify unaffected records, exact effects and protected/unsupported refusals. Combine with CW-2 if a bounded verified implementation warrants it; no partial acceptance leaving invalid access.
4. **CW-4 — Mounted/API qualification:** same request through the Road shape width field and public facade, exact effects parity, review/Apply/Cancel, undo/redo, accepted archive round-trip and explicit refusals. Refresh API version/reference/manifest and compatibility record together if public capability semantics expand. Run isolated Scout and mounted offline Chromium/Firefox; no Grand tournament absent owner approval.

## Acceptance matrix (prospective, no results claimed)

| Fixture | Required result |
| --- | --- |
| Isolated road, valid width change | Existing behavior retained |
| Shared degree-two straight / bent road, unequal widths | Valid narrowing and widening accepted, other widths and IDs unchanged |
| T/Y and four-way cross, unequal widths | Legitimate junction overlap accepted within bounded contract |
| Acute angle / short segment / adjacent branch recontact | Accept only verified legal local contact; refuse actual overlap beyond permitted region |
| Unconnected road / building physical obstruction | Specific geometric refusal; no silent topology edits |
| Served road and affected access terminal | Preserve valid access or reconstruct eligible terminal; exact companion effects |
| Protected road, junction, access or relationship | Authority respected; no partial commit or implicit demolition |
| Invalid width, no-op, stale review, wrong consent | Specific refusal; accepted world/history unchanged |
| Cancel, apply, undo/redo, save/open | Exact accepted state and stable IDs; canonical archive checks |
| Mounted width control and API | Same intent and effects, no false claim of support for unqualified cases |

Record actual outcomes, work spent, refusals by reason, and browser evidence. The owner-reported shape must be included as a deterministic approximation and, if supplied later, exact archive regression. Existing standalone distribution and Schema 12 stay intact. This plan does not change the presently documented isolated-endpoint limitation.

 
## CW-1 — Junction-local corridor witness (candidate, qualification pending)

The general native geometry stage currently validates road-to-road centreline intersections, not general physical road-to-road clearance. Existing width widening additionally checks combined half-width proximity, but rejects connected roads before that check. CW-1 deliberately introduces a reusable **detached pair predicate** in `world-geometry.js` without changing either active admission path. It does not retrospectively invalidate existing accepted Schema 12 worlds.

### Bounded contract

- Inputs are distinct, structurally and centreline-validated road records plus their authoritative junction lookup; the caller owns the shared meter. Compute the combined represented half-width exactly as the existing width planner. Use existing exact dyadic segment and point-to-segment predicates; broad phase is rejection-of-work only, not an authorization.
- A contact exception requires a centreline endpoint touch, the same intrinsic endpoint junction ID, and identical represented endpoint coordinates. It is confined to that pair of terminal segments. Centreline overlap and crossings are never a junction exception.
- Both non-shared segment vertices must lie strictly outside the other segment's combined-radius neighbourhood. Distance-to-segment is convex along a straight segment: the near set is an interval beginning at the shared endpoint and ending before the next vertex. This proves a bounded single contact interval on each segment. The witness scales with widths and local angle, requires no arbitrary world-space junction radius, and cannot authorize overlap along an entire long branch.
- Every other segment pair must have strictly separated closed corridors; tangency is treated as contact, as in the existing width guard. Recontact after a bend, false shared identities and unrelated intersections refuse. Bounding boxes conservatively skip separated pairs.
- A very short first segment, a very acute angle or tightly clustered bends may lack this sufficient witness even if a more expressive junction model could admit the geometry. Refuse conservatively rather than extend the exception across vertices. This is a deliberate first-contract limitation, not a proof that every refused configuration is geometrically impossible. Revisit only with concrete use cases and a verified replacement.
- Pair-level checks use existing meter spending, no independent budget, search, persistent junction polygons, cache or schema change. CW-2 must scope checks to the edited road and independently verify candidate effects; do not use this predicate as an unconditional archive-admission rule without separate review. Building clearance, authority and access requirements remain independently mandatory.

The existing geometry test inventory gains deterministic straight, bent (including a qualitative approximation of the owner report), unequal-width T/Y/X, acute (pass and refusal), short-segment, recontact, false endpoint, crossing, parallel touch, near clearance, ordering, no-mutation and exact-meter witnesses. The existing connected-width refusal remains tested until CW-2 changes the operation. CW-1 introduces no user-facing or public API change; no browser editing capability is claimed. Routine native Scout, including offline browsers and existing inventory, is the qualification route; no Full/Grand marker.

CW-2 may use the same witness for the candidate edited road versus neighbours, retaining the existing widening policy for unrelated roads and explicitly deciding how narrowing treats pre-existing corridor conflicts. Do not extend acceptance to any invalid dependent state; CW-3 may be combined if bounded. CW-4 remains responsible for mounted width-control and public API qualification. No changes to the strict connectivity default, allocation, authority, schema, treasury or existing test assertions.

## CW-2 — Connected width transaction candidate (qualification pending)

CW-1 exact head d7e07ec10e1e0a8c21a401e779bae320cf9ce7f0 qualified: [19/19 native Scout](https://github.com/xbwtyz/Mappo/actions/runs/47059063395), Sentinel 47059063422 and draft CI 47059076708 passed. CW-2 replaces the blanket incident-road refusal with the shared CW-1 witness evaluated against candidate width in both directions; independent delta verification rederives the plan from accepted records and intent. Existing unrelated-road widening clearance and monotone narrowing policy remain unchanged (narrowing does not introduce new unrelated corridor overlap; no retroactive admission rule). Existing strict relationship and geometry validation applies to the entire candidate. Width repair already adjusts eligible same-provider access terminals, including connected-road consumers; no permissive flag, allocation or demolition. Neighbour-provider obstruction may still refuse until CW-3. Added connected bend/T/Y/X, exact effects, forged delta, undo/redo, archive, acute and recontact refusal tests; expanded public served width witness to connected and isolated straight/bent roads. Current unreleased 0.33.0 docs/manifest reflect candidate semantics; final API version/compatibility and mounted operation qualification remain CW-4. No Full/Grand, new budget or schema. The old blanket-refusal test is replaced by positive exact-delta/history checks while collision and protection negatives remain.

## CW-3 — Obstructed access reconciliation candidate

CW-2 exact head b8ccd91170ff2a981133e8109d4f3fb75bfca268 passed [19/19 Scout](https://github.com/xbwtyz/Mappo/actions/runs/47059809353), Sentinel 47059809339 and draft CI 47059825430. CW-3 extends the existing width-dependent repair only for widening: scan actual access paths with existing connection rows; test exact combined-radius contact against the widened road, excluding its own terminal consumers already handled by width repair. Only hit paths enter the same existing bounded frontage sampler; keep original provider and side, path/binding/connection IDs and allocation. Preserve unrelated paths, no retirement, no new search family, no change to strict policy. Same existing authority checks apply to the real provider and binding/connection/path; independent width verification rederives exact companion deltas and full relationship admission. No repair of unbound, shared, authored or unsupported routes; final validation refuses any remaining collision. No global route optimization or permissive loss. Positive detached/public exact-delta and history/archive witnesses plus protected/authored negatives added. Qualitative deterministic obstruction fixture, not a user save. Final API increment and mounted witness CW-4. Pending routine exact-head Scout.

## CW-4 — Royal Highway Inspection candidate

CW-3 exact head 8859e7b26ad8d6da3cbc7f5031554f4eb04ffc86 passed [19/19 native Scout](https://github.com/xbwtyz/Mappo/actions/runs/47060572302), Sentinel 47060572395 and draft CI 47060586553. CW-4 advances public development API to 0.34.0; preserve prior version directories, synchronize current README/reference/manifest/tutorial/integration/changelog, runtime identity and test consumers. No public request shape or inventory change. Adds actual compact mounted served bent connected road width review/cancel/API parity, keyboard Apply, unaffected record and station preservation, narrowing, undo/redo, archive and protected-route refusal in both offline Scout browsers. Existing CW-3 public/engine obstruction regression remains; mounted other-provider obstruction is not separately exercised in this slice. No Full/Grand, no local CI, no schema/budget changes. Campaign closure pending exact-head qualification and owner hands-on review; Dynamic Crossroads scope approval remains separate.

## CW-4 qualification closure

Exact 3d628ada9f3deff089bff881b3e6a7ff898821e7 [Native Qualification](https://github.com/xbwtyz/Mappo/actions/runs/47061083346) 19/19 including both mounted browsers, Sentinel 47061083362 and draft CI 47061098075 passed. [Playable API 0.34.0](https://github.com/xbwtyz/Mappo/actions/runs/47061083346/artifacts/15697157865). Owner all green. CW-1 through CW-4 automated-qualified; no full release or user-save-specific acceptance claim. Continue [Dynamic Crossroads](dynamic-crossroads.md) under separately approved bounded scope.
