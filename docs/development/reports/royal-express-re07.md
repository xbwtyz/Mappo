# RE-07 · Royal Express II allocation study

**Recommend an 8 Node / 23 browser trial for RE-08, subject to approval.** Pair the 16 existing logical Node shards and move four complete Canvas supplement groups. This projects a median of **11m 25s**, down 53 seconds from the current 12m 18s. The median falls from 216.68 to **214.88 runner-minutes**. Keep the eight remaining slots unused. These are estimates from five earlier qualifications. RE-07 changes no running workflow.

[Model](../metrics/royal-express-re07.py) · [All 830 replay rows](../metrics/royal-express-re07.csv) · [RE-06 inputs and decision](royal-express-re06.md)

## The decision

The approval criterion is faster repeatable completion with complete coverage and no increase in runner use. The six historical success medians were 16m 44s and 215.63 runner-minutes. Their mean use was 214.16 minutes. Compare both runner statistics, including the newer [five-run sample](../metrics/royal-express-re06-runs.csv). The proposed trial has only **45 seconds of total runner time** to spare against the historical median. The stress scenario exceeds that limit, so this needs hosted validation before acceptance.

| Node jobs / browsers | Browser changes | Median finish | Median runner min | Mean runner min | Stress median runner min |
|---|---|---:|---:|---:|---:|
| 16 / 23 observed | Current schedule | 12m 18s | 216.68 | 214.93 | — |
| 8 / 23 | Node pairing alone | 12m 18s | 214.88 | 212.87 | 218.26 |
| 8 / 23 | Three RE-06 moves | 11m 46s | 214.88 | 212.87 | 218.59 |
| **8 / 23** | **Four targeted moves** | **11m 25s** | **214.88** | **212.87** | **218.69** |
| 6 / 23 | Same four moves | 11m 25s | 214.32 | 212.43 | 218.13 |
| 8 / 23 | 19 managed moves | 11m 24s | 214.88 | 212.87 | 219.11 |
| 8 / 24 | 25 managed moves | 11m 01s | 215.67 | 213.68 | 220.79 |
| 10 / 29 | 46 managed moves | 10m 54s | 219.93 | 218.14 | 227.70 |
| 11 / 28 | 36 expanded moves | 9m 53s | 219.33 | 217.53 | 226.20 |
| 10 / 29 | 43 expanded moves | 9m 53s | 219.93 | 218.14 | 228.12 |

Pairing saves setup. Browser placement determines turnaround. Eight jobs keep two shards per job and at least 206 seconds between the final Node and browser finishes in these replays. Six require some triples and save only another 34 runner-seconds at the median. Moving 19 groups buys about one additional second over four moves. The 10/29 expanded option buys 92 seconds over four moves but consumes another 5.05 runner-minutes. Its final run is limited by Firefox API. The fastest modeled median still misses the 6–9 minute target. Investigate reducing work inside browser groups before adding more workers.

## Trial specification

Use these logical shard IDs in order on eight separate Node jobs. Start each shard in a fresh process after the prior process exits.

| Job | First | Second |
|---|---:|---:|
| 1 | 1 | 9 |
| 2 | 14 | 5 |
| 3 | 11 | 13 |
| 4 | 6 | 16 |
| 5 | 8 | 10 |
| 6 | 2 | 12 |
| 7 | 3 | 4 |
| 8 | 15 | 7 |

Preserve every file assignment, independent report, upload name and source/run/attempt check. Attempt the second shard even if the first fails. Retain each failure and fail the job if either fails. Isolate output directories and check for leaked state between shards. The [planner](../../../scripts/development/native-successor-regression.mjs) and [timing code](../../../scripts/ci-node-timing.mjs) expect 16 logical shards here. A trial would add job pairing to the [workflow](../../../.github/workflows/native-successor.yml) and verify that the pairs partition all 16 exactly once. Keep 105 files, 16 reports, 23 browser workers and the final independent verifier. Keep Grand and ordinary fast routing separate.

