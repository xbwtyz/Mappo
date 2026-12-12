# RE-06 · The Final Race

**Decision.** Turnaround and coverage passed. The strict historical runner-time test failed. All five redistributed runs finished faster than the fastest of the six historical successes, but their median runner time increased by 0.49%. The mean also rose by 0.36%. The [F01 acceptance rule](../../plans/0.4x/royal-stewardship/F01-ci-scheduling.md) therefore does not support unconditional acceptance. This measurement batch leaves the draft schedule in place for owner review. The rollback boundary is below.

The median full qualification finished **4m 26s sooner (26.5%)** than the six historical successes. Median runner use changed by **+1.05 minutes** per successful run. The 6–9 minute goal remains unmet. No comparable ordinary UI pushes occurred in this series, so the 2–4 minute fast path remains unmeasured. Approval-to-green and local development time are outside these GitHub timestamps.

## What changed

Each triple gives minimum / median / maximum. Runner minutes sum every job's elapsed time once. Tail measures the interval from the last worker finishing through the end of the combined job.

| Scout sample | Runs | Turnaround | Runner minutes | Mean runner minutes | Median tail |
|---|---:|---|---|---:|---:|
| Historical successes | 6 | 13m 52s / 16m 44s / 22m 40s | 204.48 / 215.63 / 222.23 | 214.16 | 77s |
| RE-01 instrumented control | 1 | 19m 02s / 19m 02s / 19m 02s | 223.73 / 223.73 / 223.73 | 223.73 | 86s |
| RE-02 onward | 5 | 10m 42s / 12m 18s / 13m 38s | 205.10 / 216.68 / 220.13 | 214.93 | 59s |

