# Schema 12 — Architectural Constitution (working decision record)

> **Open Kingdom — owner-approved API/moddability direction (2026-11-30):** Read [the Open Kingdom charter](checkpoints/schema-12-open-kingdom.md). Establish versioned public interfaces alongside native development, preserve one host and offline modular distribution, and pursue bounded declarative extension/generator/asset contracts. Arbitrary executable plugins remain excluded under D90 pending a separate explicit constitutional decision. No schema change or release authorization.

> **Royal Simplification — authorized focused technical correction (2026-11-29):** Read [the corrective amendment](checkpoints/schema-12-royal-simplification.md) with Genesis before native implementation. It refines eight technical defaults/acceptance checks within the existing constitutional decisions, including controlled generated clearance, actual interaction rules, scoped intrinsic effects and verified evidence reuse. No constitutional decision numbering or mandatory integrity/CI/approval gate is changed. No legacy-save migration; implementation separately gated.

**Date:** 2026-11-29  
**Status:** Design convention complete under delegated defaults; documentation only.  
**Scope:** Mappo 0.4.0 planning (proposed milestone), separate from the ongoing 0.3.0/ARES implementation and Schema 11.  
**Authority:** Owner's explicit design ballots through D83 and AC01–AC05; subsequent recommended design defaults delegated to the assistant in the same discussion. This record does not authorize implementation, schema migration, CI changes, merging, releases, or deployment. Existing repository contracts remain effective until separately approved changes are implemented. The documentation branch is isolated from active ARES work.

## Owner directive — legacy saves excluded (2026-11-29)

**At no time during Schema 12 development shall compatibility with or migration of Schema 11 or older saves be a concern.** This explicit owner directive supersedes all earlier migration requirements, proposed migration milestones, fixture conversion, legacy compatibility design constraints and migration-related qualification gates. Do not plan, implement, test, or optimize legacy-save migration in this development cycle. Start with native Schema 12 worlds and fixtures; legacy saves are unsupported by Schema 12, with clear safe rejection and no modification of their bytes. Any future legacy conversion would require a separate explicit owner decision, outside this scope; it is not a promised deliverable. This does not remove native Schema 12 save/load, recovery, identity/preservation, safety, versioning, or performance requirements. Schema 11/ARES source and research may still be reused as a code/behavior reference, and historical tournament evidence may be retained and compared using native Schema 12 equivalents without converting old saves. No application or CI work is authorized here.

## 1. Foundational direction

The owner selected **Route B — Architectural Foundation** and explicitly approved **world-centric architecture**. A project represents one expandable world with independent physical and conceptual entities, potentially containing multiple settlements. Retain a city-centered initial UI as a proposed UX direction, not a separately ratified decision. Design common persistent identity, geometry, relationships and permission contracts; preserve a single authoritative accepted world and nondestructive, independently validated atomic edits. Support future engines without speculative implementation. Legacy save migration and compatibility are explicitly excluded for the entire Schema 12 development cycle per the owner directive above.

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

All six decisions ratified YES. Implementation classifications were not individually balloted; the delegated default classifications in section 13 now apply under AC01–AC05.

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

All seven decisions ratified YES. Implementation classifications were not individually balloted; the delegated default classifications in section 13 now apply under AC01–AC05.

| ID | Approved decision | Design intent |
|---|---|---|
| D07 | Use meters as canonical measurement unit | Stable physical dimensions independent of rendering and zoom; other display units may be offered. |
| D08 | Expand beyond original world dimensions | Expand without rescaling existing coordinates; practical numerical and resource limits remain. |
| D09 | Establish native XYZ world coordinates | X/Y horizontal, Z vertical; planar content can remain at Z=0. |
| D10 | Support local computational coordinate frames | Stable authoritative global coordinates with reliable local transforms for processing. |
| D11 | Permit continuous floating-point coordinates | Avoid mandatory fixed-grid rounding; establish a centralized precision, robust predicate and serialization contract. |
| D12 | Retain planar Cartesian world geometry | No native planetary curvature requirement. |
| D13 | Share authoritative geometry across editing scales | Zoom and derived representations do not alter the underlying world. |

