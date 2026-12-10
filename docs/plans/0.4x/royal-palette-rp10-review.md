# Royal Palette RP-10 — The Open Atlas Qualification

Owner-approved matrix · December 9, 2026 Pacific · Qualification pending

## Purpose and authority

Qualify the integrated Palette users actually edit: inherited styles, paint, roads, water, portable packs, local customization, history and offline recovery in one continuing city. Complete Royal Palette before beginning Royal Canvas.

Owner approved RP-10 against this matrix with “All green, approved for RP-10 against that matrix! Carry on homie, preserve all tests and limits, keep Canvas paused, and don't wait for CI.” This authorizes the bounded test/evidence implementation, branch push and qualification below; it does not supply acceptance evidence or authorize product-code corrections, Canvas, merge, release or deployment.

Owner subsequently approved the measured pressure amendment: edit at1.5 million Palette pixels; retain the81.25%-pixel profile for admission/recovery and atomic edit refusal. Every original allowance remains unchanged. Physical imagery pixels are additionally counted, and the near-limit target is3,407,872 total decoded pixels. Palette collections have local resource identity; they share the overall budget with physical imagery but do not automatically deduplicate a physical image record. Building/stamp resource sharing is checked explicitly. These expected high-load refusals replace only the original infeasible P1 high-load edit; ordinary positive journeys remain mandatory.

