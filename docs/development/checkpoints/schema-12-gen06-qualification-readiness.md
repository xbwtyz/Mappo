# Operation Genesis — GEN-06: Grand Qualification / readiness and construction contract

> **Open Kingdom — owner-approved API/moddability direction (2026-11-30):** Read [the Open Kingdom charter](schema-12-open-kingdom.md). Establish versioned public interfaces alongside native development, preserve one host and offline modular distribution, and pursue bounded declarative extension/generator/asset contracts. Arbitrary executable plugins remain excluded under D90 pending a separate explicit constitutional decision. No schema change or release authorization.

> **Controlling technical refinement (2026-11-29):** [Operation Royal Simplification](schema-12-royal-simplification.md) is the authorized one-pass correction to Genesis. Its eight refinements supersede conflicting proposed technical defaults (especially Adaptive Clearance replacing the earlier nondestructive Adaptive shipping default), not constitutional decisions or historical evidence. Read its acceptance crosswalk and NW-01a contract closure requirements alongside this document. The 96 prospective proofs remain; no tests or implementation authorization.
2026-11-29 local date. Proposed Mappo 0.4.0 / Schema 12. Parent 98891535194d3230651044eb70888503181393a6. Genesis specification closeout, not application authorization or release qualification. Read [constitution](../schema-12-constitution.md), [GA-06 source traceability](schema-12-ga06-traceability.md), [GA-07 blueprint](schema-12-ga07-blueprint.md), [GEN-01](schema-12-gen01-world-contract.md), [GEN-02](schema-12-gen02-relationship-contract.md), [GEN-03](schema-12-gen03-authority-lifecycle-contract.md), [GEN-04](schema-12-gen04-transaction-treasury-contract.md), [GEN-05](schema-12-gen05-native-persistence-integration-contract.md). **At no time during Schema 12 development are we concerned with migration of Schema 11 or older saves.** D85/D86 excluded; historical records retained; native fixtures only. No old-save adapters, conversion or compatibility gates.

## 1. Readiness decision and actual repository state
Read-only observation in this batch: main 0c068b4a42389164618aac8f42e2f018cc9edaed; PR #164 open, draft, unmerged, head 9239f4e360531c3f80fba5f947aa8bf5a395a3ee, base same main. Later ARES head is observed only, not qualified or included as audited evidence. Previous preliminary source evidence pinned to main and detached ARES d9618710c3c4b736466585f51ab893c685177b48. Active ARES work is independent; do not modify, merge, dispatch or interrupt it. No current CI qualification claimed, no tests or benchmarks run. All six Genesis chapters can be considered complete as proposed planning documentation upon archiving this record; implementation is BLOCKED pending final qualified 0.3.0 source reconciliation, contract/calibration closure and explicit owner approval. Planning complete does not mean field-level schema frozen, numerical caps proven or app ready.

## 2. Consolidated architectural contract and conflict resolutions
Constitution controls over technical proposal; later technical chapter refines earlier proposal only within approved scope. Retain one accepted world, native-only persistence, explicit typed relationships and stable identities, independently owned land geometry, granular authority, common coordinator and budget, actual mounted vertical slice. No competing authoritative city representation or separate engine commit paths. Existing code reusable as algorithms, not old-save compatibility. Decisions below are recommended concrete defaults under prior design delegation; require consolidated review before implementation.