Suggested proofs (not additional votes): save/load physical dimensions, world expansion preserving coordinates, local/global round-trip, and the bounded vertical demonstration in D32. Handedness, origin, coordinate scale, numerical tolerances, and practical extent limits require explicit technical specification.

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
| D26 | First-class holes and multi-part geometry | A | Support native courtyard buildings and support disconnected conceptual regions without identity loss; entity-specific validity remains. |
| D27 | Independent virtual boundaries and physical attachments | A | Land boundaries can exist without physical road closure, with explicit optional attachments; remove a road while preserving valid land and independently reconcile required access. |
| D28 | Demonstrate optional shared boundaries | B | Move a shared edge between two properties with coordinated geometry, permissions, validation and undo; no mandatory universal topology graph. |
| D29 | Demonstrate native parametric curves | B | Create, edit, serialize and reliably approximate at least one curved road or environmental path for validation; defer universal spline editor and advanced curve generation. |
| D30 | Separate defining geometry from physical footprints | A | Path plus width/occupation semantics; modify road path or width and correctly update derived footprint, collision checks and affected dependencies without contradictory authoritative data. |
| D31 | Local geometry and independent object transforms | A | Reusable shapes with independent transforms; repeated movement/rotation and restoration should not cause unacceptable distortion. World-coordinate geometry remains appropriate for some entities. |
| D32 | Demonstrate vertical occupation; defer advanced meshes | B + C | Basic 2.5D footprints, elevation, height and clearance; two horizontally crossing roads can be vertically separated without false junction/collision. Arbitrary 3D solids and mesh processing deferred. |
| D33 | Centralized validation and authorized geometric repair | A | Distinguish geometric, entity and world validity; safe normalization only, explicit authorization for meaningful repair; consistent rejection of invalid geometry, preserve protected objects. |
| D34 | Entity-specific spatial constraints | A | Allow legitimate conceptual overlaps, independent land and open road networks while rejecting genuine physical/relational violations. No blanket relaxation of integrity. |

## 7. Chapter V — Entity identity and lifecycle management

All ten decisions explicitly ratified YES under AC01–AC05.

| ID | Approved decision | Level | Scope and working proof |
|---|---|---|---|
| D35 | Permanent world-wide unique entity identities | A | Stable IDs independent of location, geometry, name and membership; move and reload a building without identity or relationship loss. Never reassign an ID to an unrelated entity; undo restores the original ID. |
| D36 | Distinguish modification from demolition and replacement | A | Adaptation preserves identity; genuine replacement receives a new ID and reconciled relationships. Report modifications and demolition separately and prevent protection bypass. |
| D37 | Explicit splitting and merging lifecycle policies | A | Define surviving/retired IDs and relationship transfers per operation; distinguish control-point insertion from genuine subdivision. Split a populated property and undo without identity loss. |
| D38 | Lightweight provenance independent of permissions | A | Record generated, authored, imported, duplicated, reconstructed and migrated origins as applicable; protect generated or explicitly permit imported content independent of origin. |
| D39 | Structural composition separate from organizational grouping | A | Preserve existing multipart/hierarchical structures; verify whole-object transforms, component edits and authorized dependent removal. |
| D40 | Demonstrate reusable asset definitions and instances | B | Several independently transformed and identified instances of one definition survive save/load; no marketplace or full editor. |
| D41 | Demonstrate independent asset customization | B | Detach or use simple copy-on-write; customizing one instance leaves others unchanged. Definition changes must not silently alter existing instances. |
| D42 | Isolate provisional entities within detached transactions | A | Keep candidates and pending removals outside authoritative data until validated commit; interrupt complex recovery without mutating accepted state. |
| D43 | Bounded retirement history; defer permanent historical simulation | A + C | Retired geometry not retained indefinitely in active world; retain what bounded undo/integrity require. Repeated reconstruction does not grow active historical records without bound. |
| D44 | Deterministic and collision-safe identity allocation | A | Same deterministic inputs produce equivalent ID relationships, independently of worker order; copies and replacements obtain new IDs. Preserve IDs across native Schema 12 edits and round trips. |

## 8. Chapter VI — Relationship and dependency architecture

All twelve decisions explicitly ratified YES.