Repository `xbwtyz/Mappo`; branch `feature/new-world-native-foundation`; draft PR165. Reviewed tip: `2493d16126f29530fa44fead640d2d33c9b80fc4`. Runtime baseline: `e3005d0ae1e0ebcded5008e1795f6f572e99ca9b`, full qualification [48468207905](https://github.com/xbwtyz/Mappo/actions/runs/48468207905), 31 successful jobs including all16 Node shards, all13 browser lanes and aggregate. The documentation tip's qualification only ran its planner; it is not another full runtime run.

Governing sources: [Palette contract](royal-palette-contract.md), [Palette format](../../reference/PALETTE_FORMAT.md), [agent instructions](../../../AGENTS.md), [Coverage Charter](../../contributing/native-coverage-charter.md). Engine F, Schema12, API0.62.0 and offline single-HTML distribution remain. Freeze the actual execution candidate separately; reverify its identity and baseline evidence before implementation.

## 1. Scene matrix

Every row runs once in Firefox and once in Chromium against the same built HTML: **eight primary journeys**. These are new cumulative witnesses, additional to all retained suites.

| Scene | Buildings at start and finish | Required physical features | Required appearance setup | Runs |
| --- | --- | --- | --- | --- |
| S13 — Material village | Exactly13 | Inspectable straight/bent roads, dead end, T and X junctions, public access path, two overlapping conceptual regions; river, overlapping lakes with an island/hole, ocean patch; valid wood/stone/iron crossings | One existing image-bearing courtyard building and illustrated stamp definition sharing its resource; no initial Palette state | Both browsers |
| C2048 — Connected capital | Exactly2,048 | Connected fixture with verified road/access graph; admitted local feature area containing the same material probes as S13 | Same ordinary appearance inventory; localized probes plus whole-city camera view | Both browsers |
| S2048 — Sparse territory | Exactly2,048 | Sparse fixture with admitted separated districts and localized feature area; verify actual graph rather than label it fully connected | Same ordinary inventory; widely separated camera samples | Both browsers |
| I2048 — Irregular courtyards | Exactly2,048 | Irregular/holed footprint controls, valid access, mixed geometry and localized feature area | Same inventory, courtyard clipping/physical picking visible beneath Palette | Both browsers |

Reuse `functionalAssets2kInput`, current Palette fixture builders and existing water/bridge fixtures where valid. Compose a new admitted fixture rather than assuming that concatenating valid fixtures makes a valid city. Local feature areas add no buildings; all preparation occurs before the initial archive/hash is frozen. No primary action creates/deletes physical buildings. Report the number and location of genuinely irregular/holed footprints: an irregular control building does not mean all2,048 footprints are irregular. A sparse arrangement does not prove global connectivity.

Each frozen fixture manifest must include seed/generator revision, source/input SHA256, document/world IDs, building and per-kind entity counts, relationship counts, region polygons/order, named target IDs, permissions/locks, initial imagery/stamp inventory, initial archive bytes and full independent admission work. Every actual start and finish count is asserted. No substituted smaller scene earns2K credit.

### Ordinary material inventory

Pack A: all16 supported slots, plus an alternate `road.surface` and a distinct regional `ground.fill` recipe: **18 recipes**, two original64×64 raster resources shared across recipes. Pack B: same display name, different lineage, four contrasting recipes (`ground.fill`, `road.surface`, `water.lake.fill`, `bridge.stone.deck`) and two32×32 resources. Existing building/stamp art shares one32×16 resource. Initial installed inventory after A01–02:22 recipes, five resources,10,752 unique decoded pixels. Verify actual ownership counting; do not duplicate shared building/stamp pixels.

Use diagnostic grids/stripes with alpha, asymmetry and known metres per repeat so direction, seams, orientation and anchoring are observable. Declare all identities, resource bytes and revisions in fixtures. Pack A v2/v3 replace declared resource content and recipe values; v4 removes the city-bound ground recipe. Ordinary journeys remain below65,536 unique decoded pixels,40 effective recipe records and eight paint operations; these are fixture bounds, not new product allowances. Record actual peak library/override/retained/resource/paint counts rather than assuming a bound was met.

## 2. Thirty-action cumulative journey

Run the exact sequence below in every primary scene. Each numbered row is **one accepted Review/Apply transaction through the mounted UI**, with one history entry. File choice, selection, camera motion, preview, cancellation, export and assertions are not accepted actions. No API publication replaces player gestures. Read-only APIs, an independent Node mirror and test-only observation are allowed as witnesses.

| ID | Mounted user action | Required evidence immediately after Apply |
| --- | --- | --- |
| A01 | Import Pack A as a separate installed collection | Fresh local keys, exact pack bytes/recipes/pixels, no physical change |
| A02 | Import same-name Pack B as a separate collection | Distinct lineage/local identity; A unchanged; no name-based replacement |
| A03 | Apply A to city defaults; explicitly select the road recipe where ambiguous | All16 defaults in one history entry; missing/ambiguous selection cannot auto-guess; no altered libraries or geometry |
| A04 | Customize city ground opacity using its installed A recipe | Local override of the singly bound base ground recipe; installed base retained separately |
| A05 | Bind west region ground to A's distinct regional-ground recipe | West differs; city default/local override unchanged |
| A06 | Bind east region ground to B ground | Last applicable defined slot wins inside overlap; no physical region rewrite |
| A07 | Reorder overlapping region layers | Known overlap pixel/source changes; non-overlap and undefined slots remain correct |
| A08 | Bind west region road surface to A's alternate road recipe | One physical road shows regional sections without splitting or changing access |
| A09 | Bind east region lake fill to B lake material | Water crossing boundary changes appearance only; wetness/holes unchanged |
| A10 | Override a selected road with B road | Object wins over region and city; unrelated slots inherit |
| A11 | Clear that object's road override | Effective regional/city source restored, no copied fallback recipe |
| A12 | Reapply B road override to that object | Repeatable precedence and stable identities |
| A13 | Draw a concave decorative ground polygon | Actual pointer preview; accepted portable polygon source; paint under physical surfaces |
| A14 | Add a hole through the ground-paint controls | Hole exposes underlying material; no physical hole/wetness change |
| A15 | Add a disconnected polygon part to the same fill | Multipart source and separate visible coverage retained |
| A16 | Move that fill with numeric metre controls | All its parts/holes translate exactly; unrelated paint and physical world unchanged |
| A17 | Restyle that fill with an existing ground recipe | Geometry and operation identity preserved; declared material/pixels match |
| A18 | Paint a continuous brush stroke into a new top paint layer | Live world-metre cursor; bounded source samples; one entry for whole stroke |
| A19 | Paint a crossing stroke on that same layer across road and water probes | Correct compositing; road/water remain physically present and select normally |
| A20 | Erase a portion on the selected brush layer | Only prior paint in that layer is erased; lower polygon, road, water and buildings untouched |
| A21 | Repaint inside the erased area | Later paint remains visible; ordered replay agrees with source |
| A22 | Reorder the brush and polygon paint layers | Visible overlap changes deterministically; eraser remains scoped to its own layer |
| A23 | Customize opacity/scale of the singly bound B object-road recipe | B local override recorded; A and other scopes unchanged |
| A24 | Update A to v2, keeping its locally customized ground | Old base/local/incoming shown; keep-local is default; exact old local pixels retained when required |
| A25 | Update A to v3, explicitly choosing incoming ground | Explicit replacement accepted; B object customization and independent paint preserved |
| A26 | Update A to v4 removing the still-bound ground entry, explicitly retaining that entry | Retained recipe/resource closure; no dangling binding or silent fallback |
| A27 | Override one stone bridge deck with B deck material | Deck/stations/carrier/rights/locks unchanged; other bridge types keep their defaults |
| A28 | Override lake opacity through Palette | Underwater paint visibility changes as declared; island and wetness do not |
| A29 | Redraw the selected polygon using existing redraw controls | Exact documented replacement topology; other paint layers/brush source preserved |
| A30 | Remove that selected polygon fill | Only the selected fill disappears; no implicit resource retirement or physical deletion |

Ensure A04 truly creates an installed-library override rather than a copied recipe: its A base-ground recipe is city-bound only. Regions use the distinct regional recipe. Likewise A23's B road recipe has only its selected-object binding. Verify these actual consumer preconditions before claiming update-conflict coverage.

At A03 and after A07/A09/A22/A28, inspect named probes for every supported slot, region seams, crossing order, bridge types, holes and physical overlays. All16 slots must be rendered on applicable real targets, not just accepted as recipe data. Preserve the existing focused road/water witnesses in addition to these combined checks.

### Recovery and history, without resetting the journey

After A15, download the actual city and independently admit those bytes, but continue editing the original loaded city. After A30, Undo all30 actions back to the initial logical Palette/physical state, then Redo all30 to the exact accepted final state. Compare states using documented canonicalization only: allocation high-water marks may remain monotonic according to existing history contracts; never ignore content, relationships, resource bytes or authored metadata. Record allocator non-reuse separately. No extra accepted probe transaction may consume the two spare history slots during this sweep.

Then download the final archive, independently admit it and open those downloaded bytes in a fresh offline page with no separately installed packs. Compare canonical accepted content and exact recipes, bindings, paint, resource bytes and physical records. This reopen is a recovery continuation, not a fresh scene earning another30 actions. Do not claim history stacks survive Save/Open unless the current format supports them; complete the full Undo/Redo sweep before reopening.

### Cross-city export continuation

Each primary session exports the retained selected ground recipe and the selected A/B collection using actual download controls. Verify dependency closure and that exports contain no unrelated physical city IDs, geography, permissions, document payload or unrelated imagery.

Open a separately frozen13-building destination, with different document/world identities and a same-name preinstalled collection of another lineage. In that destination perform exactly four accepted transactions: D01 import the downloaded collection as separate; D02 apply imported pack defaults with explicit ambiguity choices; D03 import the same collection again as separate; D04 customize only one imported copy's city-ground appearance. Respect the existing export grammar's effective recipes and lineage rules; assert actual fresh destination-local identities. Verify the first and repeated copies and pre-existing destination library remain independent. Undo4/Redo4, then download/admit/reopen final destination. Destination setup and its four actions never count as edits in the source city.

Planned positive total: **8 ×30 =240 source transactions**, **8 ×4 =32 destination transactions**, **272 total**, with272 Undo and272 Redo traversals. Exports, recovery reopens, refusals, camera samples and retained earlier tests are reported separately. These are planned counts, not results.

## 3. Non-accepting checkpoints and adversarial matrix

| ID | Attempt / placement | Required result and scope |
| --- | --- | --- |
| N01 | Before A03: incomplete ambiguous choice, then preview/Cancel | No accepted change, allocation or history entry; prior image restored |
| N02 | Before A13: polygon preview then Escape/Cancel | Draft disappears; accepted state exact |
| N03 | Before A18: brush Escape, pointer capture loss, pointer cancellation and window blur | No accepted stroke or leaked tool ownership; synthetic fault injection labelled separately from trusted pointer actions |
| N04 | Before A24: update preview then Cancel | Original base/local resources/bindings and history unchanged |
| N05 | During A26 preview: choose removal of a referenced recipe | Review disabled or safe actionable refusal; explicit keep allows A26; no dangling references |
| N06 | Attempt removal of a live library/resource at final state | Safe refusal while any owner remains; exact resource/reference accounting |
| N07 | Stale pack read and stale Review after an intervening accepted edit | Stale result cannot publish; never roll back the intervening edit. Use a dedicated copy/branch of the admitted fixture, outside the30-action history |
| N08 | Malformed pack/collection, unknown required domain, missing resource, wrong slot, invalid numeric/alpha fields, duplicate/unsafe keys | Clear refusal before adoption; accepted document/allocation/history exact |
| N09 | Script/executable SVG or external URL masquerading as artwork/material | Rejected under closed grammar; no code execution or external HTTP(S) request |
| N10 | Locked/protected target: attempt unauthorized physical move/reshape while styled | Existing authority refusal; style selection never grants physical permission. Do not invent a blanket ban on visual edits of protected physical objects |
| N11 | Forge/miss/duplicate/reorder an action, wrong source/build/input/browser/scene/run/attempt, foreign/stale receipt, missing mirror or recovery flag | Independent receipt consumer rejects; no acceptance from self-declared booleans |
| N12 | Retained bridge-lock and boundary-warp regressions | Every existing unchanged witness remains required; compare deformation resource/placement bytes before/after Palette changes |

N01–06 run within each primary browser session without accepted edits. N07–10 run as separately labelled copies in both browsers, with independent Node adversarial counterparts where applicable. N11 is Node verifier coverage. N12 retains existing complete-gate coverage. Invalid actions do not inflate the272 positive count. An expected-positive failure remains a failure even if refusal was safe.

## 4. Separate resource-pressure profiles

Do not load all ceilings into the2K cities simultaneously. Use the13-building scene in both browsers for isolated pressure profiles, with independently admitted exact inputs and a separate ledger for which constraint becomes binding.

| ID | Proposed load and probes | Acceptance rule |
| --- | --- | --- |
| P1 — Decoded images | Target3,407,872 unique decoded pixels (three1024×1024 plus one512×512 shared resources, including all owners);81.25% of the4,194,304-pixel ceiling. Original compressed PNG sources each≤2MiB and dimensions/pixels individually valid. Share a resource across Palette and imagery; test removal/refusal and one material change | Exact shared accounting; bounded interaction and portable save/reopen under20MiB. Node boundary cases independently exercise exact pixel ceiling and +1 pixel before encoding; do not claim browser pixel-specific refusal if its archive scanner rejects first |
| P2 — Archive | Construct a closed-grammar valid city targeting90–95% of20MiB, using actual serialized supported data rather than arbitrary padding. Download/admit/reopen, then attempt an operation/import crossing the bound | Record achieved bytes and first binding constraint. If another gate prevents the target, report the coverage gap before acceptance; never call a smaller archive near-limit. Oversized input refuses atomically |
| P3 — Records/paint | Separately target90–95% of9,216 combined accounted records through supported libraries/recipes/paint, preserving10,240 relationship cap and all geometry/work bounds | Independent budget ledger and one valid remaining-headroom edit; refused overflow leaves state intact. If preparation/work limits bind first, report that instead of claiming record-ceiling success |
| P4 — Work/history | Realistic bounded style/brush operations with stage-work ledger; dedicated Node work exhaustion and32-entry/16MiB history-boundary cases; mounted representative refusal and documented history eviction/recovery | Review2M, Apply/replay4M, independent preparation/admission6M unchanged; no truncated stroke silently accepted; history follows current contract and is not promised infinite undo |

Preflight must settle achievable exact P2/P3 loads and fixture hashes before the final hosted run. Their target bands are proposed qualification goals, not assumed feasible evidence. An unreachable band needs a reviewed replacement coverage decision; do not raise limits, use unsupported metadata or weaken admission. Pressure sessions have their own measured positive/refusal counts, outside272. Test per-image dimension, pixel and encoded-byte boundaries independently; a generic resource error is not proof of every limit.

## 5. Visual and interaction supplement

Both browsers, S13 fixture: all16-slot grid, road dead ends/acute bends/T/X/mixed widths/mixed materials, world/surface/object anchors as supported, land/water/center shoreline sides, overlapping water and island holes, partial opacity, diagnostic overlays and courtyard artwork. Sample fixed cameras at zoom1/4/8 and DPR1/2; freeze viewport1800×1100 CSS pixels. Large primary sessions use DPR1 and near/far camera views. Include one2560×1080 ultrawide and one1280×800 layout smoke per browser on S13; these are interface checks, not extra2K qualification.

Observe repeat registration at known world points after a fixed pan-out/pan-back and zoom-in/zoom-back sequence. Compare same-browser repeated renders, semantic probes and justified edge tolerances; do not require exact antialiased pixel equality between browser engines. Explicitly record existing tight-bend overlap seams; distinguish documented limitations from incorrect layer order, missing fill, texture swimming or a false dry seam.

In isolated S13 continuations, use existing physical controls to move a styled road with its valid dependencies and reshape a styled lake bank, then Undo/Redo and Save/Open. Compare the actual changes to independent physical intent; Palette binding/pixel bytes remain exact and anchors follow the documented policy. These physical transactions are separately counted and do not contradict the primary journeys' no-physical-mutation invariant. Existing Imagery and bridge regressions remain required.

## 6. Measurement and acceptance

| Measurement | Sampling and report | Gate |
| --- | --- | --- |
| Review, Apply/replay, independent admission | Every accepted primary/destination action; per-action work spent/limit and separate Node engine timings | Positive action valid within unchanged stage caps; exact independent result |
| Input to canvas / next frame opportunity | Primary brush A18–21 and fixed camera round trip: five valid event samples per category per scene/browser, with event trust and instrumentation scope | All samples finite and correctly scoped; no unmeasured FPS/compositor claim; report raw values, median/p95 and sample count; five-sample p95 labelled low confidence |
| Pan/zoom | One cold route and three repeat warm routes per primary session, identical camera points/input sequence | Repeatable registration, no state mutation, no missing/error render; timing diagnostic only |
| Save/Open | Midpoint download admission; final source and destination actual download/admit/reopen | Exact canonical accepted content and pixels; offline portability |
| Resource peaks | Every accepted action plus each pressure profile; bytes, pixels, records, history bytes, work and headroom | All applicable current ceilings enforced; no double counting/hidden extra budget |
| UI/runtime health | Entire session | No uncaught page errors, unexpected external HTTP(S), stuck tool or unreviewed state publication |

Report browser versions, OS/runner, headless mode, hardware/renderer information actually available, DPR/viewport, cold/warm state and harness overhead. Browser hosts and independent Node mirrors measure different things. Compare identical retained/control routes only if a baseline is actually measured on the same environment; otherwise publish absolute values without a speedup claim. No new product latency threshold is proposed here: existing checked-in thresholds stay mandatory, and new timing series are diagnostic. Any new latency gate requires owner agreement before acceptance runs.

Functional pass: all planned mandatory positive actions, their independently checked effects, all expected refusals, every required recovery/history step, pressure coverage and same-run aggregate pass. No skipped required scene/action, mixed-source joins, missing receipt, timeout, safe-refused expected success or changed budget can earn final credit. Manual owner review covers readability and documented seams; an automated screenshot is not owner acceptance or a claim to Royal Canvas artwork quality.

## 7. Existing CI integration and scheduling

Candidate changes after approval are limited to fixtures, cumulative browser harness, independent mirrors/receipt validators, tests, existing lane/aggregate consumers, exact timing/inventory registrations and qualification documentation. No runtime/engine/format/permission change is preauthorized. Reproduce and report any product defect; obtain bounded correction approval before changing production code. Harness defects may be corrected within scope, retaining the first failed evidence and original intent. No new routine jobs, worker count change, deleted prior coverage, relaxed tests, raised budgets or Grand campaign.

Baseline lane wall times below come from run48468207905, latest attempt, including overhead and retained work. They are observations from one run, not predicted capacity guarantees. Schedule new groups by measured total load; witness browser identity is explicit and independent of a lane's historic name.

| Proposed host lane | Baseline seconds | Added primary group |
| --- | --- | --- |
| current-api-firefox | 469 | S13 Firefox + its destination continuation |
| current-api-chromium | 513 | S13 Chromium + destination |
| current-playability-firefox-edited-courtyard | 353 | I2048 Firefox + destination |
| current-playability-chromium-edited-courtyard | 355 | I2048 Chromium + destination |
| current-playability-firefox-connected | 435 | C2048 Firefox + destination |
| current-playability-chromium-connected | 391 | C2048 Chromium + destination |
| current-blockers-firefox | 504 | S2048 Firefox + destination |
| current-playability-chromium-sparse | 431 | S2048 Chromium + destination |

The existing Firefox sparse lane already took626 seconds; do not blindly append the new sparse session there. Pressure/visual/adversarial groups use remaining measured capacity across existing lanes, with explicit membership frozen before final CI. No pressure or visual case may disappear because its exact host lane is still undecided in this draft.

Preflight the exact planner/event/range and all13 retained browser workloads. Add targeted new-session duration measurements; combine them with actual retained lane measurements. Planning target is≤810 seconds per worker, leaving90 seconds against the unchanged900-second routine deadline; this is a scheduling guard, not a new product threshold or proof that a CI run will finish. Rebalance additive groups within existing lanes when needed. Keep each30-action session intact. If mandatory combined work cannot fit safely, stop and present measured alternatives before hosted qualification rather than lowering coverage or extending timeouts implicitly.

Launch the exact completed-batch `[native-batch]` full run without waiting unnecessarily. Independently verify all16 Node shards, all13 browser lanes, strict same-run/same-attempt combined evidence, Fast Checks and Security Sentinel. Required receipts join exact source/build/input hashes, engine, scene, action order and stage limits. Negative tests must demonstrate failure for forged/missing/foreign/stale evidence. A new candidate needs new exact-candidate qualification; green earlier runs do not transfer.

## 8. Deliverables and closeout

Deliver a scene/action coverage table with actual counts; frozen manifests and raw per-action/pressure/timing receipts; exact candidate HTML identity and deterministic build evidence; screenshots of the applicable material/region/paint/crossing probes; charts for work headroom, archive/pixel/record load and separately scoped timing; first-failure/correction log; complete hosted run/attempt links; known seams/resource tradeoffs and unresolved coverage; short owner hands-on checklist on the actual qualified artifact.

Closeout states separately: implementation complete, local evidence, hosted exact-candidate qualification, owner visual acceptance, and campaign accepted. Do not call RP-10 complete while any required item is pending. Preserve existing frozen artifacts. A harness revert does not change saved Palette grammar. No Canvas implementation starts during this campaign.

## Recorded bounded approval

“Approve RP-10 against this scene/action matrix: implement and qualify the cumulative tests, fixtures, independent evidence and retained-gate integration on the current development branch. Preserve every existing test, safeguard, format, permission and limit;16 Node shards,13 browser lanes,15-minute routine browser deadline and offline distribution. Resolve fixture admission/load and scheduling preflight before the final hosted run. Launch CI without waiting; report verified results and unresolved gaps. Product-code corrections require separate bounded approval. No Royal Canvas implementation, Grand, migration, merge, release, deployment or main/archive changes.”

## Owner-approved scheduling amendment —40-job capacity

Owner reminder: “dont forget we have40 shards.” The approved review matrix retained16 Node shards and13 browser lanes. Its original scheduling plan stacked each new journey into one of those13 browser workers. Available concurrency permits a better bounded design: retain all29 existing workers and add ten dedicated RP-10 browser lanes (eight source/destination journeys, one supplement for each engine), for39 concurrent test workers. Planner and aggregate run before/after those workers, respectively. The account scheduler remains responsible for other workflows' concurrent use; no claim is made that all39 start simultaneously.

Owner explicitly approved39 workers with10 dedicated RP-10 browser lanes. This CI scheduling amendment supersedes the matrix's13-browser-lane restriction. Preserve every existing job/witness,16 Node shards, all old lane assignments, all same-run/source/build/attempt checks and the15-minute per-browser deadline. The10 new lanes must be required by the independent combined gate, with missing/foreign/duplicate receipt negatives and exact registrations. No application allowance, runtime, save grammar, Grand, merge or deployment change. Dedicated lanes solve combined-load pressure; they do not excuse an individual journey exceeding its deadline. The old Chromium prototype measured1,215.8 seconds and is not qualifying. Harness-only changes remove redundant Save clicks and structured object transport; the revised isolated connected Chromium journey measured1,353.391 seconds and remains nonqualifying. See the separate bounded renderer-repair proposal; its runtime authorization remains pending.

Proposed additional lane IDs: `palette-rp10-{chromium,firefox}-{village,connected,sparse,irregular}` and `palette-rp10-{chromium,firefox}-supplement`. Future complete native qualification must preserve the admitted RP-10 coverage; do not silently drop these witnesses after this campaign. Review exact routing/planners and additive false-green tests before any push.


## Owner-approved renderer repair —2026-12-10

Owner approved the separate bounded repair proposal after the timing blocker. Change only conservative viewport rejection in the existing renderer and its maintained manifest; preserve uncertain/intersecting bounds, visual edge reach, full picking/validation, imagery/warp, water composition and overlays. Qualification adds immutable original-renderer pixel comparison in both browsers at DPR1/2. Preserve every earlier test and limit,39 workers and900-second browser deadline. Canvas remains paused. Earlier timing reports and interrupted prototypes do not qualify the repaired candidate.