| Seam | Consolidated proposed default / boundary |
|---|---|
| Identity and geometry | GEN-01 world-wide entity/relation namespace+counter; right-handed meters XYZ, screen Y flips once; localArea transforms; independent land polygons; derive footprints. Meter scale, precision bounds and per-domain sizes must be calibrated, not inferred from existing units. |
| Relations | GEN-02 intrinsic references stored only once, intentional typed edges, derived witnesses. Required functional slot distinct from provider. Optional membership/attachment can detach with authority. Road graph cycles legal; recursive ownership/composition/support invalid. |
| Port and edge registry | GEN-05 proposes stable local port keys and typed path/boundary locators; finalize exact syntax and split/merge remapping before enabling each type. No index retarget or duplicate point. Distinguish fixed entry, service and exact route. Store selected provider once; protection references authoritative intent rather than duplicate conflicting value. |
| Access rights | Explicit supported pedestrian modes, public/restricted/closed, unknown required rights deny. Rights independent of edit permissions; membership only grants traversal if declared. |
| Policy | GEN-03 sparse ordinary allow/deny, narrow over broad, incomparable equal deny; structural inheritance proposed above admin defaults, actual parent/edge effects checked separately. Both pre/post applicable scope anti-evasion. Hard locks union, explicit separate owner unlock revision. No provenance hard ban. Adaptive initial default proposed; user can configure retirement/reconstruction separately. |
| Lifecycle | Preserve IDs on genuine adaptation; explicit continuation and protection mapping for split/merge; new IDs for replacement/copy; no implicit cascade. Retirement independent of reconstruction. Exact undo restores IDs/locks, counters never decrease. |
| Transactions | GEN-04 one host-owned intent lifecycle, one root ledger incl discovery, search, independent verification, Review/Apply; distinct protected reserve buckets. Serial-first, bounded worker demonstration; sparse overlays only if parity and measured cost justify. Strict stale review; safe rebase B needs new review/grants. No implicit retry refill or first-worker-wins. |
| Persistence | GEN-05 envelope 1 proposed, project 12, workspace 2; native-only portable input, strict bounded duplicate-key parser and canonical logical world. Optional inert extensions preserved, unknown required semantics reject. Session-only accepted history proposed; no replay authority in files. Native recovery isolated, current/previous; localStorage fallback best effort, not cross-tab CAS. |
| Full-domain support | Initial mounted slice intentionally limited, not permission to remove existing water/terrain/defense/district/compound/building/generation capabilities. Final enabled kinds require reviewed concrete payload, validator and mounted workload. |
| Scope | A active integrated use; B minimal working demonstration, not assumed production rollout; C defer without speculative implementation. D85/86 excluded entirely. |

Cross-reference discrepancy discovered: GA-07 FL-01–10 and GEN-05 FL-01–07 use different numbering for the same integration sequence. Keep both historical texts, do not silently renumber their proof IDs. **Use GEN-05 FL-01–07 as canonical first-slice gate names going forward; GA-07 FL-08–10 remain historical follow-on cases mapped below.** The scope is not reduced.
| Canonical gate | GA-07 equivalent |
|---|---|
| FL-01 native generate | FL-01 |
| FL-02 render/select | FL-01 rendering portion |
| FL-03 edit/preview | FL-03 |
| FL-04 Review/Apply/Cancel | FL-04, FL-06 |
| FL-05 undo/redo | FL-05 |
| FL-06 native persistence | FL-02, FL-05 persistence portion |
| FL-07 failure paths | FL-06, FL-07, FL-10 |
| NW-05 road removal follow-on | GA-07 FL-08 |
| NW-07 demolition/open land follow-on | GA-07 FL-09 |

## 3. Mandatory baseline reconciliation gate (before implementation)
After owner confirms independent ARES completion, fetch current main, PR #164 and final qualified source identity read-only; verify actual merge/review status and exact required CI run/head/attempt/job set against then-current policy, not historic green message. Verify final 0.3.0 version/schema, source and compiled artifact identity, current AGENTS/development/CI policies, accepted host and native generator/renderer/editor interfaces. Freeze exact source SHA(s), explicit source roles, test corpus and benchmark artifacts with commit-pinned links. If final baseline not available, stop implementation planning at proposals; no interim active branch treated as qualified. No merge/release authority implied. Reconcile all GA-06 dispositions and dependency clusters with actual final source changes, particularly ARES orchestration, road/land independence, demolition/open land, shared treasury and reuse, lifecycle/identity, persisted geometry and supported editor domains. Record what changed, existing reusable modules, exact source/test evidence, conflicts and remaining unknowns. Preserve historical records and source; no old saves converted. D07 remains a genuine unknown in audited source, not an assertion existing units are meters.

Baseline artifact manifest: exact revision, application/schema/format/workspace versions, CI run/attempt/job names/results, standalone digest/parity, supported browser environment, benchmark scripts/version and seed corpus, exact intent/profile/limits, metering version and full outcome evidence, per-domain regression inventory. Report missing evidence as blocker or explicit scope review, not green. Owner hands-on test separate from CI. No duplicate local CI by default. Current policy's required job set reverify rather than hardcode stale six-runner or historical 18-job figures.

## 4. Preimplementation contract closure and calibration
Do not start code on vague unresolved fields or arbitrary safety limits. Proposed NW-01a documentation gate after baseline reconciliation: finish exact field/role/locator/action/lock/rights registry for first slice; list full-release domain rows with owner-reviewed closure milestone before enabling each; freeze native valid/invalid fixture definitions, exact world geometry and actual test intent; identify supported versions, extension semantics and native recovery/history behavior. Full release registry must be complete before final qualification. No unknown required kinds accepted at any stage. Resolve policy/default choices in section 2, including initial Adaptive, separate explicit unlock, session-only history, workspace version and fallback behavior. No scope widening under design delegation.

