# GA-06 — Constitutional Reckoning / preliminary decision traceability

2026-11-29. Owner authorized read-only audit and docs checkpoints only. Constitution at 9d6e1a2f732d3be0913954253e98e05256b61901; inspected main 0c068b4a42389164618aac8f42e2f018cc9edaed; supplementary unqualified ARES d9618710c3c4b736466585f51ab893c685177b48. GA-01 through GA-05 evidence retained. **No Schema 11 or older save migration or compatibility work** (D85/D86 excluded, D98 native). All proofs use native Schema 12 data; historical scenario comparison is behavioral, not save conversion. No source or CI changes, no tests run. This matrix is a provisional source disposition, not final qualification. “Already satisfied” applies only to documented process decisions, not implemented Schema 12 behavior. “Defer” for D85/D86 means excluded, not future obligation. P = persistent, R = runtime, process = governance/qualification; mixed rows are intentional. Priorities P0 foundation/release gate, P1 core integration, P2 bounded proof, P3 deferred, X excluded. Risk H/M/L is qualitative implementation or integrity risk, not a measured score. Dependencies indicate leading prerequisites, not an exhaustive DAG. Evidence keys resolve to exact pinned paths and symbols below; gaps are bounded to inspected evidence, not claims of exhaustive absence.

## Totals

| Status | Count |
|---|---:|
| Already satisfied | 5 |
| Adapt | 52 |
| Build | 21 |
| Unknown | 1 |
| Demonstrate | 16 |
| Consolidate | 15 |
| Defer | 3 |
| Total | 113 |

## Safeguards

| ID / decision | Level | Domain | Status | Evidence keys | Gap / action | Dependencies | Proposed acceptance proof | Priority/risk |
|---|---|---|---|---|---|---|---|---|
| AC01 — Three-tier implementation classification | A | process | Already satisfied | CON | Classification recorded, implementation proof pending | — | Every row has A/B/C and proof | P0/H |
| AC02 — Mandatory working proof of architecture | A | process | Adapt | CI,TE | Require integrated executable evidence | D82,D97 | Native slice gate fails without proof | P0/H |
| AC03 — Prohibit unnecessary speculative infrastructure | A | process | Already satisfied | CON,GOV | Binding scope policy, enforcement ongoing | AC01 | No speculative work in accepted backlog | P0/H |
| AC04 — Separate persistent schema from runtime architecture | A | P+R | Adapt | B,PE,WS | World/runtime boundary not defined | D88,D53 | No derived indices or caches in save | P0/H |
| AC05 — Permit future incremental schema evolution | A | process | Already satisfied | CON,MV | Policy allows later justified evolution, no legacy conversion | D84,D95 | Version policy documented | P0/M |

## World hierarchy and ownership

| ID / decision | Level | Domain | Status | Evidence keys | Gap / action | Dependencies | Proposed acceptance proof | Priority/risk |
|---|---|---|---|---|---|---|---|---|
| D01 — One world per project | A | P | Build | W,V | Single city root | D07,D35 | Two settlements in one native world | P0/H |
| D02 — Allow independent entities | A | P | Build | V,D | Mandatory parents | D01,D45 | Independent entity survives without parent | P0/H |
| D03 — Allow overlapping conceptual regions | A | P | Build | D,V | Exclusive inherited districts | D02,D45 | Overlap valid region types | P1/H |
| D04 — Single primary administrative owner | A | P | Adapt | D,E | Inherited block owner not optional general owner | D02,D45 | One optional primary plus secondary links | P0/H |
| D05 — Preserve contents on container deletion | A | P+R | Build | O,D | Removal coupled to development | D04,D54,D64 | Delete container, retain physical contents | P1/H |
| D06 — Independent dynamic settlement boundaries | A | P | Build | F,V | Road ring and outline tied | D27,D34 | Change settlement boundary independently | P0/H |

## Coordinates and scale

| ID / decision | Level | Domain | Status | Evidence keys | Gap / action | Dependencies | Proposed acceptance proof | Priority/risk |
|---|---|---|---|---|---|---|---|---|
| D07 — Use meters as canonical measurement unit | A | P | Unknown | G,Q | Canonical physical units not demonstrated | D01 | Native meter measurement and zoom roundtrip | P0/H |
| D08 — Expand beyond original world dimensions | B | P | Demonstrate | Q,W | Extent tied to initial outline and bounds | D01,D07,D06 | Expand with unchanged existing coordinates | P2/M |
| D09 — Establish native XYZ world coordinates | B | P | Demonstrate | Q,R | XY-only validation | D07,D12,D32 | XYZ roundtrip and vertical crossing | P2/H |
| D10 — Support local computational coordinate frames | A | R | Adapt | T,G | Local object frames, no common global/local contract | D07,D11 | Stable local/global transform roundtrip | P1/M |
| D11 — Permit continuous floating-point coordinates | A | P+R | Consolidate | Q,G,R | Multiple tolerance predicates | D07,D24 | Finite precision and near-degenerate test | P0/H |
| D12 — Retain planar Cartesian world geometry | A | P | Adapt | G,Q | Planar math exists, native world contract required | D01,D07 | Cartesian world geometry tests | P0/M |
| D13 — Share authoritative geometry across editing scales | A | P+R | Adapt | B,T,WS | Canonical geometry exists for buildings, not all entities | D24,D30 | Zoom and edit preserve authoritative coordinates | P0/H |

