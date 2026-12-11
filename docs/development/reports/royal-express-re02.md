# RE-02 · The Traveling Court

The owner approved redistribution on PR #165. The entry point is [336e7d0](https://github.com/xbwtyz/Mappo/commit/336e7d09812d27964c181d012296af8bca54ece6), [run 48896494615, attempt 1](https://github.com/xbwtyz/Mappo/actions/runs/48896494615). See the [177 measured groups and assignments](../metrics/royal-express-re02.csv) and [campaign decisions](../../plans/0.4x/royal-express/README.md).

## What moves

The schedule moves 41 whole groups. Unchanged groups keep their former workers. Each group retains its browser, input, action order, refusal cases, limits and evidence checks. The 16 Node shards, 23 browser workers, Grand, Scout's own three checks, fast routing, job deadlines and single-file build are unchanged.

| Source | Destination | Groups |
|---|---|---:|
| Six 2K imagery sessions | Six RP-10 primary workers, after closing the initial browser | 6 |
| Firefox API | Firefox Sparse runs the road witness and all twelve later Canvas API groups | 13 |
| Firefox Law | Firefox Blockers runs the seven Canvas law groups starting at 09B1 in execution order | 7 |
| Chromium Supplement | Chromium Village, Sparse and Connected share seven Canvas groups | 7 |
| Firefox Supplement | Firefox Village, Irregular and Connected share eight Canvas groups | 8 |

Primary workers finish RP-10 and its own timed receipt before the additional work. The Chromium Irregular worker launches Firefox for the connected imagery fixture. Use the session engine in the CSV. The 2K fixtures keep all six original engine and layout pairs. Existing browser and page isolation remains in place.

## Model and limitations

| Window | Observed before | Model with new assignments |
|---|---:|---:|
| Longest measured worker interval | 16m 38s | 8m 16s |
| Plan to last worker artifact | 17m 21s | 9m 00s |
| Plan to combined evidence | 18m 48s | 10m 27s |

For each worker, subtract outgoing durations and add incoming durations to its original interval. Repeat against the original plan-to-artifact times to retain the observed setup, queue and transfer overhead. Take the maximum, then add the original 87-second tail. The six-run [historical median](royal-express-re01.md) was 16m 30s. The model uses one instrumented run, so it cannot establish a repeatable gain.

Summed browser intervals are 165.68 minutes on both sides by construction. These exclude runner setup, Node, aggregation and other costs. Real contention, artifact sizes, browser startup and machine speeds can change. Account for all attempts and job times before claiming a cost saving. Use five or more normal subsequent comparable batches for the campaign decision. No extra timing-only runs.

## Checks and rollback

- The CSV records the original timing label, engine and proposed worker for every group. The scheduledReceipt column names only the 80 files managed by the new routing code. Empty cells keep their existing verification paths.
- Replayed all 23 original browser artifacts with the same bytes and attempt identity, relocating just the 41 scheduled receipts in a local copy. The full browser combiner accepted the layout. The original timing reports describe the old run only.
- Compared the 174 non-Scout calls with simulated producers on both schedules. Arguments and browser launches matched. The three Scout measurements stay in their original script.
- The focused schedule test rejects each missing, duplicated or misplaced managed receipt. The original payload validators still enforce case contents, source, HTML digest, engine and attempt. Hosted execution on the changed revision is the qualification gate.

Revert the RE-02 commit as a unit if coverage or isolation regresses. This restores the original placement and reader paths together and preserves RE-01 measurements. No save, runtime or distribution change is involved.