Numeric protocol: derive candidate meter scale from generator preset dimensions, road widths, parcel depths, entrances, building/defense sizes; test physical plausibility and roundtrip, no old-save scaling. Establish separate robust topology predicate tolerance, distance/area/angular clearance, snapping, transform error, z clearance, coordinate bounds, minimum feature dimension and vertex counts. Test near-degenerate, near/far-offset, repeated transformations, crossing/holes and UI zoom; exact canonical binary64 save/load, tolerance never hides topology/identity/validity difference. Specify versioned work-unit cost table, metered loops/copies/hash/verification and bounded calls; state/queue/task/candidate/repair/scope limits, memory/cache/history/worker bytes and reserve sizing. Native parser byte/depth/value/entity/edge/port/geometry/extension caps; baseline existing 20 MiB, depth64, 1.2M values, 6M validation work and ±100000 XY are evidence references, not final native promises. Start conservative; no limit removed to pass a benchmark. Worst-case legitimate input must fail safely or fit finite measured caps.

Some numerical calibration requires executable native fixtures, impossible to claim from document review. Proposed separate explicit bounded NW-01 calibration authorization after baseline and reviewed first-slice contract: only minimal fixture/validator/meter experiments needed to settle constants, no broad feature implementation or production version switch. Run GitHub CI only; exact artifacts and actual measurements. Before broader source implementation, owner reviews resulting numeric table, budget profiles and acceptance thresholds; do not use calibration permission to launch NW-02–10. If owner requires all numeric thresholds before any source work, use existing baseline measurements/read-only analysis and report unresolved native-only constants as blockers. No unbounded research marathon. Final release performance target frozen before optimization, not chosen after seeing winners.

## 5. Grand Tournament and measurement contract
Retain historical 100-scenario corpus and all recorded prior outcomes, exact seeds/morphologies, start geometry intent descriptions, selected movement targets/vectors, protections, profiles, budgets and evidence. Use equivalent native generation or explicit native fixtures constructed independently from documented scenario semantics, never load/convert legacy saves. Match scenario identity and intended geometry/function where possible; record equivalence checklist and deviations per case. If native geometry semantics fundamentally change case, separate noncomparable group and require explicit reviewed disposition; do not silently remove hard cases or pretend matched. Historical 8M/16M and later values refer to historical meter; re-evaluate equality only after cost-table comparison. No numbers from unverified active PR claimed.

Three cohorts: (1) first-slice fixed tiny native positive/negative fixtures; (2) complete matched historical tournament with full case/budget denominators and locked applicable verified wins; (3) native-only broader stress/failure cases dense/sparse/large, cross-region, compound/courtyard, protected/rights, topology, terrain/defense, two settlements and expansion. Separate training/calibration and frozen evaluation where feasible; freeze seeds, profiles, exact intent and implementation/meter version before evaluation. Report each scheduled case: executed/not executed, valid complete recovery or explicit refusal, failure reason, exact candidate verification, actual modified/retired/created IDs by kind and origin, protected preservation, open land and required function. Partial progress not success. Previously verified applicable wins must be retained; any regression requires explicit semantic/owner review, never quietly weaken gate. Missing execution/invalid result fails evidence completeness.

Measurement matrix: run matched serial strategy/cache/index variants at identical logical inputs, meter version, work/expansion and safety limits, objective, grants. Separate sufficient-budget semantic equivalence from fixed-budget outcome comparisons. Cache warm/cold declared; compare build/update/query overhead, memory and hit/miss cost not hit count alone. Full vs incremental independent validator same result including invalid/negative queries. Worker B fixed-round deterministic equivalence, actual wall and transfer overhead separate. Record browser/runtime/runner configuration and measurement noise; use repeated controlled runs where timing variable, median/p90 and sample counts, no incomparable speedup claim. Track root work spent/forfeited and phase slices including Review/Apply, first valid vs final chosen vs optional optimization, elapsed wall/phase, scope counts, bytes/copies/cache, completed recoveries/denominator and work per complete recovery (total work incl failures divided by complete successes; undefined if zero). Track separate user-visible latency and background diagnostic cost. Report zero unauthorized/invalid accepted cases as absolute gate, not average.

Proposed nonnumeric hard release gates: zero invalid accepted fixtures or unauthorized mutations; zero unresolved mandatory relationships in accepted state; exact native canonical roundtrip and identity/lock preservation; all applicable locked wins retained absent approved semantic disposition; all cases accounted; no unmetered budget renewal; exact-head full required CI and artifact parity; every A actually used and every B proven at bounded scope. Numeric latency/work/memory/recovery targets remain unmeasured pending section 4. Freeze thresholds before optimization using exact baseline and owner review: define max acceptable regressions and meaningful improvement in median/tail work and latency, memory limits, complete recovery floor, resource/verification reserve, browser responsiveness. No arbitrary percentage improvement or fabricated baseline. A budget cap is not a performance target. Failure to meet measured target is a blocker or explicitly approved scope decision, not invisible change to threshold.

