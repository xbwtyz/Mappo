# Schema 12 — Architectural Constitution (working decision record)

**Date:** 2026-11-29  
**Status:** Design convention in progress; documentation only.  
**Scope:** Mappo 0.4.0 planning (proposed milestone), separate from the ongoing 0.3.0/ARES implementation and Schema 11.  
**Authority:** Owner's explicit design ballots in the Schema 12 discussion. This record does not authorize implementation, schema migration, CI changes, merging, releases, or deployment. Existing repository contracts remain effective until separately approved changes are implemented. The documentation branch is isolated from active ARES work.

## 1. Foundational direction

The owner selected **Route B — Architectural Foundation** and explicitly approved **world-centric architecture**. A project represents one expandable world with independent physical and conceptual entities, potentially containing multiple settlements. Retain a city-centered initial UI as a proposed UX direction, not a separately ratified decision. Design common persistent identity, geometry, relationships and permission contracts; preserve a single authoritative accepted world and nondestructive, independently validated atomic edits. Support future engines without speculative implementation. Schema 11 migration compatibility is a stated planning requirement for this transition, subject to a concrete migration plan and separate implementation approval; this is not a blanket obligation to support every historical schema.

Proposed target: 0.4.0 after 0.3.0 qualification. No dates or performance improvements are promised. Reuse existing working code and qualification evidence after auditing the actual implementation baseline, including ARES once its work is complete. Do not infer current repository state from historical discussion.

## 2. Constitutional safeguards — all five ratified YES

| ID | Decision | Binding design intent |
|---|---|---|
| AC01 | Three-tier implementation classification | A: implement and actively utilize; B: implement a minimal working demonstration; C: accommodate and defer without speculative implementation. |
| AC02 | Mandatory working proof of architecture | Foundational implemented capabilities require a real workload or executable reference demonstration; paper designs alone do not qualify. Deferred C capabilities do not require speculative prototypes. |
| AC03 | Prohibit unnecessary speculative infrastructure | Introduce only justified infrastructure; prefer existing working mechanisms and measured needs. |
| AC04 | Separate persistent schema from runtime architecture | Persist authoritative world data, not replaceable indexes, caches, scheduling, worker state, derived LOD or ordinary diagnostics. |
| AC05 | Permit future incremental schema evolution | Allow justified later migrations rather than forcing every anticipated feature into Schema 12. |

Level A is intended for production use in the proposed release; Level B is a bounded demonstration, not automatic production rollout; Level C is compatibility of direction only. Earlier broad proposals must be interpreted under these safeguards. Specific implementation algorithms, numeric limits and scope classifications not ratified in a ballot remain proposals.

## 3. Chapter I — World hierarchy and entity ownership

All six decisions ratified YES. Implementation classifications for this chapter were not individually balloted; finalize them under AC01–AC05 before implementation.

| ID | Approved decision | Design intent |
|---|---|---|
| D01 | One world per project | One coherent spatial environment; multiple settlements can belong to it. Separate projects for disconnected worlds. |
| D02 | Allow independent entities | No mandatory organizational parent; applicable physical and functional constraints still apply. |
| D03 | Allow overlapping conceptual regions | Organizational layers may overlap; individual region types may enforce appropriate exclusivity. |
| D04 | Single primary administrative owner | At most one primary owner, including the possibility of no owner, with multiple secondary memberships or associations. |
| D05 | Preserve contents on container deletion | Removing conceptual containers preserves physical contents by default; explicit cascading demolition remains separately authorized and validated. |
| D06 | Independent dynamic settlement boundaries | Settlement boundaries can change independently of roads, walls and buildings. |

Suggested proofs (not additional votes): independent rural building, overlapping regions, multiple settlements with cross-settlement road, and conceptual boundary removal without unintended demolition.

## 4. Chapter II — Coordinate systems, units and scale

