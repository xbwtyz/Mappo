# Royal Inquisition — owner-controlled exploratory CI

Status: v1 executed and qualified on 348fc6b; v2 candidate not authorized to run. Main registration 4051b79; owner confirmed environment setup; both v1 dispatches passed the environment marker and executed their suites. No authorization carries forward. Independent of normal Scout, Grand, release and PR routing. No automatic launch, no green/fire shorthand authorization, no retry without a fresh explicit owner decision. The owner selects the profile and initiates every dispatch. No external changes, local CI or speculative engine work.

## Activation (owner only)

The repository is public and the default branch is main. GitHub requires a workflow_dispatch definition on main; the working implementation remains on feature/new-world-native-foundation. Registration completed with ONLY .github/workflows/royal-inquisition.yml on main (4051b79); do not merge native development into main. The gate is unchanged in v2. Under Settings > Environments create royal-inquisition-owner, add xbwtyz as the sole required reviewer, allow owner self-review (the owner is also the only permitted dispatcher), disable admin bypass, and restrict deployments to feature/new-world-native-foundation. Set environment secret ROYAL_INQUISITION_ENABLED to enabled ONLY after protections are saved. This marker is a fail-closed setup check, not a password or proof of approval. The actual reviewer protection is a GitHub setting; an unprotected environment with the marker is not acceptable. Never create a repository-wide secret with this name. Do not expose other secrets to the test job. GitHub administrators and users who can alter workflow/protection settings retain inherent control; protect the registration and gate from unauthorized edits.

Each invocation: owner opens Actions > Mappo Royal Inquisition > Run workflow, selects development branch, selects depth and explicitly checks approval, then approves the pending environment review. Both actor and triggering_actor must be xbwtyz; rerun attempts are refused (fresh dispatch required). No push, pull_request, schedule, repository_dispatch or workflow_call trigger. A missing environment marker fails before source checkout. The test process sees no approval secret; read-only token, pinned actions/image, exact SHA, no credential persistence. No automated caller. Do not dispatch this workflow merely to qualify its installation.

## Bounded profiles

| Profile | Seeded engine cases | Random edit pairs per case | Mounted cases (Chromium + Firefox) |
|---|---:|---:|---:|
| focused | 4 | 12 | 2 |
| standard | 12 | 24 | 4 |
| deep | 24 | 36 | 6 |

One hosted job, 15-minute hard timeout, engine 600s and browser 180s subprocess ceilings (RI-2B). Existing 2M Review / 4M Apply work caps per operation; no extra engine budget. Profiles are caps, not guaranteed coverage after timeout. The case matrix does not imply exhaustive correctness.

## Gamut v1

Torture Chamber: deterministic seeded mixed building/parcel/region/settlement translations, arbitrary rotations, proportional and independent scaling, repeated undo/redo; four quarter turns and inverse group moves.
Mad Cartographer: overlapping territories, isolated functional construction with existing route search, duplicate-footprint refusal.
Clumsy Peasant: real mounted context overlap, preserved group, physical keyboard draft/cancel/commit, history and archive in offline Chromium/Firefox; desktop and (standard/deep) ultrawide.
Time Traveler: immutable Review/cancel, canonical equality after history and archive. Permanent IDs not rolled back for creation.
Royal Contradiction: one displacement vs two equivalent integer displacements, four quarter turns vs original.
Royal Accountant: per-edit charged work and elapsed time, p50/p95/max (observational timing, not a runner-speed pass threshold).
Royal Saboteur: wrong consent, stale review, protected movement, collision refusal and accepted state/history preservation.

Engine and browser evidence saved incrementally; failures retain seed, trace, accepted archive and screenshot where possible. A failed assertion makes investigation fail; no automatic correction. Retain minimal reproductions in ordinary regression tests only after review. Expand with access/road topology, long-distance movement, metamorphic geometry, UI fuzz, policy and stress cases as defects and needs warrant; v1 is bounded, not exhaustive. No new production API or engine.

## Investigation policy

Before proposing a run, state exact commit, profile and objective; obtain explicit authorization. Owner dispatch and environment approval are mandatory. Report completed/failed/missing cases, distinguish actual defects from faulty test assumptions, and do not treat a clean run as proof no bugs exist. Ordinary Scout continues unchanged; static security checks may inspect this workflow, not execute its exploratory suite.

## v1 evidence and Royal Inquisition II