| ID | Approved decision | Level | Scope and working proof |
|---|---|---|---|
| D45 | Common typed relationship contract | A | Shared access, membership, attachment, composition, connectivity, support and ownership semantics; verify road/land/building/district edits and round trips. |
| D46 | Mandatory, preferred and optional relationships | A | Optional membership loss does not invalidate entities; lost required access/support must reconcile. Preferences do not become hard requirements. |
| D47 | Alternative compatible functional providers | A | Distinguish required function from current provider; reconnect a building to a different valid road while preserving identity. Explicitly fixed providers remain protected. |
| D48 | Indirect physical access | A | Demonstrate valid route via path, alley or shared access without mandatory direct street frontage; independently validate access rights, connectivity and obstruction. |
| D49 | Entity-specific conditional relationship requirements | A | Limited typed conditions rather than general scripting; distinguish an access-required building from an intentionally isolated decorative structure. |
| D50 | Bounded dependency propagation | A | Evaluate direct and indirect changes, deduplicate work, expand scope when necessary under shared limits; avoid processing unrelated entities. |
| D51 | Relationship-specific cycle policies | A | Road/network cycles allowed; recursive ownership and composition rejected; traversal terminates. |
| D52 | Automatic coordinated relationship reconciliation | A | Repair, reassign, adapt or reconstruct as authorized; demonstrate multiple strategies in one transaction without budget resets. |
| D53 | Persist authoritative relationships; derive incidental relationships | A | Reconstruct spatial indexes from accepted geometry while preserving intentional associations; verify equivalent behavior after save/load. |
| D54 | Explicit relationship deletion and disconnection policies | A | Detach organizational memberships, resolve access loss, handle inseparable components or refuse when necessary; no indiscriminate cascading destruction. |
| D55 | Demonstrate bounded coordinated relationship alternatives | B | Demonstrate a case where joint access selection succeeds or costs less than sequential selection; bounded candidate combinations, reuse ARES search. |
| D56 | Relationship-specific protection and modification policies | A | Preserve deliberately protected connections while allowing compatible unrelated changes to endpoints. |

No universal graph database, arbitrary dependency scripting, unrestricted graph traversal, general-purpose solver or transportation simulation is required.

## 9. Chapter VII — Permissions, inheritance and overrides

All thirteen decisions explicitly ratified YES; one coherent Level A permission system, not thirteen subsystems.

| ID | Approved decision | Level | Scope and working proof |
|---|---|---|---|
| D57 | Granular operation-specific permissions | A | Distinguish move, rotate, resize, reshape, reconnect, demolition and applicable reconstruction operations; permitted repositioning must not violate prohibited changes. |
| D58 | Hierarchical permission scopes | A | World, region, settlement, district and entity policies; district policy changes affect only applicable entities. |
| D59 | Inherit, allow and deny permission states | A | Dynamic inheritance without duplicating defaults; changes preserve explicit overrides. |
| D60 | Deterministic precedence and explicit hard protections | A | More specific ordinary policies override broader defaults; equal-priority conflicts deny; hard protections require explicit protection changes. Test overlapping regions and landmark locks. Define scope resolution precisely before coding. |
| D61 | Separate manual and automated authority | A | Manual editing can remain available while automated adaptation is prohibited; both respect applicable hard locks and integrity. |
| D62 | Provenance-based but configurable permission defaults | A | Generated content flexible by default, authored/imported content conservatively preserved; origin is not permanent authority. Preserve protection intent across native Schema 12 transactions; actual destructive transactions still require applicable authorization. |
| D63 | Configurable recovery permission presets | A | Preservation, adaptive and reconstruction-style profiles configure the same permission resolver; exact names/default UX remain design details; no bypass of locks. |
| D64 | Demolition independent of mandatory reconstruction | A | Eligible demolition can leave valid open land or a different arrangement; prove road movement succeeds when replacement cannot fit, without violating mandatory requirements. |
| D65 | Temporary transaction-scoped permissions | A | Explicit scope/actions; expire on commit/cancel without changing persistent policy or bypassing hard locks. |
| D66 | Explicit lifecycle permission inheritance | A | Preserve/reconcile protections through transformations, split, merge, duplicate, replacement and undo; no indirect bypass. |
| D67 | Combined entity, component and relationship permissions | A | Evaluate affected dependencies, not only selected entity; preserve protected wing/access while modifying eligible geometry. |
| D68 | Independent commit-time permission revalidation | A | A newly locked entity invalidates incompatible pending previews; no stale authority. |
| D69 | Non-overridable mandatory world integrity | A | Even maximum authorized demolition must not accept invalid geometry, dangling required references or unresolved mandatory requirements. |

