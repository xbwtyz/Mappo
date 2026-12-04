# Royal Inquisition — owner-controlled exploratory CI

Status: implementation candidate; **not run or authorized to run**. Independent of normal Scout, Grand, release and PR routing. No automatic launch, no green/fire shorthand authorization, no retry without a fresh explicit owner decision. The owner selects the profile and initiates every dispatch. No external changes, local CI or speculative engine work.

## Activation (owner only)

The repository is public and the default branch is main. GitHub requires a workflow_dispatch definition on main; the working implementation remains on feature/new-world-native-foundation. Register ONLY .github/workflows/royal-inquisition.yml on main after separate owner authorization (do not merge native development into main). Until registration it is not dispatchable. Under Settings > Environments create royal-inquisition-owner, add xbwtyz as the sole required reviewer, allow owner self-review (the owner is also the only permitted dispatcher), disable admin bypass, and restrict deployments to feature/new-world-native-foundation. Set environment secret ROYAL_INQUISITION_ENABLED to enabled ONLY after protections are saved. This marker is a fail-closed setup check, not a password or proof of approval. The actual reviewer protection is a GitHub setting; an unprotected environment with the marker is not acceptable. Never create a repository-wide secret with this name. Do not expose other secrets to the test job. GitHub administrators and users who can alter workflow/protection settings retain inherent control; protect the registration and gate from unauthorized edits.

Each invocation: owner opens Actions > Mappo Royal Inquisition > Run workflow, selects development branch, selects depth and explicitly checks approval, then approves the pending environment review. Both actor and triggering_actor must be xbwtyz; rerun attempts are refused (fresh dispatch required). No push, pull_request, schedule, repository_dispatch or workflow_call trigger. A missing environment marker fails before source checkout. The test process sees no approval secret; read-only token, pinned actions/image, exact SHA, no credential persistence. No automated caller. Do not dispatch this workflow merely to qualify its installation.

## Bounded profiles

| Profile | Seeded engine cases | Random edit pairs per case | Mounted cases (Chromium + Firefox) |
|---|---:|---:|---:|
| focused | 4 | 12 | 2 |
| standard | 12 | 24 | 4 |
| deep | 24 | 36 | 6 |

One hosted job, 15-minute hard timeout, engine 360s and browser 240s subprocess ceilings. Existing 2M Review / 4M Apply work caps per operation; no extra engine budget. Profiles are caps, not guaranteed coverage after timeout. The case matrix does not imply exhaustive correctness.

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
