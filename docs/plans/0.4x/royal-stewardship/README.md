# Royal Stewardship | Implementation guides

**Ratified 2026-12-11.** The owner approved the balanced contract, S01–S10, O1–O8 and campaign sequence. [RS-01](RS-01-protect-world-replacement.md), [RS-02](RS-02-recovery-status.md), [RS-03](RS-03-retain-drafts.md), [RS-04](RS-04-archive-domains.md), [RS-05](RS-05-warped-artwork.md) and [RS-06](RS-06-roads-and-limits.md) qualified. The owner authorized [RS-07](RS-07-qualification-parity.md) for implementation, publication on the existing PR branch and CI. See the [RS-07 record](../../../development/reports/royal-stewardship-rs07.md). Each later batch requires separate approval.

Use the guide for the authorized batch. The entry points are places to inspect, not a list of files that must change. Prefer the smallest change that passes all of the named controls. Keep every unrelated feature and prior approval intact.

## Start here

1. Verify [PR #165](https://github.com/Onyxiadust/Mappo/pull/165), its current SHA, the checked-out branch and the last applicable complete qualification. Read [AGENTS.md](../../../../AGENTS.md), [development rules](../../../contributing/development-rules.md), [coverage charter](../../../contributing/native-coverage-charter.md) and the current campaign checkpoint. A fast documentation push cannot qualify an executable.
2. The independent audit examined `48a3f1939fb78e4855a3af012ad06d71d775c685`, API 0.70.0. These guides also inspect `f66633a87688cd44118b290007eebb845482a6e6`, API 0.71.0 with [RCV-09B4](../royal-canvas-rcv09b4.md). Its theme2 feature accepts empty scatter sources. Painting happens later. Reproduce each finding on the actual entry head. If already fixed, keep a regression witness and avoid a second fix.
3. Follow I, II, III, IV and V in order. RS-07 planning can overlap I and II. Measure RS-08 after their integration. Compare RS-09 through RS-11 against that frozen baseline. Integrate them before structural changes. Reserve RS-14 for the combined candidate. F01 and F02 are deferred proposals outside the numbered sequence.
4. Before implementation, record the authorized scope, baseline, tests, risks, rollback and permission for remote actions. An owner approval for documents does not authorize changes to runtime behavior, contracts, CI or limits.

## Choose the batch

| Guide | User outcome | Entry condition | Audit IDs |
|---|---|---|---|
| [RS-01](RS-01-protect-world-replacement.md) | Protect a city before replacing it | First batch. Confirm O1 and O3. | D1, E2 |
| [RS-02](RS-02-recovery-status.md) | Show which city recovery can restore | RS-01 replacement policy agreed. O2 ratified. | D2 |
| [RS-03](RS-03-retain-drafts.md) | Retain scatter drawings when the city changes | RS-01 decision model defined. Preserve RCV-09B4. | E1, E2 |
| [RS-04](RS-04-archive-domains.md) | Match archive declarations to actual city contents | Preservation policy from RS-01 and O4. | D3 |
| [RS-05](RS-05-warped-artwork.md) | Keep warped stamps visible and out of exclusions | O4 and a preserved set of existing scatter saves. | R1 |
| [RS-06](RS-06-roads-and-limits.md) | Explain road overlaps and publish real limits | O5 confirmed. Existing road permissions remain unchanged. | G2, G4 |
| [RS-07](RS-07-qualification-parity.md) | Prove which code and behavior the tests cover | Plan early. Integrate after I and II and before RS-08. | A3, T3 |
| [RS-08](RS-08-benchmark-baseline.md) | Freeze the workload and measure response time | RS-07 evidence map and post-I/II comparison build. Confirm O6 and O7. | T1, T2, R2, R3 |
| [RS-09](RS-09-water-and-access.md) | Stop distant water consuming unrelated edit budgets | Frozen RS-08 fixtures and work counters. | G1 |
| [RS-10](RS-10-direct-movement.md) | Make direct movement practical at city scale | RS-08 baseline. Recheck the RS-09 water cases when integrated. | M1 |
| [RS-11](RS-11-navigation-and-memory.md) | Keep the camera responsive without changing the map | RS-05 projection controls and RS-08 measurements. | B1, R2, R3 |
| [RS-12](RS-12-geometry-dependencies.md) | Remove rendering dependencies from shared geometry | Integrated I–IV behavior and timing evidence. | A1 |
| [RS-13](RS-13-editor-lifecycle.md) | Give drafts one owner and commits one authority | I–IV integrated. Coordinate with RS-12 before changing shared imports. | A2 |
| [RS-14](RS-14-final-qualification.md) | Qualify the combined candidate independently | All authorized implementation batches integrated. Owner authorizes this assessment separately. | All 20 findings, including deferred dispositions |
| [F01](F01-ci-scheduling.md) | Balance CI work without losing coverage | Separate approval after RS-08 shows a persistent scheduling problem. | T2 |
| [F02](F02-generation-variety.md) | Separate seed variety from generator redesign | Separate product decision after stability work. | G3 |

## How to use the guides

For a single batch, read its failure example, trace the named paths, reproduce the behavior on the current build and write a focused regression before changing the implementation. Collect one normal and one invalid control. Fix only the agreed behavior. Recheck against the compiled application and report the remaining limitations. A handoff should let another developer replay the same action without this conversation.

| Campaign | Planning estimate | Main risk |
|---|---|---|
| I. The Keeper’s Promise | 5–10 engineer-days | Losing the prior session or clearing a valid draft |
| II. The Honest Map | 5–11 days for archive, bounds and guide | Changing content when older Schema 12 files reopen |
| III. The Proving Ground | 6–12 days | Giving credit to the wrong build or measurement |
| IV. The Living City | 15–30 days | Missing a real collision or submitting stale frames |
| V. The Workshop | 14–27 days | Altering trusted behavior during extraction |
| RS-14 | Estimate after RS-08 | Mistaking partial results for release approval |

Ranges overlap and are not dates or commitments. A new road law, CI scheduling changes, a generator redesign and any hardware upgrade are excluded. The principal release blocker is D1. Claims about stable exchange, large cities and smooth navigation also require their named evidence.

## Vocabulary for a new contributor

| Term | Meaning in this project |
|---|---|
| Accepted world | The last project the host published after validation. A visible preview can differ from it. |
| Draft, Review and Apply | A draft is unfinished input. Review checks a candidate and lists affected records. Apply checks that exact candidate and permission again before publishing. |
| Receipt | Evidence tied to a particular review or build. It cannot grant authority to a different revision. |
| Work units | Deterministic charges for engine operations. A faster machine can reduce elapsed time without changing the number of units spent. |
| Fixture and control | A fixture is a repeatable synthetic city. A positive control should succeed. A negative control must fail for the intended reason without damage. |
| Oracle | An independent expected answer, such as exhaustive geometry checks on a small world. Calling the optimized function twice is not independent evidence. |
| Canonical comparison | Compare saved meaning using documented ordering rules. Preserve vertex order and identifiers. Never erase a real difference by sorting everything. |
| Host, loader and artifact | The host publishes accepted state. The loader selects modules for a test. The artifact is the HTML the user actually opens. |
| p95 and DPR | p95 is the value at or below which 95% of the sample falls under the stated rank rule. DPR is the browser's device pixel ratio. |

## Local verification examples

Use a disposable working copy for builds and measurements. Run the ordinary build and artifact comparison from the repository root.

```sh
npm run build
npm run verify
```

For an example of a focused current-engine test using the registered loader, inspect the current runner first and substitute the relevant existing test file.

```sh
node --import ./scripts/development/native-current-tests.mjs --test tests/native-world-archive.test.js
```

A direct invocation without the loader can select different code. When the focus is a user-visible action, test the actual generated HTML in both browsers as well. Keep private saves, workstation paths, raw personal information and test-only hooks out of the shipped artifact. The documents themselves require no build.

## Ratified contract

| Clause | Binding requirement |
|---|---|
| S01 · Authority | One accepted world. Proposals, previews, visual caches and workers have no authority to publish edits. Apply independently checks the current base, intent, consent, affected records and final world. |
| S02 · Preservation | No automatic clearance, access loss, reconstruction, demolition or conversion to a more permissive edit mode. Preserve identity, ownership, authored work and monotone allocation. |
| S03 · Failure | On cancellation, refusal or exception, preserve the prior accepted project, history and recoverable draft. Clearly identify the blocker. A stale draft may be isolated for review and must never be applied to the wrong city. |
| S04 · Compatibility | Retain Schema 12 and supported native envelopes, versioned presets and packs, deterministic version-1 generation and the current public API contract. No Schema 11 or earlier migration. Any incompatible change requires a separate specification and decision. |
| S05 · Budgets | Preserve the 9,216-entity, 10,240-relation, 20 MiB archive, 32-entry and 16 MiB accounted history ceilings. Retain 2 million Review and 4 million Apply work units, all narrower limits, asset bounds and timeouts. No unmetered retries, hidden budget resets or bypasses. |
| S06 · Distribution | Keep one deterministic offline HTML for desktop Firefox and Chromium. No required service, CDN, third-party execution, GPU dependency, storage migration or worker architecture in this contract. |
| S07 · Evidence | Preserve existing tests, frozen references, rollback artifacts, source checks and security gates. Label historical comparisons separately. A passing test on the older implementation cannot establish current behavior by itself. |
| S08 · CI | Retain GitHub Actions, current worker counts and existing deadlines. Use focused local checks during development, exact-range routing checks where required, change-relevant checks for ordinary pushes and full applicable qualification for completed batches and sensitive changes. No new permanent lane or blanket Grand run by default. |
| S09 · Change control | At entry verify the live PR head, relevant instructions and qualification. If it advanced, identify touched assumptions and rerun affected controls. Stop only the affected work for a material contract conflict. Preserve unrelated approved work. |
| S10 · Release | A green batch is evidence for its named scope. New World completion, 0.4.0 release approval, merge, activation, publishing and deployment remain separate owner decisions. |

## Owner ballot

The owner ratified all eight decisions. Cite the decision ID when proposing an amendment.

| ID | Recommended decision | Consequence |
|---|---|---|
| O1 | Require explicit discard for unprotected changed work. Default to Cancel. | Generate, Open and Restore cannot erase a session through a single accidental action. |
| O2 | Keep recovery opt-in and preserve the current 1 MiB per-generation ceiling for this pass. | Make failures persistent and actionable. Expanding recovery storage requires a separate capacity proposal. |
| O3 | Save accepted state only. Keep pending drawings until Apply or explicit discard. | Report exactly which revision was prepared and what remains pending. No implicit commit. |
| O4 | Preserve previously admitted Schema 12 work. Use explicit compatibility handling for inconsistent domain declarations or changed scatter outcomes. | A new rejection or silent visual rearrangement of an existing city is unacceptable. Escalate incompatible cases before adoption. |
| O5 | Preserve current road admission and stricter widening rules for this pass. Warn when occupied widths overlap and explain widening failures. | Existing cities remain editable. A universal physical corridor rule requires a separate decision. |
| O6 | Make 2,048 buildings the reference editing workload with an explicit operation list. Treat record ceilings as storage limits. | No claim that every legal city at maximum capacity supports every edit. |
| O7 | Use the proposed 100 ms, 33 ms and 500 ms responsiveness goals as measured product targets. | Ratify reference machines and measurement protocol at RS-08 before enforcing hardware-sensitive claims. No noisy single-run CI timing gate. |
| O8 | Keep Canvas 2D and make structural changes in small, reversible steps. | No rewrite, GPU backend, broad bundler replacement, automatic CI expansion or new generator under this approval. |

## Shared qualification scenes and performance terms

Keep the same fixtures from baseline through final qualification. When a newly approved format requires a replacement fixture, preserve the prior one, document changes and rerun the comparator. No real owner saves without separate permission.

| Scene | Required action | Required observation |
|---|---|---|
| Q01 · Fresh session | Keyboard move, Apply, Generate, Cancel, Save, explicit discard | Old content and history remain until the authorized replacement succeeds. |
| Q02 · Competing operations | Malformed Open, overlapping reads, delayed Restore, new edit while waiting | No stale confirmation or delayed completion can overwrite newer work. |
| Q03 · Recovery | Boundary bytes, quota failure, interrupted write and previous restore | Visible protected identity, accurate status and usable manual backup. |
| Q04 · Draft | Paint, switch tools, mutate base, submit stale Review, recover and Apply | Drawing survives refusal. One accepted source and one reversible edit. |
| Q05 · Exchange | Load domain variants, transfer both ways between browsers, compare prior accepted fixtures | Content, dependencies, identity and versions remain intelligible and lossless. |
| Q06 · Warped stamp | Pan, rotate, zoom, exclude, save, reopen, undo and redo | Conservative bounds, no edge disappearance, no unexplained rearrangement. |
| Q07 · Road policy | Overlap, widen, split, shared junction, genuine conflict | The warning, permitted action and refusal describe the same policy. |
| Q08 · Sparse 2K | Long connectors, move, copy, split, rotate, restore | Report success by operation, effects, budget use and latency. |
| Q09 · Connected 2K | Direct and coordinated move, zero/three/four/five distant lakes, 11 waterfront actions | Distinguish externally composed inputs from ordinary user sequences. Preserve true refusals. |
| Q10 · Illustrated 2K | Functional access, bridges, water, scoped imagery, warped roof, painted ground, scatter, fitted/local cameras | Exercise cross-system behavior, startup, save, replay, navigation, hit tests and memory. |
| Q11 · Boundaries | Exact and over-limit records, history eviction, archive and artwork ceilings | Valid controls pass. Invalid inputs refuse without partial publication. |
| Q12 · Continuous session | Open, edit access, move water, alter artwork, paint, cancel replacement, export, Undo/Redo and reopen in the other browser | No restart between editing steps. Verify accepted state, pending work, protection, restored content and final appearance. |

**Fixture feasibility.** Count entities, relations, image pixels, bytes, scatter and history charges before locking Q10. If the intended combination exceeds a current limit, record the failed construction and obtain approval for a smaller supported scene or separate, explicitly labeled controls. Never quietly relabel a smaller city as 2K.

### Proposed measured targets under O7

| Metric | Target on agreed hardware | Meaning |
|---|---:|---|
| First visible input acknowledgment | p95 ≤ 100 ms | A visible response to the input. Measure completion separately. |
| Active navigation work | p95 ≤ 33 ms | Camera update, visible scene composition and draw submission. Track presentation delay separately. |
| Routine 2K Review | p95 ≤ 500 ms | Input to complete usable review of the named legal movement. |
| Routine 2K Apply | p95 ≤ 500 ms | Consent to visible accepted revision for the same cases. |
| Correctness | All mandatory cases | No averaging away refusals, lost data or failed oracles. |

- At RS-08 capture model, OS, CPU/GPU, browser build, hardware acceleration, viewport, DPR, power state, fixture hashes, action order, timer definitions and observed load. Keep shared CI timings separate from desktop reference measurements.
- Use at least three fresh sessions and 100 measured interactions per timed routine, scene, camera and engine where applicable, with warmups declared and reported separately. For frame profiling collect at least 300 warmed frames per selected display case. Record raw observations, median, p95, maximum, refusals and missing samples. Use nearest-rank p95. Do not pool the two engines or hide cold-start results.
- Run the full statistical comparison at the dedicated baseline and final assessments. Use smaller focused regression samples for ordinary development. Separate app work, input-to-display time, test driver time and forced pixel readback. Do not market a submission timer as displayed-frame latency.
- For water, bulk imports, large artwork, startup, Save, Open, Undo and Redo report their own distributions and work charges. The routine-movement goal does not automatically apply. Flag operations at or above 95% of a work ceiling for review. Flagging is advisory. A known legal mandatory action that exhausts work fails.
- Only propose a GPU experiment if reduced-detail, batched Canvas still misses the target, profiles attribute over half the frame to raster or compositing, and a separate parity and memory plan exists. A worker proposal must include clone cost, stale results and cancellation. Neither is authorized here.

## Delivery, rollback and approval boundaries

**Before each authorized batch**, present its exact scope, exclusions, current head, affected modules and formats, acceptance scenes, work and CI budget, likely regressions and rollback boundary. Reuse this contract for unchanged decisions. Explicitly identify any new permission needed for a push or hosted work.

**Before acceptance**, report the candidate SHA and artifact hash, observed behavior before and after, failed and skipped cases, evidence links, costs and residual concerns. A local pass may be reported immediately. Hosted qualification remains pending until the correct run succeeds. Do not claim coverage from a stale head. Compare all preserved behaviors, using canonical semantic equality when allocation counters or timestamps legitimately differ.

**On regression**, preserve the failed case and the last qualified artifact. Isolate or revert only the affected change through the authorized workflow. Never rewrite shared history, overwrite owner files or treat an old executable as a safe opener for newer saves. If a prior build cannot read the new data, block activation until a compatible recovery path is approved.

**Decision outcomes**

Accept the named batch, return it for correction, or record a specific owner-approved deferral with impact, safe fallback and revisit trigger. A deferral never changes a failing result into a pass. No deferral bypasses D1 or the standing protection rules.

## What to report at each handoff

| Field | What to record |
|---|---|
| Identity | Batch, entry head, candidate head, artifact SHA-256, active version and browser versions |
| Reproduction | Fixture hash, starting conditions, precise steps, expected and observed result |
| Safety | Rejected case, unchanged-world check, history and file-round-trip evidence |
| Performance | Counts, work charges, timings, variance and limitations where relevant |
| Coverage | Focused tests, hosted checks and links, missing scenarios and exact reason |
| Decision | Ready for review, blocked, or proposed restriction. State rollback and next unapproved work. |

**Approval boundary.** The owner may ratify the policy and sequence separately from authorizing one or more named batches. No automatic progression into the next campaign, deferred follow-ups or release. Keep the latest owner-approved policy authoritative if it differs from these planning examples.