Permissions grant eligibility, not an obligation to demolish or reconstruct. Candidate preferences, user objectives and computational cost remain separate. No multiplayer authorization or policy scripting infrastructure.

## 10. Chapter VIII — Engine coordination and transaction management

All fourteen decisions explicitly ratified YES.

| ID | Approved decision | Level | Scope and working proof |
|---|---|---|---|
| D70 | Common transaction coordination system | A | One shared coordinator for major world-modifying engines; road/land/building/demolition participate in one operation. Reuse existing ARES coordination where suitable. |
| D71 | Standardized engine input and output contracts | A | Common intent, revision, scope, permissions, constraints, resource allowance, candidate changes, dependencies, costs and outcomes; no private cross-engine coupling required. |
| D72 | Separate user intent, constraints and implementation strategies | A | Distinguish mandatory outcome from preferences and methods; adaptation and authorized demolition can fulfill the same exact movement. |
| D73 | Shared read-only snapshots and isolated candidate modifications | A | One authoritative input revision; isolated changes, no mutation or candidate contamination; benchmark memory-saving representations. |
| D74 | Adaptive recovery strategy scheduling | A | Bounded exploration and progress-based allocations; benchmark avoided work without sacrificing protected outcomes or correctness. |
| D75 | Configurable candidate selection objectives | A | Rank only eligible verified candidates by simple explicit preferences (preservation, quality, cost); profiles demonstrate different valid selections. |
| D76 | Demonstrate deterministic parallel coordination | B | Stable candidate IDs, deterministic tie breaks, accounting and selection boundaries; compare sequential and supported worker configurations at equal inputs/work budgets; distinguish wall-clock interruption. |
| D77 | Atomic cross-engine commitment | A | All verified changes apply together or none; late validation failure leaves accepted world unchanged. |
| D78 | Unified cross-engine undo and redo | A | One coordinated transaction is one reversible action; restore original identities, geometry, relationships and permissions and redo accurately, with bounded history. |
| D79 | Conflict detection and demonstration of safe candidate reuse | A + B | Detect stale dependencies (A); demonstrate safe reuse after unrelated changes (B). Conservative rejection when compatibility cannot be proven. |
| D80 | Standardized completion and failure states | A | Distinguish success, permission refusal, constraint conflict, budget/search exhaustion, cancellation, stale state, engine error and validation failure. Exhaustion is not proof of impossibility. |
| D81 | Bounded iteration and circular recovery prevention | A | Deduplicate equivalent states, prevent demolition/regeneration loops and enforce explicit termination; budget is backstop, not sole loop detector. |
| D82 | Mandatory integrated cross-engine qualification | A | Each major engine milestone exercises affected existing systems, including permissions, cancellation, undo and persistence as applicable; isolated tests alone insufficient. |
| D83 | Demonstrate coordinated multi-entity and multi-operation editing | B | Move connected road segments together, reconcile surrounding land/structures, undo atomically; no full universal multiselection UI required. |

Most of this chapter concerns runtime contracts, not persisted fields. No distributed computing platform, permanent event database or competing ARES coordinator.

## 11. Chapter IX — Save formats, migration and extensibility

**Decision authority:** On 2026-11-29 the owner explicitly delegated future recommended defaults in this convention to the assistant and authorized updating this documentation branch. Chapter IX had only begun in the chat. The following defaults are selected under that delegation, not represented as individually answered owner ballots. All were initially YES; D85 and D86 are superseded by the later explicit owner directive. This is design authorization only.