## 6. Construction roadmap and exit gates
NW labels retain GA-07 meaning. Each package is a proposed bounded authorization, can split into focused qualified sub-batches, not permission to execute. Keep one implementation line based on qualified source; branch/PR/version policy at time of work. Every milestone uses actual integrated behavior, exact-head evidence and reversible commits. No source changes now.

| Batch | Scope / dependency | Required exit |
|---|---|---|
| NW-01 | Final baseline + approved native foundation/fixture/calibration (section 4); minimal identity/geometry/relations/policy/validator | Exact first-slice contract and numeric safety table, valid/invalid deterministic fixtures, reviewed thresholds/calibration result; no app-wide switch prematurely |
| NW-02 | Native host/adoption/allocator/portable and bounded history, generator native builder from computation outputs | Native generate/save/reopen exact data, fresh session, malformed/stale adoption refuses, no regeneration |
| NW-03 | Mount native renderer/query/selection and controls in existing app, no writable mirror | FL-01/02 actual native render/select and world/screen consistency, offline build, cancel |
| NW-04 | Minimal common coordinator/treasury, one real road move and dependent repair, exact Review/Apply | All FL-01–07, one atomic undo/redo, save/reopen/next edit, protected/cancel/stale/invalid paths; first major victory |
| NW-05 | Independent irregular land, holes, optional attachments and road independence | GA-07 FL-08, remove/move road without artificial enclosure, real constraints preserved, roundtrip/undo |
| NW-06 | Functional access alternatives, indirect/shared portals, conditional rules, ownership and bounded dependencies | Native courtyard/alley rebind, protected provider, independent region removal, valid isolated entity and mandatory refusal |
| NW-07 | Extend common authority, inherited policy, actor/actions, grants, lifecycle and retirement/reconstruction | GA-07 FL-09, explicit authorized authored retirement and locked generated survival, valid open land, split/merge/undo, late lock |
| NW-08 | Reunify qualified LARE/SRE/ARES strategies under same host/budget/verification | Actual complete multi-engine recovery, preserved applicable wins, no fresh engine root, finite failure/loop behavior |
| NW-09 | Efficiency, [Royal Foreknowledge](schema-12-royal-foreknowledge.md) and remaining A domains, shared facts, localized scope, landscape/defense/district/compound/regression, native recovery | Full-vs-incremental equivalence, matched cold/demand/warmup measurements including startup/idle/maintenance, measured results and full A domain registry/use; no silent feature loss |
| NW-10 | B demonstrations and grand qualification, scope freeze, owner review | Every A/B/C disposition, all required evidence, exact-head CI/build/browser; separate merge and publication approvals |

B proof bundles can share real workloads: world/geometry (D08/09/28/29/32), assets/persistence (D40/41/93/94), relationships/edits (D55/83/79B), performance (D15/18/21/76). D104 requires all demonstrated, not full product expansion. D20 streaming, D22 resumption, D32 advanced mesh, D43 permanent historical simulation deferred; no speculative implementation. D85/86 excluded, not deferred future obligation. No arbitrary plugin scripting, full transportation simulation, marketplace, distributed infrastructure, planetary geometry, permanent event store, phone/tablet routine QA or remote dependencies. Owner review needed for actual scope change, no scope creep disguised as bug fix.

**Royal Foreknowledge scheduling refinement (owner authorized 2026-11-29):** essential shared ID/reverse/bounds indexes introduced with NW-01–04 as actual use requires; bounded idle/adaptive warmup and end-to-end cost qualification in NW-09, not a new package. [Full warmup contract](schema-12-royal-foreknowledge.md) refines existing proof IDs with RF-C01–04. No persistent cache, new engine, schema change or implementation authorization.

## 7. Acceptance evidence and approvals
Every proof ID maps to actual test(s)/mounted workload, exact revision, result and evidence artifact; a proof plan is not test count or pass. One test can address multiple proofs, one proof may require multiple tests; do not count broad citation as sole coverage. Maintain status planned, implemented-unqualified, pass, fail, blocked, deferred, excluded; no 'pass' for documentation. Full exact-head regression and browser run under current CI policy; check all mandatory jobs/same attempt and actual execution counts, not just workflow green; no weakening checks or historical evidence. Existing schema-specific tests adapted under reviewed native contract, preserve historical archived tests/artifacts and coverage, no legacy conversion tests required. Actual hands-on owner validation of mounted workflow on supported desktop Firefox/Chromium as appropriate; distinguish automated evidence and manual. Report known blockers, deviations and performance uncertainty. No merge from green alone; separate explicit identified PR merge and release/Pages approvals. Rollback via reviewable commit or revert, preserve previous published build/archive; no destructive history rewrite.