Exact source 348fc6b592b3d15a043d37c7c0160fdedbf191a1: [Focused 47250804505](https://github.com/xbwtyz/Mappo/actions/runs/47250804505) passed 4 engine / 2 browser, 80 measured edits, 58s total; [Deep 47250967264](https://github.com/xbwtyz/Mappo/actions/runs/47250967264) passed 24 engine / 6 browser, 1056 measured edits, 99s total. Deep max 34824 Review / 69133 Apply work, p95 11ms. No recorded defects in these fixtures. v1 low-bit LCG sampling produced 288 translations, 288 rotations, 6 uniform scales, 282 independent scales in Deep, verified by static deterministic count. All reverted to the same starting pose and generated small worlds only.

v2 preserves the owner gate, job and subprocess ceilings, adds deterministic shuffled four-operation decks (Deep reversible target exactly 216 of each family), 432 additional persistent chain steps in Deep, city presets round-robin (8 each in Deep), signed axis displacements of 0.1/1/12/48/250m, mixed arbitrary rotations and mild cumulative scales. Clean chain geometry/relationship refusals are captured with seed, trace and diagnostics and make the investigation red for review, not automatically labeled bugs; Apply and integrity failures remain hard failures. An independent road cohort exercises functional access movement, width, split/merge, junction weld and crossings; validates unaffected records and reviewed effects. Browser cases add balanced physical keyboard attempts, cancellation, commits, history and a third viewport. Profiles remain bounded: focused 48 reversible + 24 chain / 8 keyboard; standard 288 + 144 / 32 keyboard; deep 864 + 432 / 72 keyboard. Network cohort is additional. Report per-family attempted/accepted/refused counts, presets, key counts, and exact coverage completeness; no green with missing coverage. v2 was partially execution-tested in RI-2B evidence below. No normal Scout tests added or investigative rerun launched. Further road shapes, functional rotations, multi-building transfers and real dense-city interaction remain future investigation targets.

## Error-only Royal Atlas (RI-2A)

Owner requested screenshots of errors only. Existing actual mounted failure captures are indexed alongside reconstructed engine error evidence. Engine failures retain the accepted archive at catch and the last recorded intent (not proof that it caused the failure); clean unexpected chain refusals retain up to 12 distinct representative accepted archives. All findings remain in JSON regardless of screenshots. Atlas uses the same compiled standalone in offline Chromium; it imports accepted archives, focuses a surviving implicated record if available, and attempts Review-only replay of clean refusals with no Apply. Replay outcomes are labeled; screenshots of accepted geometry are not rejected destination proof. Up to 16 engine images per run, hard failures prioritized, plus actual browser failure screenshots. No successful test screenshots. Outputs error-atlas.html and error-atlas.json in the existing artifact, incremental as captures finish; open HTML after extracting ZIP. A clean run has an index with zero images. Missing archives, replay failures, capture caps and timeouts may leave findings without images; evidence stays available and investigation failure status is unchanged. No workflow trigger, gate, timeout or production runtime changes. RI-2A executed as part of the first Deep v2 investigation; see RI-2B.

## RI-2B — Treasury of Time

Owner-dispatched [Deep 47253339271](https://github.com/xbwtyz/Mappo/actions/runs/47253339271) at b14db7d ended engine exit 124 (360s timeout), browser exit 0. Downloaded evidence verified 17/24 complete engine scenarios, all 17 passed, 612 reversible and 306 chain trials accepted, 153 network trials accepted, 1207 measured transactions, 0 recorded refusals/defects, 6/6 browser cases and 72/72 keyboard trials. Remaining seven not qualified. Measured edit intervals totaled 114.959s, max review 584575 / apply 723994; additional history, independent validation, archive and setup work consumed the remaining wall time. Error Atlas showed zero geometric errors but lacked explicit incomplete-run status. Correction retains identical engine work caps, profiles, single runner and 15-minute job cap; reallocates subprocess ceilings to 600s engine and 180s browser including Atlas (120s job overhead margin), eliminates redundant chain Review (applies exact same verified Review), adds atomic report/progress snapshots, passes engine exit to Atlas and labels incomplete runs as execution failures with no fabricated screenshot. No production change. No automatic rerun. Budget correction is unqualified until owner dispatches a fresh run. Main registration remains unchanged; selected development branch workflow supplies the execution definition.
