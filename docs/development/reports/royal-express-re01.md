# RE-01 · The Royal Stopwatch

[Campaign and rollback](../../plans/0.4x/royal-express/README.md) · [312 worker records](../metrics/royal-express-re01.csv)

## What sets the pace

The median wait from plan artifact creation to combined evidence creation was **16m 30s** in six successful Native Qualification Scout runs on PR #165. The range was 13m 23s to 22m 25s. This window excludes the initial trigger, planning and final cleanup. It includes worker queues and final evidence checks. These are observations before RE-01. No speedup is claimed.

All six runs used 16 Node and 23 browser workers on attempt 1. Sources differ across batches. The same schedule allows a historical comparison, although workloads and hosted machines vary. The last artifact identifies a candidate bottleneck. It cannot establish job finish order.

| Run | Plan to combined | Last worker artifact | Plan to last worker | Remaining seconds | Observed execution minutes¹ |
|---|---:|---|---:|---:|---:|
| [48887245888](https://github.com/xbwtyz/Mappo/actions/runs/48887245888) | 18m 12s | Firefox supplement | 1008s | 84 | 134.0 |
| [48879070992](https://github.com/xbwtyz/Mappo/actions/runs/48879070992) | 22m 25s | Firefox supplement | 1271s | 74 | 148.7 |
| [48870309016](https://github.com/xbwtyz/Mappo/actions/runs/48870309016) | 18m 24s | Firefox API | 1011s | 93 | 137.4 |
| [48857859862](https://github.com/xbwtyz/Mappo/actions/runs/48857859862) | 14m 48s | Chromium blockers | 807s | 81 | 126.2 |
| [48846443241](https://github.com/xbwtyz/Mappo/actions/runs/48846443241) | 14m 31s | Chromium blockers | 801s | 70 | 125.0 |
| [48837417213](https://github.com/xbwtyz/Mappo/actions/runs/48837417213) | 13m 23s | Chromium supplement | 731s | 72 | 136.6 |

¹ Sum of execution-step windows for 29 of 39 workers per run. The jobs listing exposed the planner and 29 workers. The artifact listing covered all 39 workers on each success. Missing timings remain blank. The sum is partial and cannot justify a runner-cost claim. First and last log lines bound observed activity. Subtract first log from execution start for observed setup, and execution start from next step for the test window. Browser re-verification precedes upload. Upload start to last log includes cleanup. Remaining seconds include worker cleanup, wait and aggregation. Never add these overlapping windows as separate costs.

The discovery sample also includes failures [48890301816](https://github.com/xbwtyz/Mappo/actions/runs/48890301816) and [48865742487](https://github.com/xbwtyz/Mappo/actions/runs/48865742487). Keep these rows for failure analysis. They have no successful combined interval. The subsequent [RS-01 correction run](https://github.com/xbwtyz/Mappo/actions/runs/48892797354) was still active at sampling and is outside the eight runs.

## Evidence for the next decision

In 48879070992 Firefox supplement spent 1,226 seconds between execution and re-verification out of 1,271 seconds to the worker artifact. The RP-10 render marker appeared at 21:30:29 UTC and Canvas checks continued until 21:47 UTC. Those markers give context only. The new timer measures each outer call directly.

Median plan-to-artifact times were 799.5s for Chromium blockers, 758s and 729.5s for Firefox and Chromium supplements, 689s for Firefox API and 661s for Firefox law. Village medians were 72s in Firefox and 83.5s in Chromium. Moving only one supplement cannot reliably deliver an eight-minute batch.

## Reading the next run

1. Match the source, HTML digest, run and attempt on all 23 browser artifacts. Find the summary in the combined job and the full list in each worker's royal-express-timing.json. Failed workers also emit partial timing to stdout. Exclude incomplete samples from comparisons.
2. Expect 177 measurements across Scout (3), primary (8), supplement (26), law (76), API including preparation (42), playability (12), blockers (4) and extra imagery sessions (6). Scout counts concurrent Reality work once. Use the recorded engine for imagery. Other time is the worker interval outside timed groups. Browser launches inside a group count toward that group.
3. Before proposing RE-02, collect complete job and step timestamps for every attempt using the paginated Actions jobs endpoint. Match run, attempt and head. Sum each job's finish minus start once, including failed attempts. Report worker totals and planner and aggregate separately. Keep missing queue times unknown. Compare with the existing Node reports.
4. Model moving independent Canvas groups to same-engine Village workers. Include browser setup and receipt collection. Also model the blocker and API workloads. Preserve every stateful sequence, fixture, engine, failure witness and artifact. Recheck the slowest remaining lane after each simulated move. Reject a proposal with missing evidence or increased runner time. Any assignment change needs separate approval.