## 8. Twelve additional prospective qualification proofs
| ID | Required evidence | Decisions |
|---|---|---|
| G6-P01 | Exact qualified 0.3.0 baseline, source/CI/corpus manifest and all 113 dispositions reconciled; no unknown silently promoted | D96,AC01,D107 |
| G6-P02 | Freeze native field/invariant/capability registry and meter/precision contract; verify enabled kind coverage and versioned extension rejection; no speculative fields | AC03–05,D07,D24,D33,D84,D90,D95,D108 |
| G6-P03 | Mounted FL-01–07 cross-engine workload and negative paths, real UI and standalone exact revision; every A has actual integrated use | AC01–02,D82,D97–100,D106 |
| G6-P04 | Native matched historical tournament manifest, all case/budget outcomes and preserved applicable wins; no old save conversion; independent validity | D101–103 |
| G6-P05 | Matched efficiency comparisons at frozen work-cost table and resource caps, distributions, peak bytes, first-valid cost and reserve cost; no lost locked wins | D14–19,D23,D74,D103 |
| G6-P06 | Deterministic repeated native generation/transactions and independent full vs incremental validator, including invalid changes and failure paths | D44,D76,D99–100 |
| G6-P07 | Every required B demonstration separately evidenced and minimal; no C feature implementation; scope freeze reviewed | AC01–03,D08–09,D15,D18,D21,D28–29,D32,D40–41,D55,D76,D79,D83,D93–94,D104–105,D108 |
| G6-P08 | Exact-head mandatory CI and compiled parity; Firefox/Chromium offline, owner hands-on acceptance, separate merge/release/Pages approvals | D106–107 |
| G6-P09 | Release evidence ledger complete with proof-to-test mapping, status and blockers; no acceptance based on paper designs or green unrelated head | AC02,D96,D104,D107–108 |
| G6-P10 | World expansion and settlement boundary edit independent of roads; meter-based dimensions validated physically, stable Y mapping and XY/Z occupation | D06–13,D32 |
| G6-P11 | Independent validation refuses invalid geometry; separately authorized repair only in detached transaction, exact effects reported and undoable | D33,D57,D69 |
| G6-P12 | Native field registry and real editor regression across landscape, terrain, water, defense, district, compound components and supported generation modes; no silent feature drop | D24,D26,D34,D39,D82,D98,D106 |

## 9. Complete consolidated decision-to-proof index
Generated from the 113 unique GA-06 historical rows and explicit decision references in all 84 GEN-01–05 proof rows plus 12 GEN-06 rows. Range references expanded inclusively; this is a planning linkage, not evidence of implementation or exhaustive semantic coverage. Source disposition from GA-06 unchanged (preliminary). A/B/C from GA-06 and constitution; mixed rows require only applicable proof, C portions deferred; D85/86 excluded. All active rows have at least one planned proof reference. Explicit links do not mean every aspect of broad decision is covered by each proof; refine exact test mapping at baseline/qualification. Process rows previously classified already satisfied are historical governance status, not a software test pass. Counts: A=91; B=15; C=1; A + C=2; B + C=1; A + B=1; C / excluded=2. 96 prospective proof IDs, none executed here.