| ID | Selected default | Level | Scope and acceptance proof |
|---|---|---|---|
| D84 | Separate application, project schema, portable container and workspace versions | A | Independently version each contract; increment container/workspace formats only if their own representations require it. Reject unsupported required versions clearly; no gratuitous format bump. |
| D85 | Explicit Schema 11 to 12 migration — superseded | C / excluded | Owner withdrew this requirement. No legacy migration work, compatibility gates, or conversion planning during Schema 12 development. Not a future commitment. |
| D86 | Legacy upgrade and backup — superseded | C / excluded | Legacy upgrade workflow excluded. Unsupported older files must be safely rejected without overwriting them under D91; native portable backup/recovery remains D92. |
| D87 | Portable self-contained project saves | A | Retain downloadable offline project saves and existing portable workflow; include all authoritative world data and required asset definitions. Opening on another supported machine must not need the originating browser, account, network or cache. |
| D88 | Persist authoritative data only | A | Canonical data, typed relationships, policies, required asset definitions and supported metadata; reconstruct runtime indexes, caches, workers, diagnostics and derived rendering. Persist bounded undo/workspace information only under its separately defined contract. |
| D89 | Stable, validated serialization and deterministic round trips | A | Defined numeric precision, ordering/normalization and finite values; save/load/save yields equivalent authoritative content and reproducible canonical comparison. Preserve intentional geometry and IDs; do not silently round away detail. |
| D90 | Typed and namespaced extension data | A | Small explicit extension contract; preserve supported unknown metadata when safely round-trippable. Distinguish optional opaque data from required semantic capabilities; refuse unsupported required semantics. No arbitrary executable plugins or general schema registry. |
| D91 | Safe import with resource limits | A | Treat input as untrusted data; validate shape, version, sizes, geometry, IDs and references in isolation. Bound nesting, entity counts and decompression if used; invalid/truncated/malicious input cannot execute code or replace the accepted world. |
| D92 | Browser recovery and portable backup remain independent | A | Preserve existing latest/previous recovery behavior, recover safely after interrupted writes, and retain downloadable backups; browser storage quotas/failures reported. Do not assume browser recovery is permanent archival storage. |
| D93 | Benchmark save size and optional lossless compression | B | Compare representative native Schema 12 city and larger synthetic world saves; verify exact semantic round trips, memory/time cost and malformed-input limits. Keep plain portable representation available; adopt compression only if useful and separately specify any container change. |
| D94 | Demonstrate portable reusable asset definitions | B | Save multiple instances plus required definition once, restore independent identities and overrides offline, handle missing/invalid references safely. No external marketplace, remote dependency or arbitrary binary asset system required. |
| D95 | Forward-compatible evolution without blanket historical support | A | Document native Schema 12 supported versions, required/optional semantics and rejection behavior. Future schema evolution allowed under AC05, but no Schema 11 or older save migration or compatibility work in Schema 12 development. Historical archives remain untouched. |

Persistence policy: no mandatory cloud storage, speculative streaming container, permanent event log, opaque executable extension system or universal asset archive. Existing portable/workspace format versions must be inspected rather than inferred. A full field-level serialization specification and explicit supported-version matrix follow the repository audit.

## 12. Chapter X — Architectural acceptance criteria and qualification benchmarks

All following recommended defaults are YES under the same delegated design authority. They are acceptance requirements, not evidence that implementation or qualification has happened.

