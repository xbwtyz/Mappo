# Royal Express II · Scaling Scout within 200 concurrent jobs

**Proposed for approval.** Start with **41 workers** on completed Scout batches. Keep the [RE-08](royal-express-re08.md) eight paired Node jobs and increase the browser matrix from 23 to 33. This gives 43 qualification jobs counting the planner and final verifier, which run before and after the workers. Fast Checks and Security Sentinel are separate. The 200-job figure is an owner-selected planning ceiling. Enterprise enrollment, shared capacity and actual simultaneous starts have not been verified.

The [repository transfer](https://github.com/Onyxiadust/Mappo/pull/165) fix and approved RE-08 trial stand alone. This study changes no running allocation. Use only existing standard Ubuntu runners and the pinned browser image. No larger runners, paid services, new credentials, billing changes or test-only reruns.

## What the measurements say

| Schedule | Node + browser | RE-02–06 median | RE-07 replay | Median runner min | Mean runner min |
|---|---:|---:|---:|---:|---:|
| Observed before pairing | 16 + 23 | 12m 18s | 11m 49s | 216.68 | 214.93 |
| RE-08 paired | 8 + 23 | 11m 25s | 11m 35s | 214.88 | 212.87 |
| Compact at existing width | 8 + 23 | 10m 34s | 10m 09s | 214.88 | 212.87 |
| Compact | 8 + 29 | 8m 47s | 8m 52s | 219.58 | 217.73 |
| **Reserve 40 seconds** | **8 + 33** | **8m 47s** | **8m 06s** | **222.72** | **220.97** |
| Balance by mean | 8 + 38 | 8m 47s | 7m 37s | 226.63 | 225.02 |
| Isolate nearly every browser group | 8 + 173 | 8m 47s | 7m 37s | 333.12 | 334.37 |

Only the first row was run. Runner statistics cover RE-02 through RE-06 and sum elapsed job time, including plan and final verification. They do not measure fees. RE-07 is a separate chronological comparison, seen when choosing the recommendation. It is not an independent confirmation of future performance.

**Why 41?** Compared with the 37-worker compact option, four more workers recover 46 seconds on RE-07 and improve the stressed median from 9m 35s to 8m 47s. Moving up to 46 saves another 29 seconds on RE-07 alone. Both widths have the same median on the five earlier runs. Keep the smaller of these two for the first trial. Splitting all 16 logical Node shards into separate jobs buys no wall time here. The paired jobs finish by 6m 15s in every base replay.

The recommended replay ranges from 7m 55s to 9m 29s across the six runs. The final workers are Firefox Connected playability twice, Firefox API twice, Scout once and Chromium Village once. Empty runners cannot shorten one long sequence. Keep the two Scout sessions with the stewardship check, the mixed input with its API consumer and every stateful journey intact. The 173-browser scenario is a sensitivity estimate only and assumes even individual Law checks could run separately. There are only 177 measured groups before joining dependencies.

## Owner decision on runner use

The existing [acceptance rule](../../plans/0.4x/royal-stewardship/F01-ci-scheduling.md) still applies. The recommended estimate exceeds both historical limits of 215.63 median and 214.16 mean runner-minutes. It adds 7.84 median runner-minutes over paired RE-08 for 2m 38s shorter median turnaround. To stay within both historical limits would take roughly 13 seconds of savings per browser job on average across all 33 jobs. No such saving has been demonstrated.

For a speed-first trial, propose a **225 runner-minute ceiling for both median and mean**, measured across at least five comparable successful normal batches. Require median turnaround at most nine minutes and better than the paired baseline, full evidence and no weakened checks. The stress estimate of 235.49 median runner-minutes would fail. Report all retries, cancellations and failures separately. If the owner keeps the original limits, retain RE-08 and consider the compact 23-browser layout after evidence support is ready. Do not activate the wider matrix without a decision.

## Proposed batches

### RE-09 · Make receipt placement explicit

Read the [177-row placement map](../metrics/royal-express-scale-map.csv). Start with the paired column. Use the original worker, actual engine and group together as the stable identity. Some groups share a name across scenes and some imagery engines differ from their worker label. Resolve every existing receipt to its producer and independent reader, including rows with a blank legacy routing field. Use distinct API, Law and supplement timing labels even when they share a worker. Preserve the exact ordered operations inside each group.

Extend the shared [schedule](../../../scripts/development/royal-express-schedule.mjs), [producer and verifier](../../../scripts/development/native-current-evidence.mjs) and [planner](../../../scripts/development/native-successor-regression.mjs). Verify one destination per identity and one producer per receipt against a separate frozen inventory. Replay a known-good set under both maps offline. Reject missing, duplicate, substituted, wrong-engine, wrong-scene, wrong-worker and mixed-source or mixed-attempt evidence. Keep RE-08 live until the new route passes. No changes to product code or Grand.

### RE-10 · Trial 41 workers

Switch Scout to the proposed column only after approval. Move 79 whole groups, comprising 60 already routed groups, six functional 2K journeys, two Hands On editing journeys and eleven checks currently attached to API jobs. The ten new jobs use Firefox for 001, 002, 004, 007, 008 and 009, and Chromium for 003, 005, 006 and 010. For example, Firefox Connected keeps the playability scene and sends its functional 2K journey to 009. Firefox API keeps its input and API sequence and sends the independent follow-up checks elsewhere.

Update the planner, browser matrix parallel limit and exact worker expectations together. Preserve all 105 Node files, 16 independent reports, 177 browser groups and 80 routed receipts at this baseline. Account for subsequent approved additions explicitly. Keep the 15-minute RP-10 limit, job deadlines, diagnostics, offline build identity, both engines and independent aggregate. Test a failed first Node shard, a missing browser upload and a duplicate receipt. Run the exact push planner and exercise changed journeys locally. Use the next authorized normal qualification for hosted evidence.

### RE-11 · Decide from hosted runs

Collect all job pages and reconcile job IDs, source, run, attempt, test counts, engine receipts and playable digest. From job intervals measure peak overlap and queue delay, separately from container setup, test duration, upload and the final tail. Check all 43 qualification jobs including the aggregate. A queued job counts toward elapsed time even if it uses no runner yet. Report the other workflows separately. Observing 41 concurrent workers would only establish that lower bound.

If the trial fails a coverage check, restore the paired matrix, map and corresponding producer and reader as a unit before the next batch. Keep the transfer fix. If turnaround or runner limits fail, revert the allocation and investigate the measured slowest group. If the same indivisible group dominates, time its independent cases first. Only propose splitting at a proven fresh-state boundary with unchanged assertions and fixture identity. Revisit 46 workers only if measured queueing and group placement justify it. Require separate approval for each batch.

## Reproduce

Run Python 3.11 or later from the repository root. The offline [model](../metrics/royal-express-scale.py) reuses the [RE-07 replay](../metrics/royal-express-re07.py), the RE-06 tables and [RE-07 job and browser timings](../metrics/royal-express-scale-re07.json) from [run 48911113734](https://github.com/Onyxiadust/Mappo/actions/runs/48911113734). The [798 rows](../metrics/royal-express-scale.csv) include both Node widths, controls and sensitivity results.

```sh
out=$(mktemp -d)
python3 docs/development/metrics/royal-express-scale.py "$out"
cmp "$out/royal-express-scale.csv" docs/development/metrics/royal-express-scale.csv
cmp "$out/royal-express-scale-map.csv" docs/development/metrics/royal-express-scale-map.csv
```

Balance places the longest average movable group first on the least loaded compatible worker. Compact prefers the RE-08 destination when it fits under the slowest fixed worker in each of five runs. Reserve lowers that packing target by 40 seconds to allow for variation. It does not add a sleep or change a deadline. Each new worker pays the observed median start delay, non-test cost and five seconds of additional setup. Stress uses 25 seconds and slows transferred work and paired Node tests by 10%. All scenarios keep the measured final tail. Larger artifact downloads, runner availability, fixture duplication and container contention could increase real time. No model result qualifies a build.