| Batch and qualification | Turnaround | Runner minutes | Last worker | Verification | Node cases |
|---|---:|---:|---|---:|---:|
| RE-01 · [48896494615](https://github.com/xbwtyz/Mappo/actions/runs/48896494615) | 19m 02s | 223.73 | current-api-firefox | 66s | 1363 |
| RE-02 · [48900149917](https://github.com/xbwtyz/Mappo/actions/runs/48900149917) | 12m 18s | 216.68 | palette-rp10-firefox-supplement | 67s | 1364 |
| RE-03 · [48903007313](https://github.com/xbwtyz/Mappo/actions/runs/48903007313) | 12m 04s | 220.13 | palette-rp10-firefox-connected | 47s | 1367 |
| RE-04 · [48904690958](https://github.com/xbwtyz/Mappo/actions/runs/48904690958) | 10m 42s | 205.10 | palette-rp10-firefox-irregular | 28s | 1368 |
| RE-05 · [48906736467](https://github.com/xbwtyz/Mappo/actions/runs/48906736467) | 12m 37s | 220.10 | palette-rp10-firefox-irregular | 35s | 1368 |
| RE-06 · [48908334542](https://github.com/xbwtyz/Mappo/actions/runs/48908334542) | 13m 38s | 212.65 | palette-rp10-firefox-irregular | 33s | 1368 |

The comparison starts at workflow creation and ends at combined job completion. It includes planning, queueing and cleanup. The [earlier baseline](royal-express-re01.md) used artifact timestamps, which omit some of that time. Use one clock throughout each comparison. The earlier 44.4% estimate compared two individual runs and should not be used as the campaign median.

The six historical successes use the earlier placement and span different product revisions. RE-01 is a separate control with identical playable bytes to every subsequent Express run. Each redistributed run used fewer runner minutes than RE-01, but that same-build control is a single observation. The different historical workloads and overlapping runner-time ranges prevent attributing the small increase to scheduling alone. RE-02 moved 41 groups, RE-03 changed ordinary feedback, RE-04 parallelized independent verification and RE-05 documented local practice. Only RE-04 onward includes both full-suite optimizations. Machine variability and these staggered changes limit attribution.

## Evidence and limits

- [Run totals](../metrics/royal-express-re06-runs.csv) and [all 615 jobs](../metrics/royal-express-re06-jobs.csv) use the Actions workflow listing and jobs endpoint with 100 records per page. Require 41 distinct jobs matching head, run and attempt. Each includes the planner, 16 Node shards, 23 browser workers and aggregate. The documentation-only route 48882957035 had no full batch and is excluded.
- [Group timings in milliseconds](../metrics/royal-express-re06-groups.csv) match every successful Express worker's timing JSON against the [assignment ledger](../metrics/royal-express-re02.csv). Match source, HTML digest, run, attempt, passing outcome and all 177 unique worker, engine and group combinations. Use original placement for RE-01 and scheduled placement thereafter. These are outer groups. The aggregate still validates the underlying receipts.
- Successful combined logs confirm 105 Node files, Chromium and Firefox, nine Scout witnesses and two representative trials. The native application and Native Qualification workflow stayed unchanged after RE-01. Case counts grew as CI regression tests were added.
- The historical window also contains [48865742487](https://github.com/xbwtyz/Mappo/actions/runs/48865742487), [48890301816](https://github.com/xbwtyz/Mappo/actions/runs/48890301816), [48892797354](https://github.com/xbwtyz/Mappo/actions/runs/48892797354). These failures consumed 570.87 runner minutes across 21 failed jobs including their aggregates. Keep them in the ledger and exclude them from successful turnaround comparisons. No listed batch was retried or cancelled. All 5 redistributed batches passed on attempt one. Different changes triggered the earlier failures, so this sample cannot establish a lower defect rate.
- Setup covers job start through test-step start. Test, upload and independent verification use their own step boundaries. Aggregate wait starts at the final worker finish. Blank cells indicate absent or inapplicable measurements. GitHub timestamps have second resolution. Runner time includes cleanup and excludes time awaiting a runner. It measures Native Qualification only, excluding the separate fast and security workflows, and cannot establish billed cost.

## Remaining constraint and rollback

The last browser worker finished 6m 11s to 8m 47s after the final Node shard on the redistributed schedule. The slowest browser assignment varies. Reducing Node work alone would leave that critical path intact. Keep the existing deadlines, worker limits and scenario inventory. Do not run synthetic qualifications to fill the sample.

For misplaced evidence or lost coverage, restore [RE-02](royal-express-re02.md) producers and readers together. For a reference-verification regression, restore [RE-04](royal-express-re04.md) sequential reconstruction separately. Preserve timing and failed-run evidence. The [local guide](royal-express-re05.md) and [ordinary routing](royal-express-re03.md) remain independent. No release or merge is part of this report.

## Rebalance analysis only

The browser lanes are the current constraint. If the 23 lanes could all finish at their average finish time, keeping the observed aggregation tail, the median would be 8m 59s from workflow creation. This idealized comparison ignores indivisible journeys, browser setup differences and machine variation. An eight-minute target needs more than moving a few groups.

I compared one to three whole Canvas supplement moves among existing RP-10 primary and supplement workers in the same engine. For each run, subtract the group's measured duration from its current worker finish and add it to its proposed worker finish. Keep every other timestamp and the aggregation tail fixed. Rank candidates on RE-02 through RE-05 by summed seconds saved plus twice the smallest saving to penalize slowdowns. The selected model moves three Firefox groups.

| Canvas supplement | From | To |
|---|---|---|
| 08D | Irregular | Supplement |
| 08E | Connected | Sparse |
| 09B2 | Supplement | Sparse |

Modeled seconds saved on RE-02 through RE-05 were 13, 63, 21 and 51. RE-06 was held out of selection. Its estimated saving was 57 seconds. The five-run median was 51 seconds. With 20% extra time for each moved group at its destination, the lowest saving becomes 0.4 seconds.

These estimates hold the amount of work constant in the base model. A move cannot establish lower runner use. Keep the 16/23 split for this comparison. Changing that split requires separate scheduling and setup analysis. The proposal has not been applied. For an eight-minute target, first model fewer Node shards and more browser workers within the same 39-worker ceiling. Include additional browser setup and duplicated fixture preparation in the runner-time calculation before considering a trial.