## Computational efficiency

| ID / decision | Level | Domain | Status | Evidence keys | Gap / action | Dependencies | Proposed acceptance proof | Priority/risk |
|---|---|---|---|---|---|---|---|---|
| D14 — Spatial partitioning | A | R | Adapt | R,CT | Sweep and scope but full scans | D01,D16 | Localized edit avoids unrelated processing | P1/H |
| D15 — Benchmark and demonstrate adaptive indexing | B | R | Demonstrate | R,CT | No comparative adaptive index proof | D14 | Dense/sparse construction update query benchmark | P2/M |
| D16 — Incremental dependency-driven computation | A | R | Consolidate | CT,AP,E | Multiple discovery scans | D14,D45,D50 | Incremental/full equivalence | P1/H |
| D17 — Universal shared computational treasury | A | R | Consolidate | BU,SC,WK,AL,RR | Separate search/verification/local budgets | D70,D71 | Root/children exact charges with reserved validation | P0/H |
| D18 — Demonstrate parallel engine execution | B | R | Demonstrate | WK,AL | Worker execution not parallel strategy proof | D17,D73,D76 | Matched workload and memory/latency comparison | P2/M |
| D19 — Shared dependency-aware caching | A | R | Consolidate | CA,AP | Local caches not dependency-wide | D14,D16,D73 | Cache on/off equivalent and stale rejection | P1/H |
| D20 — Accommodate but defer world streaming | C | R | Defer | CON,CT | Streaming outside scope | D01,D14 | No speculative persistence or loader | P3/L |
| D21 — Demonstrate derived levels of detail | B | R | Demonstrate | B,WS | Derived projection exists, LOD proof unknown | D13,D30 | Simplified display preserves authoritative shape | P2/M |
| D22 — Implement cancellation; defer resumption | A + C | R | Adapt | WC,WK | Cancellation limited to existing workflows, resumption excluded | D70,D73 | Cancel/supersede leaves world unchanged | P1/H |
| D23 — Mandatory computational instrumentation | A | R+process | Consolidate | SC,AL,TT,CA | Nonuniform counters and reports | D17 | Comparable phase work and outcomes | P0/H |

## Geometry

| ID / decision | Level | Domain | Status | Evidence keys | Gap / action | Dependencies | Proposed acceptance proof | Priority/risk |
|---|---|---|---|---|---|---|---|---|
| D24 — Shared geometry vocabulary | A | P+R | Consolidate | G,Q,B,C | Separate domain primitives and validators | D07,D11 | Shared typed primitives across domains | P0/H |
| D25 — Irregular and concave polygons | A | P+R | Adapt | P,L,V | Irregular parcel support bounded by frontage/plot constraints | D24,D27 | Concave land generate/edit/save/recover | P0/H |
| D26 — First-class holes and multi-part geometry | A | P | Adapt | B,P,V | Building holes supported, general land multipart not proven | D24 | Native courtyard and multipart region roundtrip | P1/H |
| D27 — Independent virtual boundaries and physical attachments | A | P | Build | F,V,O | Every face edge requires road | D24,D30,D45 | Remove road and retain land, reconcile access | P0/H |
| D28 — Demonstrate optional shared boundaries | B | P+R | Demonstrate | F,O | Road-shared faces not optional shared boundary contract | D24,D27,D77 | Shared edge edit and atomic undo | P2/M |
| D29 — Demonstrate native parametric curves | B | P+R | Demonstrate | C | Polyline bends not native parametric curves | D24,D30 | Curve create/edit/serialize and validated approximation | P2/M |
| D30 — Separate defining geometry from physical footprints | A | P+R | Adapt | B,R,V | Canonical building geometry and street width exist, unified definition/occupation missing | D24,D27 | Path/width changes update physical conflicts | P0/H |
| D31 — Local geometry and independent object transforms | A | P+R | Adapt | T,B | Building transforms not general instance model | D24,D35 | Repeat transform/restore without distortion | P1/M |
| D32 — Demonstrate vertical occupation; defer advanced meshes | B + C | P+R | Demonstrate | R,Q | XY intersection rule, arbitrary meshes deferred | D09,D30 | Two roads separated vertically, actual collision refused | P2/H |
| D33 — Centralized validation and authorized geometric repair | A | R | Consolidate | Q,V,A,RE | Distributed validators and repair authority | D24,D57,D69 | Invalid geometry and unauthorized repair refused | P0/H |
| D34 — Entity-specific spatial constraints | A | P+R | Build | V,F,D | Legacy global enclosure and ownership checks | D02,D27,D45 | Valid overlap/open network, reject real conflict | P0/H |

## Identity and lifecycle

