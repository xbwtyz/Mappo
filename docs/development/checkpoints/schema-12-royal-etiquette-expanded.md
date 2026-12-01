# Royal Etiquette — Expanded editor roadmap

Owner approved expansion following RE-7F3 qualification, and explicitly added structured diagnostics. This supersedes the earlier remaining RE-8–10 scheduling, not the established transaction, schema, authority or qualification rules. Road Dominion remains paused. Each operation is subject to exact-head evidence and owner continuation. No older-schema migration.

| Operation | Scope |
| --- | --- |
| RE-7G | Royal Procession Tournament: group translation only; freeze nested cohorts before execution and compare unassisted, preservation and opt-in clearance. All trial actions through public API, including world setup, preview, explicit Apply, history and outcome collection; verify public API/host parity and expected refusal checks; no rotation, scaling or reconstruction in this tournament. |
| RE-8 | Structured refusal diagnostics and visual error reporting, including API-visible errors, implicated geometry, protection, access, demolition and camera focus. |
| RE-9 | Individual and group rotation. |
| RE-10 | Individual resizing and group scaling, including distinct object-size and spacing-only modes. |
| RE-11 | Transform handles, numeric input, selectable/custom pivots and explicit polygon front-edge selection. |
| RE-12 | Vertex and interior control-point manipulation, including front-edge continuity and invalidation. |
| RS-A | Royal Safety Net: Royal Safeguards — shared exception boundaries, commit/presentation separation and revision-bound references. |
| RS-B | Royal Safety Net: Royal Intelligence — bounded diagnostic journal, exportable reports, precise geometry evidence and local crash recovery. |
| RS-C | Royal Safety Net: Royal Calamity Trials — fault injection, malformed inputs, recovery and performance qualification. |
| RE-13 | Intelligent geometry snapping. |
| RE-14 | Copy, paste, duplicate and mirror, including fresh identities, front-edge orientation and safe relationship reconstruction. |
| RE-15 | Alignment and distribution. |
| RE-16 | Advanced selection, saved groups, selection filters and layer visibility. |
| RE-17 | Context menus and camera focus. |
| RE-18 | Measurement tools. |
| RE-19 | Configurable controls and persistent preferences. |
| RE-20 | Comprehensive editor qualification. |

## Cross-cutting structured diagnostics (approved)

Define one versioned machine-readable error contract in RE-8. Stable error code, category, readable message, bounded affected record IDs and recoverability classification; optional validated geometry references and work/budget evidence when available. Distinguish invalid input, unsupported capability, geometry, relationship/access, authority, resource exhaustion, stale review/consent and internal verification defects. Do not infer a conflicting entity ID or actionable geometry from an unstructured message. Preserve errors as errors rather than converting internal faults into ordinary recovery refusals. Keep existing readable messages where practical. Public API consumers must not need to parse prose; use a typed error with stable fields or a documented structured result consistently. Test machine-readable outcomes, visual presentation and API/editor parity. Every future editing capability must use the shared diagnostic contract and expose corresponding versioned API requests where applicable, not duplicate recovery engines.

## Public commitment and API-driven tournament (owner authorized)

Owner explicitly authorized programmatic commitment before the tournament and directed that the entire tournament use API calls. RE-7F4A adds API 0.5.0 reviewed Apply, cancellation and history operations. Opaque single-use review identity bound to accepted session/revision and exact reviewed effects, explicit caller acceptance of exact affected records (including lifecycle effects), cold host replay and independent verification, unchanged bytes/effect parity and shared Review/Apply budgets, one history entry and worldChanged notice, stale/canceled/replayed token rejection. Trusted same-page integration callers may approve exact reviews; no executable mod loader or permission escalation. RE-7F4B prepares public world generation/reset, direct-only group comparison and API outcome/work instrumentation needed to run the tournament entirely through the facade. Keep routine UI and existing API operations compatible. No direct-engine tournament submissions, simulated UI clicks, or per-root budget refill; use public API to generate/read/preview/apply/undo and collect refusals. Preserve independent transaction checks and existing engine tests. RE-7G cohort design and launch follow qualification of the API lifecycle.

## Shared engineering rules

All future tools use one transaction/authority/recovery/history framework, with operation-specific geometry semantics and independent delta verification. No per-root treasury refill. New public features require capability discovery and documented contracts. Prefer focused CI and browser qualification for routine changes; dedicated nested tournaments for substantial capability measurement. No production merge, release or Pages without authorization.


## Polygon front selection — owner requirement

Owner requested the ability to decide which polygon side is the front. Schedule the selection control with RE-11 and carry its geometry semantics into RE-12 and RE-14. This is a roadmap addition. Implementation and native representation are future work.