| ID | Selected default | Level | Scope and acceptance proof |
|---|---|---|---|
| D96 | Baseline audit and decision traceability | A | Freeze an exact qualified Schema 11/ARES source revision; map D01–D108 and AC01–AC05 to existing code, adaptation, minimal demonstration or deferral. Record gaps, conflicts and measurable baseline before new work. |
| D97 | Vertical-slice integration before breadth | A | Prove one natively generated Schema 12 world can generate/edit/render/save/load, reconcile roads/land/buildings, preview/cancel/apply/undo/redo using shared contracts before expanding scope. No isolated engine milestone substitutes for integration. |
| D98 | Native Schema 12 preservation gates (amended) | A | Native valid/invalid fixtures, authored cities, complex courtyards, protected connections and geometry. Verify native save/load and transaction preservation; no legacy migration fixtures or conversion gates. |
| D99 | Mandatory integrity and failure-path qualification | A | Test invalid geometry, dangling required relations, cycles, permissions, stale candidates, cancellation, budget exhaustion, worker failure, late validation failure and atomicity. Zero unauthorized commits or accepted invalid fixtures in the qualification suite. |
| D100 | Determinism and independent validation | A | Compare repeat seeded generation and equivalent fixed-work recovery runs; validate independently of candidate search; compare incremental/full validation. D76 worker equivalence is a bounded B demonstration. Explicitly distinguish interrupted and equivalent runs. |
| D101 | Preserve the Grand Tournament corpus | A | Archive exact seeds, start worlds, edit intents, profiles, work budgets, candidate revisions and execution evidence; compare equivalent native Schema 12 scenarios against historical Schema 11 results without converting saved projects, preserving prior verified wins where applicable as a regression gate unless a documented semantic change is separately approved. Keep historical outcomes unchanged. |
| D102 | Measure useful recovery rather than research volume | A | Report full case denominators, verified complete recoveries, preservation, authorized demolition, reconstruction, open land, failures by reason and protected-case regressions; no inflated partial successes or omitted refusals. |
| D103 | Performance and scaling qualification | A | Measure deterministic work units, elapsed time distributions, cache hits, repeated work, memory where measurable and affected scope on matched cases. Include dense/sparse and cross-boundary cases plus larger synthetic worlds; establish numerical targets after baseline and before optimization. No arbitrary promised speedup. |
| D104 | Prove each Level B capability minimally and independently | B | Maintain executable bounded demonstrations for vertical occupation, curves, shared boundaries, adaptive indexes, workers, LOD, reusable assets, alternatives and coordinated edits, with integration and persistence where relevant. Failed demonstrations require repair, justified reclassification or explicit scope review; no automatic full product rollout. |
| D105 | Keep Level C deferred and enforce scope control | A | Track deferred opportunities without speculative fields/engines; require evidence and separate approval for expansion; no full streaming, arbitrary meshes, planetary geometry or permanent historical simulation. |
| D106 | Retain offline desktop distribution and existing CI safeguards | A | Preserve modular source, deterministic single-file offline HTML, Firefox/Chromium and supported desktop/ultrawide interactions; use GitHub-first qualification, targeted checks for development and exact-head required review/main gates. No weakening of checks to manufacture success; CI policy changes need explicit approval. |
| D107 | Require evidence-backed milestone exit and release separation | A | Acceptance matrix records implemented/demonstrated/deferred, exact revision, test/benchmark evidence, limitations and unresolved items. Documentation or green CI is not merge/release/Pages approval; implementation, merge and publication remain separately authorized. |
| D108 | Stop at a bounded release scope | A | Freeze the 0.4.0 acceptance baseline before implementation, batch safely, reuse working code and do not chase every imaginable improvement. Unresolved noncritical feature requests move to later milestones; mandatory integrity and native persistence failures block release. |

### Proposed qualification matrix

- Correctness: authoritative accepted state always valid; no unauthorized edits; exact intent or explicit refusal; candidate failure/cancel does not mutate world.
- Native persistence: Schema 12 round trips preserve authoritative content; safe rejection of unsupported files, including Schema 11 and older, without legacy conversion.
- Core integrated workload: move and delete roads, reassign indirect access, preserve protected structures, use valid independent land/open space, apply and undo/redo, save and reopen.
- World proof: at least two settlements, a cross-settlement connection, an independent entity outside a settlement, overlapping regions, and expansion without moving existing content; no full regional generation required.
- Performance: matched corpus and budgets with complete execution accounting; compare median/tail latency, work, memory where available, and outcome quality. Set measurable thresholds after exact baseline audit; separate research from release gates.
- Browser/build: actual supported Firefox/Chromium offline standalone behavior, version/build parity, no required network dependencies, portable file round trips.
- Release: documented A/B/C traceability and limitations, owner approval of implementation plan, qualified PR, separate merge and publication approvals.

## 13. Delegated implementation classifications for Chapters I and II

These defaults were not separately balloted in the early chapters; selected under the owner's later delegation and AC01–AC05.

| Level | Decisions |
|---|---|
| A — utilize | D01–D07, D10–D13 (core world model, organizational independence, boundaries, units, local/global frames, precision and consistent scale). |
| B — demonstrate | D08 (expand world without rescaling), D09 (native XYZ with planar existing content and D32 vertical proof). Multiple settlement support under D01 is proven with a bounded two-settlement world; full regional generation is deferred. |

The coordinate convention is meters, planar Cartesian, X/Y horizontal and Z up. Exact handedness, screen mapping, precision thresholds, coordinate bounds and native scale are technical design details to verify against existing code before implementation. Do not invent field shapes or numeric limits without the audit.