| ID / decision | Level | Domain | Status | Evidence keys | Gap / action | Dependencies | Proposed acceptance proof | Priority/risk |
|---|---|---|---|---|---|---|---|---|
| D35 — Permanent world-wide unique entity identities | A | P | Adapt | I,J,H | Allocator covers limited entity classes, city not world | D01 | Global unique IDs survive move/reload | P0/H |
| D36 — Distinguish modification from demolition and replacement | A | P+R | Adapt | X,M | Development-only delta membership | D35,D57 | Modification retains ID, replacement new ID | P0/H |
| D37 — Explicit splitting and merging lifecycle policies | A | P+R | Adapt | O,X,I | Existing lineage per road face, not common lifecycle | D35,D36,D45 | Populated property split/merge and undo | P1/H |
| D38 — Lightweight provenance independent of permissions | A | P | Adapt | N,Z | Snapshot provenance doubles as authority | D57,D62 | Origin independent of permission | P0/H |
| D39 — Structural composition separate from organizational grouping | A | P | Adapt | B,V,E | Building components and compounds supported, not universal | D24,D35,D45 | Whole object/component edit and group independence | P1/H |
| D40 — Demonstrate reusable asset definitions and instances | B | P | Demonstrate | B,T | Shared reusable asset definitions not established | D31,D35,D39 | Three native instances with independent IDs | P2/M |
| D41 — Demonstrate independent asset customization | B | P+R | Demonstrate | T,B | No shared-definition override proof | D40 | Customize one instance without changing others | P2/M |
| D42 — Isolate provisional entities within detached transactions | A | R | Adapt | X,RE,TX | Detached road transactions exist, world-wide scope missing | D70,D73 | Cancel candidate no mutation | P0/H |
| D43 — Bounded retirement history; defer permanent historical simulation | A + C | P+R | Adapt | H,M | Bounded session history, general retirement lifecycle absent | D36,D78 | Repeated retirement with bounded active data | P1/M |
| D44 — Deterministic and collision-safe identity allocation | A | P+R | Adapt | I,J,H | Limited allocation types, worker order proof absent | D35,D73 | Repeat allocation and undo nonreuse | P0/H |

## Relationships

| ID / decision | Level | Domain | Status | Evidence keys | Gap / action | Dependencies | Proposed acceptance proof | Priority/risk |
|---|---|---|---|---|---|---|---|---|
| D45 — Common typed relationship contract | A | P | Build | E,V | Typed observations not authoritative relationship contract | D01,D35 | Typed relationships native roundtrip | P0/H |
| D46 — Mandatory, preferred and optional relationships | A | P | Build | E,U | Hardcoded required refs, no general strength | D45 | Optional detach vs required refusal | P0/H |
| D47 — Alternative compatible functional providers | A | P+R | Adapt | U,TF,CF | Same-block providers and detached alternatives | D45,D46,D56 | Reconnect building to valid other provider | P1/H |
| D48 — Indirect physical access | A | P+R | Adapt | Y,U,TF | Special courtyard/straight route | D45,D47 | Indirect alley/shared route validated | P1/H |
| D49 — Entity-specific conditional relationship requirements | A | P+R | Build | V,U | All buildings require frontage in storage | D45,D46 | Decorative isolated entity vs access-required one | P0/H |
| D50 — Bounded dependency propagation | A | R | Consolidate | CT,AP,E | Multiple scope walks, incomplete generic closure | D16,D45 | Bounded deduped cross-region propagation | P1/H |
| D51 — Relationship-specific cycle policies | A | P+R | Build | R,E | Network cycle handling, no typed ownership cycle policy | D45 | Road cycle accepted, ownership cycle refused | P0/H |
| D52 — Automatic coordinated relationship reconciliation | A | R | Consolidate | SC,AS,CF | Fragmented strategies, detached ARES | D45,D47,D70 | Joint repair/reassign/adapt under one budget | P1/H |
| D53 — Persist authoritative relationships; derive incidental relationships | A | P+R | Build | E,B,PE | Intentional references not cleanly distinct from derived observations | D45,D88 | Rebuild incidental indexes after save | P0/H |
| D54 — Explicit relationship deletion and disconnection policies | A | P+R | Build | M,O,E | Hardcoded cascading scope and ref checks | D45,D46,D57 | Optional detach, required repair/refusal | P0/H |
| D55 — Demonstrate bounded coordinated relationship alternatives | B | R | Demonstrate | CF,AS | Detached cooperative proof, not integrated alternatives | D47,D52 | Joint provider choice beats sequential on bounded case | P2/M |
| D56 — Relationship-specific protection and modification policies | A | P+R | Build | A,Y | Protected access checks exist, no relationship-level policy | D45,D57,D67 | Protected connection survives unrelated edit | P1/H |

## Permissions

