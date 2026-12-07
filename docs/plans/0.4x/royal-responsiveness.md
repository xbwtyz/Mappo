# Royal Responsiveness 01–10

Owner approved this bounded batch on 2026-12-07 Pacific: improve the maintained F engine, preserve every existing test and all limits, leave the rectangle contender untouched, and launch completed-batch qualification without waiting. No merge, release, deployment, migration or additional engine.

The exact baseline is qualified Fluency commit `4cd83b862d74ea95bb7691782e2572e2b8708e90`, run [47894189633](https://github.com/xbwtyz/Mappo/actions/runs/47894189633), compiled SHA-256 `b8845eae9fc04ec467f633671d46529b9e2362c94bfc3fc066657b540a3be9d4`. The baseline's 43 modules are read from immutable Git history for tests only; their hashes are verified. Only the byte-identical clock is shared to observe diagnostics. The pre-F rollback and all earlier historical controls remain unchanged.

| Operation | Implementation and evidence |
| --- | --- |
| 01 Browser baseline | Retain original qualified Firefox/Chromium API workflow timings. These are one sample per distinct workflow, not repeated latency trials. |
| 02 Input response | Add three actual 2K trusted-click trials per profile per browser to existing API workers. Observe final synchronous main-canvas draw and a two-animation-frame opportunity. This does not measure compositor presentation, FPS or guaranteed response latency. |
| 03 Cold Review profile | Four counterbalanced local paired samples for movement, copy and road width; record preparation, work and phase clocks with exact candidate identity. |
| 04 Preparation | One invocation-owned full structural scope shares immutable preparation traversal. The existing single 6M preparation meter per accepted revision still covers upgrades and repeat attempts. Light preparation avoids the extra scope. |
| 05 Review overhead | Skip redundant deep-freeze walks only for the exact child already deeply frozen by this invocation, or authenticated by its meter-owned full structural traversal. Other records still freeze recursively. |
| 06 Candidate scans | Pass changed roots from the same invocation's complete geometry/structure roster traversal to relationship validation. Retain uniqueness, binding, station, obstruction, access and semantic checks. No caller hint or stored proof. |
| 07 Apply overhead | Avoid repeating already completed deep-freeze walks; allocation-free prototype checks preserve every structural rule and charge. Reconstruction and exact reviewed-byte comparison remain. |
| 08 Proof boundaries | Review, Apply and replay retain fresh independent checks and phase meters. Tests cover mutation resistance, interrupted-scope cleanup, shared preparation exhaustion, malformed receipts and disconnected stations. No new cache, limit or receipt crosses phases. |
| 09 Sustained sessions | Existing actual 2K thirty-workflow matrix, 24 layout lifecycle cases and forty-edit/64-replay history session all pass locally; compiled public-API blocker protocol also passes. Existing mounted browser sessions remain required. |
| 10 Qualification | Add seven tests and all same-run browser receipts to complete qualification. Keep all prior tests, 16 Node shards, five current browser workers, timeouts and concurrency unchanged. Hosted acceptance remains pending. |

## Local observations

Four samples per operation on local Node v24.22.3/linux/x64, including diagnostic instrumentation:

| Operation | First Review median, baseline → candidate | Repeat Review median | Apply median |
| --- | --- | --- | --- |
| Direct movement | 870.4 → 720.3 ms | 237.1 → 225.3 ms | 655.8 → 655.8 ms |
| Functional copy | 865.0 → 687.3 ms | 224.5 → 202.0 ms | 763.0 → 759.5 ms |
| Road width | 741.2 → 732.0 ms | 455.7 → 506.7 ms | 878.1 → 853.9 ms |

Cold movement/copy Reviews improve about 17%/21% in these samples. Results are mixed: road-width repeat Review and some Undo/Redo timings regress. No universal improvement, statistical significance or browser latency claim is made. Movement/copy preparation work falls from 3,927,230 to 3,239,339. Movement Review falls from 1,152,116 to 1,118,846 units. Copy Review adds two metered collector units; copy Apply remains 3,822,474. Paired products and archives match exactly.

Raw final traces are lossless deterministic gzip JSON under `docs/development/metrics/royal-responsiveness-paired.json.gz`; summary and exact build seal are alongside them. Rejected experimental freeze-brand caching was removed before the sealed build and is not part of this batch.

## Acceptance, limits and rollback

Locally passed: seven new regressions; compiled current-engine protocol and receipt tests (12 total with the new tests); 59 law checks; thirty 2K workflows; twenty-four layout cases; forty mixed edits and all sixty-four retained replays. Actual browser click observations require hosted Firefox/Chromium execution, not synthetic probe simulation. The complete same-source/run/attempt gate must pass before certification. The new inventory has 94 files; seven additions use a conservative local scheduling estimate, not a fabricated hosted measurement. All original 96 performance registrations and partition hashes remain unchanged.

Limits remain Review 2M; Apply/replay 4M; preparation 6M; search 1.4M plus 600k proof reserve; history 32/16 MiB; archive 20 MiB/depth64/1.2M values/token4096; entities9216; relations10240; facts8192/2 MiB; numeric cache2048. No radius or authority change. No workflow job/timeout/concurrency changes. Rollback is an explicit revert to the qualified Fluency parent; no alternate playable selector. Stop for any required limit, safety, policy or scope change. This implementation record grants no merge or release authority.