| Decision | Level | GA-06 disposition | Planned proof references |
|---|---|---|---|
| AC01 — Three-tier implementation classification | A | Already satisfied | G6-P01, G6-P03, G6-P07 |
| AC02 — Mandatory working proof of architecture | A | Adapt | G6-P03, G6-P07, G6-P09 |
| AC03 — Prohibit unnecessary speculative infrastructure | A | Already satisfied | G6-P02, G6-P07 |
| AC04 — Separate persistent schema from runtime architecture | A | Adapt | G1-P10, G5-P08, G6-P02 |
| AC05 — Permit future incremental schema evolution | A | Already satisfied | G6-P02 |
| D01 — One world per project | A | Build | G1-P01, G5-P08 |
| D02 — Allow independent entities | A | Build | G1-P01, G2-P02 |
| D03 — Allow overlapping conceptual regions | A | Build | G1-P01, G2-P02 |
| D04 — Single primary administrative owner | A | Adapt | G1-P01, G2-P02, G3-P03 |
| D05 — Preserve contents on container deletion | A | Build | G1-P02, G2-P02 |
| D06 — Independent dynamic settlement boundaries | A | Build | G1-P02, G6-P10 |
| D07 — Use meters as canonical measurement unit | A | Unknown | G1-P03, G5-P16, G6-P02, G6-P10 |
| D08 — Expand beyond original world dimensions | B | Demonstrate | G1-P03, G5-P16, G6-P07, G6-P10 |
| D09 — Establish native XYZ world coordinates | B | Demonstrate | G1-P03, G5-P16, G6-P07, G6-P10 |
| D10 — Support local computational coordinate frames | A | Adapt | G1-P03, G1-P09, G5-P16, G6-P10 |
| D11 — Permit continuous floating-point coordinates | A | Consolidate | G1-P03, G1-P09, G5-P16, G6-P10 |
| D12 — Retain planar Cartesian world geometry | A | Adapt | G1-P03, G1-P09, G5-P16, G6-P10 |
| D13 — Share authoritative geometry across editing scales | A | Adapt | G1-P03, G1-P09, G1-P10, G5-P16, G6-P10 |
| D14 — Spatial partitioning | A | Adapt | G2-P07, G4-P13, G6-P05 |
| D15 — Benchmark and demonstrate adaptive indexing | B | Demonstrate | G4-P14, G6-P05, G6-P07 |
| D16 — Incremental dependency-driven computation | A | Consolidate | G2-P07, G4-P13, G6-P05 |
| D17 — Universal shared computational treasury | A | Consolidate | G4-P04, G4-P05, G4-P06, G6-P05 |
| D18 — Demonstrate parallel engine execution | B | Demonstrate | G4-P07, G4-P08, G6-P05, G6-P07 |
| D19 — Shared dependency-aware caching | A | Consolidate | G2-P07, G2-P14, G4-P15, G6-P05 |
| D20 — Accommodate but defer world streaming | C | Defer | Deferred — no streaming implementation |
| D21 — Demonstrate derived levels of detail | B | Demonstrate | G4-P16, G6-P07 |
| D22 — Implement cancellation; defer resumption | A + C | Adapt | G4-P06, G4-P17 |
| D23 — Mandatory computational instrumentation | A | Consolidate | G4-P22, G6-P05 |
| D24 — Shared geometry vocabulary | A | Consolidate | G1-P06, G6-P02, G6-P12 |
| D25 — Irregular and concave polygons | A | Adapt | G1-P06 |
| D26 — First-class holes and multi-part geometry | A | Adapt | G1-P06, G6-P12 |
| D27 — Independent virtual boundaries and physical attachments | A | Build | G1-P07, G2-P04 |
| D28 — Demonstrate optional shared boundaries | B | Demonstrate | G1-P08, G2-P13, G6-P07 |
| D29 — Demonstrate native parametric curves | B | Demonstrate | G1-P08, G6-P07 |
| D30 — Separate defining geometry from physical footprints | A | Adapt | G1-P07, G1-P10 |
| D31 — Local geometry and independent object transforms | A | Adapt | G1-P09 |
| D32 — Demonstrate vertical occupation; defer advanced meshes | B + C | Demonstrate | G1-P08, G6-P07, G6-P10 |
| D33 — Centralized validation and authorized geometric repair | A | Consolidate | G1-P06, G1-P09, G6-P02, G6-P11 |
| D34 — Entity-specific spatial constraints | A | Build | G1-P06, G1-P07, G6-P12 |
| D35 — Permanent world-wide unique entity identities | A | Adapt | G1-P04, G1-P05, G3-P11, G5-P02 |
| D36 — Distinguish modification from demolition and replacement | A | Adapt | G1-P05, G3-P11, G3-P16 |
| D37 — Explicit splitting and merging lifecycle policies | A | Adapt | G1-P05, G2-P12, G3-P11 |
| D38 — Lightweight provenance independent of permissions | A | Adapt | G1-P05, G3-P07 |
| D39 — Structural composition separate from organizational grouping | A | Adapt | G1-P05, G2-P12, G3-P12, G6-P12 |
| D40 — Demonstrate reusable asset definitions and instances | B | Demonstrate | G1-P05, G3-P16, G5-P14, G6-P07 |
| D41 — Demonstrate independent asset customization | B | Demonstrate | G1-P05, G3-P16, G5-P14, G6-P07 |
| D42 — Isolate provisional entities within detached transactions | A | Adapt | G1-P05, G3-P17, G4-P17, G5-P07, G5-P09 |
| D43 — Bounded retirement history; defer permanent historical simulation | A + C | Adapt | G1-P05, G3-P17, G5-P18 |
| D44 — Deterministic and collision-safe identity allocation | A | Adapt | G1-P04, G1-P05, G3-P16, G3-P17, G4-P08, G5-P02, G5-P07, G5-P16, G5-P18, G6-P06 |
| D45 — Common typed relationship contract | A | Build | G2-P01 |
| D46 — Mandatory, preferred and optional relationships | A | Build | G2-P02, G2-P05 |
| D47 — Alternative compatible functional providers | A | Adapt | G2-P03, G2-P04 |
| D48 — Indirect physical access | A | Adapt | G2-P03, G3-P13 |
| D49 — Entity-specific conditional relationship requirements | A | Build | G2-P03, G2-P05, G3-P13 |
| D50 — Bounded dependency propagation | A | Consolidate | G2-P06, G2-P07, G2-P14, G4-P13 |
| D51 — Relationship-specific cycle policies | A | Build | G2-P06, G2-P08 |
| D52 — Automatic coordinated relationship reconciliation | A | Consolidate | G2-P04, G2-P09 |
| D53 — Persist authoritative relationships; derive incidental relationships | A | Build | G1-P10, G2-P01 |
| D54 — Explicit relationship deletion and disconnection policies | A | Build | G2-P02, G2-P04, G2-P12, G2-P13 |
| D55 — Demonstrate bounded coordinated relationship alternatives | B | Demonstrate | G2-P11, G6-P07 |
| D56 — Relationship-specific protection and modification policies | A | Build | G2-P02, G2-P10, G2-P13, G3-P12 |
| D57 — Granular operation-specific permissions | A | Consolidate | G3-P01, G3-P18, G6-P11 |
| D58 — Hierarchical permission scopes | A | Build | G3-P02, G3-P03, G3-P04, G3-P18 |
| D59 — Inherit, allow and deny permission states | A | Build | G3-P02, G3-P03, G3-P18 |
| D60 — Deterministic precedence and explicit hard protections | A | Build | G3-P02, G3-P03, G3-P04, G3-P05, G3-P18 |
| D61 — Separate manual and automated authority | A | Adapt | G3-P06, G3-P18 |
| D62 — Provenance-based but configurable permission defaults | A | Adapt | G3-P05, G3-P07, G3-P18 |
| D63 — Configurable recovery permission presets | A | Adapt | G3-P08, G3-P18 |
| D64 — Demolition independent of mandatory reconstruction | A | Adapt | G2-P09, G3-P08, G3-P09, G3-P18, G4-P10 |
| D65 — Temporary transaction-scoped permissions | A | Adapt | G3-P05, G3-P10, G3-P18 |
| D66 — Explicit lifecycle permission inheritance | A | Build | G2-P12, G3-P04, G3-P11, G3-P16, G3-P17, G3-P18 |
| D67 — Combined entity, component and relationship permissions | A | Build | G2-P10, G3-P01, G3-P12, G3-P13, G3-P18 |
| D68 — Independent commit-time permission revalidation | A | Adapt | G2-P10, G3-P10, G3-P14, G3-P18, G4-P02, G4-P05, G4-P18 |
| D69 — Non-overridable mandatory world integrity | A | Adapt | G2-P05, G3-P09, G3-P13, G3-P15, G3-P18, G5-P05, G6-P11 |
| D70 — Common transaction coordination system | A | Consolidate | G2-P09, G4-P01, G5-P17 |
| D71 — Standardized engine input and output contracts | A | Consolidate | G4-P01, G4-P02, G5-P17 |
| D72 — Separate user intent, constraints and implementation strategies | A | Adapt | G4-P01, G4-P02, G5-P17 |
| D73 — Shared read-only snapshots and isolated candidate modifications | A | Adapt | G4-P01, G4-P03, G5-P17 |
| D74 — Adaptive recovery strategy scheduling | A | Consolidate | G4-P09, G4-P10, G5-P17, G6-P05 |
| D75 — Configurable candidate selection objectives | A | Adapt | G4-P10, G4-P12, G5-P17 |
| D76 — Demonstrate deterministic parallel coordination | B | Demonstrate | G2-P14, G4-P07, G4-P08, G5-P17, G6-P06, G6-P07 |
| D77 — Atomic cross-engine commitment | A | Adapt | G3-P14, G4-P01, G4-P05, G4-P18, G5-P13, G5-P17 |
| D78 — Unified cross-engine undo and redo | A | Adapt | G2-P12, G3-P17, G4-P01, G4-P20, G5-P17, G5-P18 |
| D79 — Conflict detection and demonstration of safe candidate reuse | A + B | Adapt | G2-P14, G4-P15, G4-P18, G4-P19, G5-P17, G6-P07 |
| D80 — Standardized completion and failure states | A | Consolidate | G4-P22, G5-P17 |
| D81 — Bounded iteration and circular recovery prevention | A | Consolidate | G2-P09, G4-P06, G4-P10, G4-P11, G5-P17 |
| D82 — Mandatory integrated cross-engine qualification | A | Adapt | G4-P01, G4-P22, G5-P17, G5-P20, G6-P03, G6-P12 |
| D83 — Demonstrate coordinated multi-entity and multi-operation editing | B | Demonstrate | G4-P21, G6-P07 |
| D84 — Separate application, project schema, portable container and workspace versions | A | Adapt | G5-P01, G6-P02 |
| D85 — Explicit Schema 11 to 12 migration — superseded | C / excluded | Defer | Excluded — no migration work |
| D86 — Legacy upgrade and backup — superseded | C / excluded | Defer | Excluded — no migration work |
| D87 — Portable self-contained project saves | A | Adapt | G5-P02, G5-P03, G5-P19 |
| D88 — Persist authoritative data only | A | Adapt | G1-P10, G2-P01, G3-P18, G5-P02, G5-P08, G5-P09, G5-P18, G5-P19 |
| D89 — Stable, validated serialization and deterministic round trips | A | Adapt | G3-P18, G5-P02, G5-P19 |
| D90 — Typed and namespaced extension data | A | Build | G3-P18, G5-P06, G6-P02 |
| D91 — Safe import with resource limits | A | Adapt | G3-P18, G5-P01, G5-P04, G5-P05, G5-P07, G5-P11 |
| D92 — Browser recovery and portable backup remain independent | A | Adapt | G5-P10, G5-P11, G5-P12, G5-P13 |
| D93 — Benchmark save size and optional lossless compression | B | Demonstrate | G5-P15, G6-P07 |
| D94 — Demonstrate portable reusable asset definitions | B | Demonstrate | G5-P14, G6-P07 |
| D95 — Forward-compatible evolution without blanket historical support | A | Adapt | G5-P01, G5-P06, G6-P02 |
| D96 — Baseline audit and decision traceability | A | Adapt | G4-P22, G6-P01, G6-P09 |
| D97 — Vertical-slice integration before breadth | A | Build | G4-P01, G5-P09, G5-P16, G5-P17, G5-P19, G6-P03 |
| D98 — Native Schema 12 preservation gates (amended) | A | Adapt | G5-P02, G5-P05, G5-P20, G6-P03, G6-P12 |
| D99 — Mandatory integrity and failure-path qualification | A | Adapt | G2-P06, G3-P15, G4-P02, G4-P07, G4-P17, G4-P20, G5-P04, G5-P05, G5-P07, G5-P10, G5-P12, G5-P17, G6-P03, G6-P06 |
| D100 — Determinism and independent validation | A | Adapt | G2-P07, G2-P14, G3-P18, G4-P13, G4-P22, G6-P03, G6-P06 |
| D101 — Preserve the Grand Tournament corpus | A | Adapt | G4-P22, G6-P04 |
| D102 — Measure useful recovery rather than research volume | A | Adapt | G4-P09, G4-P22, G6-P04 |
| D103 — Performance and scaling qualification | A | Adapt | G2-P14, G4-P03, G4-P09, G4-P15, G4-P22, G6-P04, G6-P05 |
| D104 — Prove each Level B capability minimally and independently | B | Demonstrate | G2-P11, G4-P14, G4-P16, G4-P19, G4-P21, G5-P15, G6-P07, G6-P09 |
| D105 — Keep Level C deferred and enforce scope control | A | Already satisfied | G6-P07 |
| D106 — Retain offline desktop distribution and existing CI safeguards | A | Adapt | G5-P03, G5-P16, G5-P20, G6-P03, G6-P08, G6-P12 |
| D107 — Require evidence-backed milestone exit and release separation | A | Already satisfied | G6-P01, G6-P08, G6-P09 |
| D108 — Stop at a bounded release scope | A | Adapt | G6-P02, G6-P07, G6-P09 |

## 10. Genesis closeout and next authorization
Planning chapters complete on documentation branch; not ready for implementation. Three explicit blockers: (1) final qualified 0.3.0/ARES baseline unavailable; (2) exact first-slice and full-release registry closure, physical scale, numerical tolerance/resource/meter/threshold calibration and default decision review; (3) owner explicit bounded implementation approval. Next action after independent ARES conclusion: reconcile baseline, produce reviewed NW-01a contract and bounded calibration scope, obtain separate approval before any code. If baseline remains pending, no re-audit treadmill or new speculative chapter; can discuss design choices with owner but do not interfere with ARES. No application source, main, CI, PR, release, deployment or legacy migration changes in Genesis. All 96 prospective proofs are unexecuted in this operation. The first implementation victory is the mounted FL-01–07 workflow, not another detached research marathon.