| ID / decision | Level | Domain | Status | Evidence keys | Gap / action | Dependencies | Proposed acceptance proof | Priority/risk |
|---|---|---|---|---|---|---|---|---|
| D57 — Granular operation-specific permissions | A | P+R | Consolidate | K,Z,M | Narrow flags and provenance rules | D35,D45 | Action-specific effective permission resolver | P0/H |
| D58 — Hierarchical permission scopes | A | P+R | Build | K,D | No hierarchy in permission contract | D04,D57 | Scope applies only to eligible entities | P1/H |
| D59 — Inherit, allow and deny permission states | A | P+R | Build | K | Boolean flags not inherit/allow/deny | D57,D58 | Override and inheritance resolve correctly | P1/H |
| D60 — Deterministic precedence and explicit hard protections | A | P+R | Build | R,Z,K | Role locks, no general precedence | D58,D59 | Hard lock wins, equal ordinary conflict denies | P0/H |
| D61 — Separate manual and automated authority | A | P+R | Adapt | U,Z,RE | Separate manual/auto behavior not unified authority | D57,D60 | Manual allowed, automation denied | P1/H |
| D62 — Provenance-based but configurable permission defaults | A | P+R | Adapt | N,Z | Origin treated as permission | D38,D57 | Generated lock and authorized authored change | P0/H |
| D63 — Configurable recovery permission presets | A | P+R | Adapt | K,SC | Operation flags and schedules, common resolver profiles missing | D57,D62 | Profiles produce distinct authorized candidates | P1/M |
| D64 — Demolition independent of mandatory reconstruction | A | P+R | Adapt | X,M | Separate destroy/regenerate flags, narrow eligible set | D36,D57,D54 | Authorized removal leaves valid open land | P0/H |
| D65 — Temporary transaction-scoped permissions | A | R | Adapt | K,RE | Revision-bound token, no generalized scoped grant | D57,D60 | Temporary grant expires commit/cancel | P1/H |
| D66 — Explicit lifecycle permission inheritance | A | P+R | Build | O,H,I | No common lifecycle protection transfer | D37,D57 | Split/duplicate/replace/undo cannot bypass lock | P1/H |
| D67 — Combined entity, component and relationship permissions | A | P+R | Build | A,M,E | Special dependencies protected, not common component/relationship authority | D56,D57 | Protected wing or route preserved | P1/H |
| D68 — Independent commit-time permission revalidation | A | R | Adapt | RE,TX,A | Independent recheck exists, general policy revision binding missing | D57,D70 | New lock invalidates pending candidate | P0/H |
| D69 — Non-overridable mandatory world integrity | A | R | Adapt | V,A,RE | Strong current gates, world semantics needed | D33,D34,D57 | Invalid candidate rejected even with demolition | P0/H |

## Coordination and transactions

| ID / decision | Level | Domain | Status | Evidence keys | Gap / action | Dependencies | Proposed acceptance proof | Priority/risk |
|---|---|---|---|---|---|---|---|---|
| D70 — Common transaction coordination system | A | R | Consolidate | SC,TX,AS | Multiple coordinators with limited domain | D17,D71,D73 | One road/land/building transaction | P0/H |
| D71 — Standardized engine input and output contracts | A | R | Consolidate | K,X,AL | Existing contracts narrow and separate | D45,D57 | Standard input/output revision scope cost status | P0/H |
| D72 — Separate user intent, constraints and implementation strategies | A | R | Adapt | K,SC,AS | Intent separated partly, hardcoded recovery choices | D57,D71 | Same intent through authorized alternatives | P0/H |
| D73 — Shared read-only snapshots and isolated candidate modifications | A | R | Adapt | RR,X,TX | Detached copies exist, shared immutable base not comprehensive | D35,D71 | Isolation and memory benchmark | P0/H |
| D74 — Adaptive recovery strategy scheduling | A | R | Consolidate | SC,AS,AR | Serial strategy selection and retention detached | D17,D70 | Bounded adaptive schedule preserves verified outcome | P1/H |
| D75 — Configurable candidate selection objectives | A | R | Adapt | AR,SC | Ranking profiles in research, common selection missing | D57,D74 | Two profiles select different valid candidates | P1/M |
| D76 — Demonstrate deterministic parallel coordination | B | R | Demonstrate | WK,AL,AS | Serial leases, no deterministic parallel settlement proof | D17,D18,D73 | Sequential/worker matched outcomes and budget | P2/H |
| D77 — Atomic cross-engine commitment | A | R | Adapt | TX,RE | Existing atomic host, multi-domain world scope missing | D70,D73,D68 | Late failure applies none | P0/H |
| D78 — Unified cross-engine undo and redo | A | R | Adapt | H,TX,TE | Session accepted history city-bound | D35,D77 | One cross-engine undo/redo restores semantics | P0/H |
| D79 — Conflict detection and demonstration of safe candidate reuse | A + B | R | Adapt | RE,AP,AR | Revision checks, no safe reuse proof after unrelated edits | D16,D73,D68 | Reject stale, demonstrate compatible reuse | P1/H |
| D80 — Standardized completion and failure states | A | R | Consolidate | AS,SC,RE | Several status vocabularies | D71,D17 | Distinguish refusal/exhaustion/cancel/error/stale | P0/M |
| D81 — Bounded iteration and circular recovery prevention | A | R | Consolidate | AL,AS,CA | Finite tasks and stagnation, general state dedupe absent | D74,D17 | No repeat reconstruction loop | P1/H |
| D82 — Mandatory integrated cross-engine qualification | A | process | Adapt | TE,CI | Existing integrated cases not full native world | D70,D77,D97 | Each major milestone tests affected subsystems | P0/H |
| D83 — Demonstrate coordinated multi-entity and multi-operation editing | B | R | Demonstrate | SC,TE | Connected roads supported, new cross-domain proof needed | D70,D77,D78 | Multi-segment edit and atomic undo | P2/M |

## Native persistence