| Canvas supplement | Engine | From | To |
|---|---|---|---|
| 08D | Firefox | Irregular | Supplement |
| 08E | Firefox | Connected | Sparse |
| 09B2 | Firefox | Supplement | Sparse |
| 09B2 | Chromium | Supplement | Sparse |

Change only supplement placement in the [shared schedule](../../../scripts/development/royal-express-schedule.mjs) for a future trial. The fourth move addresses Chromium Supplement after the three Firefox moves. Check the API and Law placements remain unchanged. Verify all 80 managed receipts and 177 groups, including the original engine, complete journeys and refusal cases. Retain every deadline, especially the 15-minute RP-10 journey limit. Exercise missing, duplicate, misplaced and mixed-attempt evidence before any push.

| Earlier batch | Observed | Four moves with paired Node | Projected final worker |
|---|---:|---:|---|
| RE-02 | 12m 18s | 12m 03s | Firefox Supplement |
| RE-03 | 12m 04s | 11m 01s | Firefox Connected playability |
| RE-04 | 10m 42s | 10m 21s | Firefox Edited Courtyard playability |
| RE-05 | 12m 37s | 11m 25s | Firefox Irregular |
| RE-06 | 13m 38s | 12m 41s | Firefox Blockers |

The proposed schedule improves all five replays. These measurements informed the proposal. Only subsequent normal batches can show how well it generalizes. Compare at least five comparable successful runs and include retries, failures and cancellations separately. Reject missing evidence, increased runner use or unrepeatable gains. Restore the original matrix and placement together on regression. No timing-only reruns.

## Reproduce and interpret

Run from the repository root with Python 3.11 or later and a fresh output directory. The script uses the standard library and reads only committed CSVs.

```sh
out=$(mktemp -d)
python3 docs/development/metrics/royal-express-re07.py "$out"
cmp "$out/royal-express-re07.csv" docs/development/metrics/royal-express-re07.csv
```

- Inputs come from the [jobs](../metrics/royal-express-re06-jobs.csv), [groups](../metrics/royal-express-re06-groups.csv), run totals and [receipt ledger](../metrics/royal-express-re02.csv). Use RE-02 through RE-06, attempt one, with the same playable digest. The observed control must reproduce all five wall and runner totals exactly. The sample predates RE-07. RE-04 introduced faster final verification, so each replay retains its own measured aggregation tail.
- The CSV contains 166 scenarios across five runs, including controls and overlapping schedules. Group by model, node and browser. Times ending in S are seconds. Divide runner seconds by 60 for minutes. Count each job once, including plan and aggregate. Round only after computing medians. These are qualification job durations, excluding separate workflows and billing rules.
- Keep each old Node test step intact. Assign the longest mean steps first to the least loaded job using RE-02 through RE-05. Keep the first N physical job start offsets and overhead. Charge each additional shard its measured upload and one second of invocation overhead. This assumes checkout, setup and build are shared and test processes have no persistent state. The original 16-job control retains its exact assignment.
- The managed search may relocate the 74 Canvas and six imagery groups. Expanded search also allows six functional 2K journeys and two Hands On editing journeys. These broader designs require new producer and reader support. Keep Scout, API preparation and its consuming API journey fixed. Move a group at most once, preserving its actual engine, including cross-engine imagery. The search seeds any new workers first, then greedily reduces the sum of sixth powers of worker finish times across RE-02 through RE-05 to penalize late workers. RE-06 is replayed using the same allocation. This heuristic cannot guarantee an optimal schedule.
- Reuse each worker's observed finish offset. Transfer measured group seconds between workers, keep the last-worker-to-aggregate interval and use the latest projected finish. A new browser worker pays that run's median browser start delay and median non-test job duration plus five seconds for extra launch and fixture work. For stress, replace five with 25 seconds and slow moved groups and multi-shard Node execution by 10%. These allowances are assumptions. Contention, cache behavior, fixture duplication, queued jobs and aggregate download changes remain uncertain.