Design defaults for implementation planning follow. The user selects a supported polygon edge and marks it as the front. Show the chosen edge and outward facing direction. Keep the designation attached to the object through movement, rotation, resizing, save/load and undo/redo. Owner clarification (supersedes the earlier independent-front interpretation): frontage is the side where the access road connects. Selecting another front edge MUST relocate the functional entrance onto that edge and repair its access route in the same reviewed atomic operation. Never silently choose a different edge or commit a frontage without valid access. Prefer the least bends needed, with straight, one-bend and two-bend bounded candidates, retaining existing full-width outward departure and collision validation. Initial scope: access-required buildings with one unambiguous named entrance and exclusive connected route. Decorative buildings, parcels without an entrance, shared or multi-entrance frontage are not implicitly admitted. Prefer deriving the front from the existing named entrance on a unique exterior edge rather than adding duplicate persistent metadata; preserve entrance key and relationship identity. Final entrance positioning policy and any new persistent representation require explicit design admission.

RE-12 must define continuity when a chosen edge is split, merged, reshaped or removed. Preserve a uniquely traceable continuing edge. Require an explicit replacement when the edit leaves no unambiguous front. RE-14 must transform the front designation with copy/mirror geometry, maintaining valid references and outward orientation. Expose front selection through capability-discovered public API operations and independently verify changes. Final representation, supported polygon families, multiple-front policy and doorway placement controls belong to the RE-11 design pass. Existing entrance ports remain authoritative actual service locations; any derived front indicator must agree with them.

## Royal Safety Net — owner approved 2026-12-01

Execute RS-A, RS-B and RS-C immediately after RE-12H qualification and before RE-13. The owner approved consolidating the eight error-handling improvements into three bounded batches. See [the Royal Safety Net plan](schema-12-royal-safety-net.md) for admission criteria, privacy and recovery safeguards, and evidence requirements. No rewrite of existing transaction verification, schema migration, budget increase, or routine Grand Tournament. G2/H must already invalidate mounted vertex selection on accepted revision/session or topology changes; do not defer that basic editor safety to RS-A.

## RE-13 — geometry snapping bounded implementation
RE-13A: optional render-only vertex/midpoint/edge attraction in object and control-point/edge drags. Screen-pixel tolerance 2–32, default off, explicit geometry mode, geometry wins near target over grid for object drags; axis locks preserved, deterministic candidate priority/distance/tie ordering, exclude moving records, one inventory per gesture, bounded viewport candidate count (2048, disable if exceeded). Actual submitted millimetre displacement follows the snapped preview; existing reviewed transaction remains sole authority, no implied connection or valid overlap. RE-13B: mounted cross-browser qualification and refinement, including candidate feedback, exact submitted displacement and review cancellation; evaluate alignment/angle snapping separately before completion, not speculative solver. No persistent schema or API change. RE-14 after qualification.

### RE-13AE1 — point capture priority
Exact RE-13A 955a339fe66e45d048e888e94a798f2f87b7bb57: Scout 46758347045 failed in shard 2 job 143040266225 on expected vertex vs actual edge; Native Preview 46758347094 passed (139s), Draft 46758356645 passed (14s). Edge projection systematically defeats nearby point targets when pure nearest distance is used. In combined mode, vertices/midpoints within half the configured screen radius receive priority over edge projection; outside that inner zone use nearest distance. Within tier use distance, kind (vertex before midpoint before edge on exact tie), stable record/feature key. Explicit points-only and edges-only modes unaffected. Added tests for inner/outer capture, midpoint, explicit modes, radius and reversed inventory. This is a deliberate UX refinement, not relaxed geometry validation; no schema/API/budget/CI change. Exact-head Scout/Preview/Draft required before RE-13B.

### RE-13AE1 qualification and RE-13B world-space snapping
Exact dddeb9627519f7df5e2d19fbde81769479f41218 passed isolated Scout 46759167075 (120s, 56 files, 18/18), Native Preview 46759167028 (157s), Draft CI 46759179145 (12s), artifact 15545643485. Owner asked why pixels rather than meters and approved world-space conversion. RE-13B supersedes RE-13A screen-based attraction: .001–100 m, default 1 m, optional 0 (off) or 2–256 px cap only reduces eligibility to min(meters, pixels/zoom). Point priority is half configured meter radius after eligibility filtering; zoom never increases the meter ceiling. Default geometry snap off. Retain 2048 candidate cap, deterministic ranking, actual submitted mm delta, no solver on move, no schema/API/budget changes. Unit tests fixed distance across zoom .1–1000, cap and priority, invalid input. Mounted test selects verified nearby parcel vertex target, checks live feedback, cancel at fit zoom, commit and undo at reduced zoom. Browser proof pending. Angle/parallel alignment snapping is not included in this batch; evaluate as a bounded refinement before moving to RE-14. Exact-head Scout/Preview/Draft required.