| ID / decision | Level | Domain | Status | Evidence keys | Gap / action | Dependencies | Proposed acceptance proof | Priority/risk |
|---|---|---|---|---|---|---|---|---|
| D84 — Separate application, project schema, portable container and workspace versions | A | P+process | Adapt | MV,PE | Separate versions exist, native contract needed | AC05 | Independent version rejection | P0/M |
| D85 — Explicit Schema 11 to 12 migration — superseded | C / excluded | process | Defer | CON,AU | Explicitly excluded, not future promise | — | No legacy migration work or gate | X/L |
| D86 — Legacy upgrade and backup — superseded | C / excluded | process | Defer | CON,AU | Legacy upgrade excluded, native backups D92 | — | No legacy upgrade workflow | X/L |
| D87 — Portable self-contained project saves | A | P | Adapt | PE,PF,BL | Portable city format, native world and assets needed | D01,D88 | Offline native save reopen on another supported machine | P0/H |
| D88 — Persist authoritative data only | A | P+R | Adapt | B,PE,WS | Canonical building projection precedent, world inventory needed | AC04,D53 | Native save excludes caches/workers/derived facts | P0/H |
| D89 — Stable, validated serialization and deterministic round trips | A | P+R | Adapt | PF,Q,TP | JSON validation/roundtrip exists, native canonical equivalence missing | D11,D88 | Native deterministic roundtrip | P0/H |
| D90 — Typed and namespaced extension data | A | P | Build | PE,PF | Generic opaque extensions only | D88,D89 | Typed optional data preserved, unsupported required rejected | P1/M |
| D91 — Safe import with resource limits | A | P+R | Adapt | Q,PF,UI,TP | Existing bounded parser and validation, native world limits unknown | D84,D89,D69 | Malformed/oversized/unsupported files leave state unchanged | P0/H |
| D92 — Browser recovery and portable backup remain independent | A | P+R | Adapt | RS,UI | Recovery tokens and backups exist, world scope and size proof needed | D87,D91 | Quota/interruption/conflict retains last committed copy | P1/H |
| D93 — Benchmark save size and optional lossless compression | B | P+R | Demonstrate | PF,Q | JSON native compression not shown | D89,D91 | Lossless size/time/memory comparison | P2/M |
| D94 — Demonstrate portable reusable asset definitions | B | P | Demonstrate | PE,B | No portable asset definition/instance proof | D40,D87 | Embedded definition and instances restore offline | P2/M |
| D95 — Forward-compatible evolution without blanket historical support | A | process+P | Adapt | MV,CON | Version policy must explicitly exclude older saves | D84,D91 | Document native supported version and safe rejection | P0/M |

## Qualification

| ID / decision | Level | Domain | Status | Evidence keys | Gap / action | Dependencies | Proposed acceptance proof | Priority/risk |
|---|---|---|---|---|---|---|---|---|
| D96 — Baseline audit and decision traceability | A | process | Adapt | CON,CI | Preliminary audit complete, final ARES baseline pending | AC01 | Freeze final source and 113-row matrix | P0/H |
| D97 — Vertical-slice integration before breadth | A | process | Build | TE,PF | Existing city edit proof not native world slice | D01,D27,D45,D57,D70,D87 | Native generate/render/edit/apply/undo/save/reload | P0/H |
| D98 — Native Schema 12 preservation gates (amended) | A | process | Adapt | TP,TH,B | Native preservation fixtures and protection gate needed, no legacy conversion | D35,D69,D89 | Native complex/authored fixture roundtrip and edit | P0/H |
| D99 — Mandatory integrity and failure-path qualification | A | process | Adapt | RE,TP,TH | Failure paths exist, world/permission/worker coverage needed | D69,D77,D91 | Zero invalid/unauthorized accepted qualification cases | P0/H |
| D100 — Determinism and independent validation | A | process | Adapt | AS,TE,TP | Repeatability partial, incremental/full native equivalence unproved | D16,D44,D77 | Matched deterministic work and independent validation | P0/H |
| D101 — Preserve the Grand Tournament corpus | A | process | Adapt | TT,TR,CON | Historical corpus retained, equivalent native scenario mapping not established | D97,D102 | Compare comparable native scenarios, disclose noncomparable cases | P1/H |
| D102 — Measure useful recovery rather than research volume | A | process | Adapt | TT,AS,AR | Complete-world native outcome evidence missing | D97,D101 | Full denominators, refusal and protection outcomes | P1/H |
| D103 — Performance and scaling qualification | A | process | Adapt | TT,CA,TR | No native baseline or thresholds | D14,D17,D23 | Matched work/time/memory on dense/sparse/large cases | P1/H |
| D104 — Prove each Level B capability minimally and independently | B | process | Demonstrate | CON,CI | B proofs pending, no blanket rollout | AC01,D97 | Executable per-B evidence and limitations | P2/M |
| D105 — Keep Level C deferred and enforce scope control | A | process | Already satisfied | CON | Scope rule recorded, ongoing enforcement | AC01,AC03 | No deferred system built | P0/M |
| D106 — Retain offline desktop distribution and existing CI safeguards | A | process+R | Adapt | BL,CI,CI2 | Existing desktop offline CI, native integration must preserve it | D97 | Exact-head standalone and Firefox/Chromium gate | P0/H |
| D107 — Require evidence-backed milestone exit and release separation | A | process | Already satisfied | GOV,CI,CON | Approval policy exists, evidence pending | D82,D96 | Separate implementation/merge/release authorization | P0/H |
| D108 — Stop at a bounded release scope | A | process | Adapt | CON | Concrete native release scope not frozen | D96,D97,D104 | Bounded acceptance baseline and no legacy conversion | P0/H |