All seven decisions ratified YES. Implementation classifications for this chapter were not individually balloted; finalize them under AC01–AC05 before implementation.

| ID | Approved decision | Design intent |
|---|---|---|
| D07 | Use meters as canonical measurement unit | Stable physical dimensions independent of rendering and zoom; other display units may be offered. |
| D08 | Expand beyond original world dimensions | Expand without rescaling existing coordinates; practical numerical and resource limits remain. |
| D09 | Establish native XYZ world coordinates | X/Y horizontal, Z vertical; planar content can remain at Z=0. |
| D10 | Support local computational coordinate frames | Stable authoritative global coordinates with reliable local transforms for processing. |
| D11 | Permit continuous floating-point coordinates | Avoid mandatory fixed-grid rounding; establish a centralized precision, robust predicate and serialization contract. |
| D12 | Retain planar Cartesian world geometry | No native planetary curvature requirement. |
| D13 | Share authoritative geometry across editing scales | Zoom and derived representations do not alter the underlying world. |

Suggested proofs (not additional votes): save/load physical dimensions, world expansion preserving coordinates, local/global round-trip, and the bounded vertical demonstration in D32. Handedness, origin, scale migration, numerical tolerances, and practical extent limits require explicit technical specification.

## 5. Chapter III — Revised spatial partitioning and computational efficiency

All ten **revised** decisions ratified YES after AC01–AC05. These supersede the earlier unratified Chapter III proposals. Predominantly runtime contracts, not mandatory serialized fields.

| ID | Approved decision | Level | Scope and working proof |
|---|---|---|---|
| D14 | Spatial partitioning | A | Local processing with no physical chunk boundary restrictions; road edit avoids unrelated spatial work. No massive storage system required. |
| D15 | Benchmark and demonstrate adaptive indexing | B | Replaceable indexing approach; benchmark dense/sparse query, construction, update and memory costs; production adoption only if justified. |
| D16 | Incremental dependency-driven computation | A | Track affected entities, including cross-region dependencies; compare incremental and full validation results while reducing unnecessary work. |
| D17 | Universal shared computational treasury | A | One coordinated transaction allowance, with sufficient validation resources; prevent reset, duplication or overrun across chained/parallel engines. Track work, time and memory separately. |
| D18 | Demonstrate parallel engine execution | B | Real recovery workload using workers; compare elapsed time, memory, responsiveness and deterministic results; no elaborate scheduler without evidence. |
| D19 | Shared dependency-aware caching | A | Reuse compatible verified results with shared identity/invalidation contracts and managed memory; prove stale results cannot authorize invalid geometry. |
| D20 | Accommodate but defer world streaming | C | Stable identity and local-processing architecture must not preclude later lazy loading; no streaming engine, asynchronous chunk persistence or unloading mechanism required now. |
| D21 | Demonstrate derived levels of detail | B | Minimal simplified rendering on existing city geometry; optional coarse search where useful; authoritative geometry unchanged and final validation not weakened. |
| D22 | Implement cancellation; defer resumption | A + C | Safe cancellation and meaningful progress now; checkpointing/resumption deferred. Verify interruption cannot mutate the accepted world. |
| D23 | Mandatory computational instrumentation | A | Standard work units, elapsed time, cache effectiveness, rejection reasons, recovery outcome, affected entity count and memory where measurable; comparable benchmark reports with configurable detail. |

## 6. Chapter IV — Universal geometry representation

All eleven decisions ratified YES under AC01–AC05.