## 14. Execution roadmap and approval boundary

Proposed sequence, not authorization to execute:

1. Freeze the final qualified 0.3.0/Schema 11 and ARES baseline when the independent work concludes; verify repository contracts, existing engines and historical behavioral evidence; no legacy-save migration work.
2. Build a traceability matrix, consolidate overlapping decisions, classify what already exists, resolve conflicting legacy assumptions, establish release scope and benchmark thresholds.
3. Specify the smallest persistent world/entity/geometry/relationship/permission data contract and native generation/persistence plan; review before coding.
4. Implement the first end-to-end native Schema 12 world slice with existing renderer and editor, using nondestructive transactions and portable persistence.
5. Integrate independent land, virtual boundaries, indirect access and recovery permissions with existing ARES; demonstrate actual road/land/structure edits.
6. Consolidate runtime coordination, localized computation, accounting, cancellation, caching and cross-engine undo; reuse existing systems and qualify incrementally.
7. Run bounded Level B demonstrations against the integrated model, including multiple settlements/expansion and vertical occupation; do not build deferred systems.
8. Qualify native persistence, regression, matched Grand Tournament scenarios, performance, offline build and supported browsers; archive exact evidence and release limitations.
9. Prepare 0.4.0 review, obtain explicit merge authorization and follow separately approved release/Pages gates.

Do not interleave this implementation with active ARES development without explicit coordination. No schema code, source, CI, release, main or active ARES branch changes are authorized by this document. No work is claimed implemented or tested by design ratification.

## 15. Convention status

**Ten chapters complete at design level. 113 historical numbered decisions: 88 originally explicitly ratified YES (D01–D83 and AC01–AC05), plus 25 original delegated YES defaults (D84–D108).** Subsequent explicit owner directive supersedes D85/D86 and amends affected proofs, especially D95/D97/D98/D101/D108. Keep all 113 rows for traceability, marking excluded requirements rather than silently deleting them. Route B and world-centric architecture were separately explicitly approved and are not counted. The early chapter classifications above are delegated refinements, not additional numbered votes.

The owner's delegation is limited to recommended design choices in this convention; it does not supersede separate approval requirements for implementation, merge, deployment, or future unrelated decisions. The exact implementation specification, audited baseline, quantitative targets and evidence remain outstanding. This is a planning constitution, not a technical implementation contract or acceptance report.

Next: review the completed document and, only when the owner authorizes the next phase, begin the baseline audit after coordinating with ongoing ARES work.

## Standing supplement — Operation Living Canvas (owner approved)
The owner approved a universal live visual interaction layer before further Road Dominion breadth. Every mounted spatial mouse gesture must provide continuous visual feedback while the pointer moves, for current and future domains (buildings, parcels, roads, junctions, drawing, rotation, resizing, control points, terrain, waterways, bridges and declarative assets). Use one reusable gesture lifecycle and detached render-only geometry; do not create per-tool authoritative world copies. Show the intended geometry even when eventual acceptance is uncertain; mark it unvalidated, distinguish accepted/ghost/review states, and never suggest a green visual means engine approval. Show directly connected geometry where known, not speculative recovery outcomes. Coalesce updates with animation frames, cache immutable gesture-start inputs, keep full recovery, independent validation and policy checks out of pointermove. Release submits normalized intent to the same host review; Apply requires existing exact consent and independent verification. Escape, cancel, lost capture and stale world/selection must discard gesture state; no accepted mutations, allocations, events, save changes or history until Apply. Numeric and public API operations continue to share the authoritative transaction path. No public transient world mutator, schema or budget changes. Target responsive 60fps interaction; measure before claiming a performance guarantee. First implement pointer lifecycle and ghost rendering for existing translations, then reusable drawing/transform descriptors and snapping/measurement/diagnostics as corresponding tools mount, with Firefox/Chromium offline qualification and performance evidence. Do not claim unsupported actions are implemented. Resume Road Dominion RD-4 after the bounded side quest qualifies. Existing 113 decisions and proof IDs remain intact.

[Living Canvas charter](checkpoints/schema-12-living-canvas.md) (see docs/development/checkpoints/schema-12-living-canvas.md).