## Exact-revision evidence index

| Key | Source | Inspected symbol / subject |
|---|---|---|
| W | [src/core/city-model.js L90-155](https://github.com/xbwtyz/Mappo/blob/0c068b4a42389164618aac8f42e2f018cc9edaed/src/core/city-model.js#L90-L155) | createProject: single city |
| V | [src/data/project-validation.js L274-480](https://github.com/xbwtyz/Mappo/blob/0c068b4a42389164618aac8f42e2f018cc9edaed/src/data/project-validation.js#L274-L480) | iterateStoredProjectValidation |
| Q | [src/data/project-validation.js L65-149](https://github.com/xbwtyz/Mappo/blob/0c068b4a42389164618aac8f42e2f018cc9edaed/src/data/project-validation.js#L65-L149) | bounds and JSON/polygon validation |
| G | [src/core/geometry.js L5-76](https://github.com/xbwtyz/Mappo/blob/0c068b4a42389164618aac8f42e2f018cc9edaed/src/core/geometry.js#L5-L76) | planar geometry |
| R | [src/core/road-graph.js L64-189](https://github.com/xbwtyz/Mappo/blob/0c068b4a42389164618aac8f42e2f018cc9edaed/src/core/road-graph.js#L64-L189) | graph and intersection checks |
| F | [src/core/road-faces.js L137-272](https://github.com/xbwtyz/Mappo/blob/0c068b4a42389164618aac8f42e2f018cc9edaed/src/core/road-faces.js#L137-L272) | face extraction |
| O | [src/core/road-topology-reflow.js L207-347](https://github.com/xbwtyz/Mappo/blob/0c068b4a42389164618aac8f42e2f018cc9edaed/src/core/road-topology-reflow.js#L207-L347) | topology reflow |
| P | [src/core/property-polygons-024.js L6-61](https://github.com/xbwtyz/Mappo/blob/0c068b4a42389164618aac8f42e2f018cc9edaed/src/core/property-polygons-024.js#L6-L61) | polygon partition and preview |
| L | [src/core/reconciliation-parcels.js L30-44](https://github.com/xbwtyz/Mappo/blob/0c068b4a42389164618aac8f42e2f018cc9edaed/src/core/reconciliation-parcels.js#L30-L44) | parcel candidate constraints |
| B | [src/core/building-project-s10.js L44-71](https://github.com/xbwtyz/Mappo/blob/0c068b4a42389164618aac8f42e2f018cc9edaed/src/core/building-project-s10.js#L44-L71) | canonical building projection |
| T | [src/core/building-transform.js L27-78](https://github.com/xbwtyz/Mappo/blob/0c068b4a42389164618aac8f42e2f018cc9edaed/src/core/building-transform.js#L27-L78) | building frame and transforms |
| C | [src/core/road-shape.js L5-90](https://github.com/xbwtyz/Mappo/blob/0c068b4a42389164618aac8f42e2f018cc9edaed/src/core/road-shape.js#L5-L90) | polyline road editing |
| D | [src/core/district-model.js L6-65](https://github.com/xbwtyz/Mappo/blob/0c068b4a42389164618aac8f42e2f018cc9edaed/src/core/district-model.js#L6-L65) | district membership |
| I | [src/core/identity-verification.js L26-149](https://github.com/xbwtyz/Mappo/blob/0c068b4a42389164618aac8f42e2f018cc9edaed/src/core/identity-verification.js#L26-L149) | inventory and reservation verification |
| J | [src/core/identity-allocation.js L1-16](https://github.com/xbwtyz/Mappo/blob/d9618710c3c4b736466585f51ab893c685177b48/src/core/identity-allocation.js#L1-L16) | expanded allocation types |
| H | [src/core/accepted-edit-history-d01.js L32-88](https://github.com/xbwtyz/Mappo/blob/0c068b4a42389164618aac8f42e2f018cc9edaed/src/core/accepted-edit-history-d01.js#L32-L88) | history and high-water marks |
| X | [src/core/spatial-recovery-delta.js L51-145](https://github.com/xbwtyz/Mappo/blob/0c068b4a42389164618aac8f42e2f018cc9edaed/src/core/spatial-recovery-delta.js#L51-L145) | retirement/addition and delta |
| N | [src/core/road-provenance.js L1-26](https://github.com/xbwtyz/Mappo/blob/0c068b4a42389164618aac8f42e2f018cc9edaed/src/core/road-provenance.js#L1-L26) | provenance stamp |
| E | [src/core/spatial-recovery-dependencies.js L6-68](https://github.com/xbwtyz/Mappo/blob/0c068b4a42389164618aac8f42e2f018cc9edaed/src/core/spatial-recovery-dependencies.js#L6-L68) | typed dependency observations |
| U | [src/editor/building-application.js L127-231](https://github.com/xbwtyz/Mappo/blob/0c068b4a42389164618aac8f42e2f018cc9edaed/src/editor/building-application.js#L127-L231) | building access resolution |
| Y | [src/core/courtyard-access.js L127-148](https://github.com/xbwtyz/Mappo/blob/0c068b4a42389164618aac8f42e2f018cc9edaed/src/core/courtyard-access.js#L127-L148) | courtyard route context |
| Z | [src/core/reconciliation-policy.js L4-69](https://github.com/xbwtyz/Mappo/blob/0c068b4a42389164618aac8f42e2f018cc9edaed/src/core/reconciliation-policy.js#L4-L69) | legacy adaptation policy |
| K | [src/core/spatial-recovery-contract.js L7-79](https://github.com/xbwtyz/Mappo/blob/0c068b4a42389164618aac8f42e2f018cc9edaed/src/core/spatial-recovery-contract.js#L7-L79) | operation/permission flags |
| M | [src/core/reconciliation-demolition.js L46-143](https://github.com/xbwtyz/Mappo/blob/d9618710c3c4b736466585f51ab893c685177b48/src/core/reconciliation-demolition.js#L46-L143) | retirement scope |
| A | [src/core/reconciliation-preservation.js L28-125](https://github.com/xbwtyz/Mappo/blob/0c068b4a42389164618aac8f42e2f018cc9edaed/src/core/reconciliation-preservation.js#L28-L125) | independent preservation |
| RE | [src/editor/spatial-recovery-review-gate.js L116-176](https://github.com/xbwtyz/Mappo/blob/0c068b4a42389164618aac8f42e2f018cc9edaed/src/editor/spatial-recovery-review-gate.js#L116-L176) | one-use review/apply |
| TX | [src/core/identity-transaction.js L48-95](https://github.com/xbwtyz/Mappo/blob/0c068b4a42389164618aac8f42e2f018cc9edaed/src/core/identity-transaction.js#L48-L95) | atomic transaction preparation |
| BU | [src/core/reconciliation-budget.js L18-46](https://github.com/xbwtyz/Mappo/blob/0c068b4a42389164618aac8f42e2f018cc9edaed/src/core/reconciliation-budget.js#L18-L46) | parent budget |
| SC | [src/core/spatial-recovery-coordinator.js L73-150](https://github.com/xbwtyz/Mappo/blob/0c068b4a42389164618aac8f42e2f018cc9edaed/src/core/spatial-recovery-coordinator.js#L73-L150) | coordinated phases |
| CT | [src/core/reconciliation-context.js L8-89](https://github.com/xbwtyz/Mappo/blob/0c068b4a42389164618aac8f42e2f018cc9edaed/src/core/reconciliation-context.js#L8-L89) | affected scope |
| CA | [src/core/reconciliation-arrangement.js L37-269](https://github.com/xbwtyz/Mappo/blob/0c068b4a42389164618aac8f42e2f018cc9edaed/src/core/reconciliation-arrangement.js#L37-L269) | packing and compatibility caches |
| WK | [src/worker/spatial-recovery-worker.js L13-89](https://github.com/xbwtyz/Mappo/blob/0c068b4a42389164618aac8f42e2f018cc9edaed/src/worker/spatial-recovery-worker.js#L13-L89) | worker search and verification |
| WC | [src/editor/spatial-recovery-worker-client.js L142-171](https://github.com/xbwtyz/Mappo/blob/0c068b4a42389164618aac8f42e2f018cc9edaed/src/editor/spatial-recovery-worker-client.js#L142-L171) | cancellation |
| AL | [src/core/ares-search-ledger.js L43-125](https://github.com/xbwtyz/Mappo/blob/d9618710c3c4b736466585f51ab893c685177b48/src/core/ares-search-ledger.js#L43-L125) | serial task leases |
| AS | [src/core/ares-serial-search.js L53-154](https://github.com/xbwtyz/Mappo/blob/d9618710c3c4b736466585f51ab893c685177b48/src/core/ares-serial-search.js#L53-L154) | finite scheduling and stagnation |
| AR | [src/core/ares-candidate-retention.js L60-121](https://github.com/xbwtyz/Mappo/blob/d9618710c3c4b736466585f51ab893c685177b48/src/core/ares-candidate-retention.js#L60-L121) | candidate retention |
| AP | [src/core/ares-adaptation-scope.js L156-230](https://github.com/xbwtyz/Mappo/blob/d9618710c3c4b736466585f51ab893c685177b48/src/core/ares-adaptation-scope.js#L156-L230) | scope verification |
| RR | [src/core/spatial-recovery-road-adapter.js L648-718](https://github.com/xbwtyz/Mappo/blob/0c068b4a42389164618aac8f42e2f018cc9edaed/src/core/spatial-recovery-road-adapter.js#L648-L718) | metered verification and copies |
| PF | [src/data/project-format.js L180-240](https://github.com/xbwtyz/Mappo/blob/0c068b4a42389164618aac8f42e2f018cc9edaed/src/data/project-format.js#L180-L240) | native encode/decode |
| PE | [src/data/project-format.js L78-179](https://github.com/xbwtyz/Mappo/blob/0c068b4a42389164618aac8f42e2f018cc9edaed/src/data/project-format.js#L78-L179) | envelope and workspace |
| WS | [src/core/workspace-state.js L84-127](https://github.com/xbwtyz/Mappo/blob/0c068b4a42389164618aac8f42e2f018cc9edaed/src/core/workspace-state.js#L84-L127) | presentation state |
| RS | [src/data/recovery-store.js L11-82](https://github.com/xbwtyz/Mappo/blob/0c068b4a42389164618aac8f42e2f018cc9edaed/src/data/recovery-store.js#L11-L82) | recovery copy/token |
| UI | [src/ui/project-files.js L195-300](https://github.com/xbwtyz/Mappo/blob/0c068b4a42389164618aac8f42e2f018cc9edaed/src/ui/project-files.js#L195-L300) | staged import |
| MV | [src/data/migrations.js L10-69](https://github.com/xbwtyz/Mappo/blob/0c068b4a42389164618aac8f42e2f018cc9edaed/src/data/migrations.js#L10-L69) | historical chain and versions |
| TT | [scripts/development/research/ares-p7-budget-tournament.mjs L1-13](https://github.com/xbwtyz/Mappo/blob/d9618710c3c4b736466585f51ab893c685177b48/scripts/development/research/ares-p7-budget-tournament.mjs#L1-L13) | measurement process |
| TR | [scripts/development/research/ares-p7-treasury-tiers.mjs L1-17](https://github.com/xbwtyz/Mappo/blob/d9618710c3c4b736466585f51ab893c685177b48/scripts/development/research/ares-p7-treasury-tiers.mjs#L1-L17) | matched vs experimental budgets |
| TF | [scripts/development/research/ares-p7-border-broadening-terminal-frontage-register.mjs L14-43](https://github.com/xbwtyz/Mappo/blob/d9618710c3c4b736466585f51ab893c685177b48/scripts/development/research/ares-p7-border-broadening-terminal-frontage-register.mjs#L14-L43) | detached terminal frontage proof |
| CF | [scripts/development/research/ares-p7-border-broadening-combined-frontage-register.mjs L15-39](https://github.com/xbwtyz/Mappo/blob/d9618710c3c4b736466585f51ab893c685177b48/scripts/development/research/ares-p7-border-broadening-combined-frontage-register.mjs#L15-L39) | cooperative frontage research |
| TE | [tests/road-topology-reflow.test.js L21-125](https://github.com/xbwtyz/Mappo/blob/d9618710c3c4b736466585f51ab893c685177b48/tests/road-topology-reflow.test.js#L21-L125) | road edit/undo/save tests |
| TP | [tests/persistence.test.js L156-352](https://github.com/xbwtyz/Mappo/blob/0c068b4a42389164618aac8f42e2f018cc9edaed/tests/persistence.test.js#L156-L352) | portable and malformed input tests |
| TH | [tests/identity-history-replay.test.js L35-113](https://github.com/xbwtyz/Mappo/blob/0c068b4a42389164618aac8f42e2f018cc9edaed/tests/identity-history-replay.test.js#L35-L113) | allocation undo tests |
| CI | [docs/contributing/ci-policy.md L111-119](https://github.com/xbwtyz/Mappo/blob/0c068b4a42389164618aac8f42e2f018cc9edaed/docs/contributing/ci-policy.md#L111-L119) | full gate policy |
| CI2 | [docs/contributing/ci-policy.md L27-62](https://github.com/xbwtyz/Mappo/blob/0c068b4a42389164618aac8f42e2f018cc9edaed/docs/contributing/ci-policy.md#L27-L62) | desktop/standalone policy |
| BL | [scripts/build.mjs L1-47](https://github.com/xbwtyz/Mappo/blob/0c068b4a42389164618aac8f42e2f018cc9edaed/scripts/build.mjs#L1-L47) | standalone build |
| GOV | [AGENTS.md](https://github.com/xbwtyz/Mappo/blob/9d6e1a2f732d3be0913954253e98e05256b61901/AGENTS.md) | repository governance |
| CON | [docs/development/schema-12-constitution.md](https://github.com/xbwtyz/Mappo/blob/9d6e1a2f732d3be0913954253e98e05256b61901/docs/development/schema-12-constitution.md) | amended design record |
| AU | [docs/development/checkpoints/schema-12-ga05-migration.md](https://github.com/xbwtyz/Mappo/blob/9d6e1a2f732d3be0913954253e98e05256b61901/docs/development/checkpoints/schema-12-ga05-migration.md) | superseded migration audit |

## Completion limits and GA-07 input

All 113 historical IDs present once. Two legacy migration rows are explicitly excluded; retain scope amendment. Source evidence is preliminary; final 0.3.0 reference still pending, no exact-head qualification or performance results asserted. Major remaining uncertainties: canonical meters/coordinate convention, domain-specific native data shape, exact precedence and lifecycle rules, unified accounting semantics, all-engine integration and empirical thresholds. GA-07 should organize dependencies into shared implementation packages, define first native end-to-end slice, and distinguish release-critical work from B proofs. No implementation authority. Reconcile against qualified ARES source when separate work concludes.