| ID | Approved decision | Level | Scope and working proof |
|---|---|---|---|
| D24 | Shared geometry vocabulary | A | Common typed primitives and validation shared across roads, land, buildings and districts; retain appropriate entity-specific geometry. Native parametric curves separately scoped by D29. |
| D25 | Irregular and concave polygons | A | No universal rectangular/four-corner envelope or straight-frontage requirement; generate, edit, serialize and reconcile valid irregular land. |
| D26 | First-class holes and multi-part geometry | A | Preserve migrated courtyard buildings and support disconnected conceptual regions without identity loss; entity-specific validity remains. |
| D27 | Independent virtual boundaries and physical attachments | A | Land boundaries can exist without physical road closure, with explicit optional attachments; remove a road while preserving valid land and independently reconcile required access. |
| D28 | Demonstrate optional shared boundaries | B | Move a shared edge between two properties with coordinated geometry, permissions, validation and undo; no mandatory universal topology graph. |
| D29 | Demonstrate native parametric curves | B | Create, edit, serialize and reliably approximate at least one curved road or environmental path for validation; defer universal spline editor and advanced curve generation. |
| D30 | Separate defining geometry from physical footprints | A | Path plus width/occupation semantics; modify road path or width and correctly update derived footprint, collision checks and affected dependencies without contradictory authoritative data. |
| D31 | Local geometry and independent object transforms | A | Reusable shapes with independent transforms; repeated movement/rotation and restoration should not cause unacceptable distortion. World-coordinate geometry remains appropriate for some entities. |
| D32 | Demonstrate vertical occupation; defer advanced meshes | B + C | Basic 2.5D footprints, elevation, height and clearance; two horizontally crossing roads can be vertically separated without false junction/collision. Arbitrary 3D solids and mesh processing deferred. |
| D33 | Centralized validation and authorized geometric repair | A | Distinguish geometric, entity and world validity; safe normalization only, explicit authorization for meaningful repair; consistent rejection of invalid geometry, preserve protected objects. |
| D34 | Entity-specific spatial constraints | A | Allow legitimate conceptual overlaps, independent land and open road networks while rejecting genuine physical/relational violations. No blanket relaxation of integrity. |

## 7. Chapter V — Entity identity and lifecycle management (PENDING)

The following were presented in the discussion but **have not been ratified**. Levels are proposals only. Do not count these as owner-approved decisions.

| ID | Pending decision | Proposed level |
|---|---|---|
| D35 | Permanent world-wide unique entity identities | A |
| D36 | Distinguish modification from demolition and replacement | A |
| D37 | Explicit splitting and merging lifecycle policies | A |
| D38 | Lightweight provenance independent of permissions | A |
| D39 | Structural composition separate from organizational grouping | A |
| D40 | Demonstrate reusable asset definitions and instances | B |
| D41 | Demonstrate independent asset customization | B |
| D42 | Isolate provisional entities within detached transactions | A |
| D43 | Bounded retirement history; defer permanent historical simulation | A + C |
| D44 | Deterministic and collision-safe identity allocation | A |

## 8. Convention status and continuation

**Ratified ballot decisions: 39 (D01–D34 and AC01–AC05), all YES.** Route B and world-centric direction were separately agreed in conversation and are not included in this count. Four of ten chapters complete; Chapter V awaiting vote.

Remaining chapters:
- V — Entity identity and lifecycle management (ballot pending).
- VI — Relationship and dependency architecture.
- VII — Permissions, inheritance and overrides.
- VIII — Engine coordination and transaction management.
- IX — Save formats, migration and extensibility.
- X — Architectural acceptance criteria and qualification benchmarks.

Proposed qualification direction: audit the final Schema 11/ARES baseline, map existing contracts to ratified design, resolve conflicts with existing repository rules before code changes, reuse working implementations, qualify the migration and nondestructive editing against real workloads, and compare identical starting conditions and edit intentions using the existing 100-city corpus where valid. Measure success, resource cost and preservation; neither assume that all prior refusals require Schema 12 nor promise higher recovery rates. Preserve offline single-file distribution, deterministic build and generation, supported desktop browser behavior, exact-revision GitHub CI and separate review/merge/release gates.

**Next action:** obtain the Chapter V votes and continue the convention; update this isolated documentation record only when requested. No application changes authorized by this checkpoint.
