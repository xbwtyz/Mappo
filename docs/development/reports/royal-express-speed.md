# Royal Express · Fastest Scout schedule

**Proposed replacement for the 41-worker plan.** Use 53 simultaneous workers, comprising eight paired Node jobs and 45 browser jobs. The planner and final verifier run separately, for 55 jobs total in Native Qualification. The [published Enterprise standard runner limit](https://docs.github.com/en/actions/reference/limits) is 500. The 53-worker schedule requires real capacity for those jobs to overlap. The owner requested a fresh qualification using the unchanged RE-08 configuration to measure runner availability. Exclude any superseded attempt from successful-run comparisons and retain its job timings separately.

## How fast could it be?

| Configuration | Median for RE-02 through RE-06 | RE-07 | Median runner-minutes |
|---|---:|---:|---:|
| Observed 39-worker schedule | 12m 18s | 11m 49s | 216.68 |
| RE-08 using 31 workers | 11m 25s | 11m 35s | 214.88 |
| Earlier 41-worker proposal | 8m 47s | 8m 06s | 222.72 |
| New splits with 46 workers | 7m 55s | 7m 47s | 226.97 |
| **New splits with 53 workers** | **7m 55s** | **7m 34s** | **232.45** |
| New splits with 64 workers | 7m 55s | 7m 34s | 241.07 |
| New splits with 80 workers | 7m 55s | 7m 34s | 253.60 |
| New splits with 96 workers | 7m 55s | 7m 34s | 266.13 |

Only the first row was observed. The rest are offline estimates. The comparison uses eight Node jobs for each new split option. The chosen schedule reaches the time of the longest uninterrupted playability scene plus its existing setup and final verification in **all six** base replays. No additional workers can improve those times with those scenes, start offsets and final steps held fixed. The model picked 53 over 46 for better finishes across individual runs and under stress. The six projections span 7m 10s to 8m 46s. These runs informed selection, so hosted validation is essential.

### Capacity is the first decision

In [RE-08](https://github.com/Onyxiadust/Mappo/actions/runs/48915537924), the first six workers began within four seconds. Each of the first six completions was followed by another start within two or three seconds. On December 12 at 02:03:25 UTC, two workers started after one finished, bringing the observed peak to seven out of 31 requested workers. This does not establish the account limit. Measure the whole run and compare it with organization-wide usage, other workflows, account restrictions and GitHub service status before expanding.

At a sustained **six** workers, even ideal packing would require roughly 39 minutes for 232.45 runner-minutes versus 36 minutes for 214.88. These are illustrative lower bounds before scheduling gaps, based on the older timings. With that throughput, keep RE-08 and prioritize reducing runner work. A larger matrix would add overhead. Canceling or rerunning cannot change the schedule in the current commit.

## Implementation order

1. **RE-09 · Prove the partition offline.** Start from the [placement map](../metrics/royal-express-speed-map.csv). Preserve the original worker, engine and group identity. The 177 original groups become 179 pieces because only two API groups divide. There are still 80 unique scheduled receipt names. Blank receipt fields refer to existing checks outside that routing ledger. Add independent expected identities for those checks. Keep runtime, Grand, Fast Checks and manual workflows unchanged.
2. **RE-10 · Split independent work.** In native-browser-scout.mjs, run Chromium and Firefox in separate jobs. Keep each Reality companion with its engine. Run RS-01 once on the Firefox worker. Reconstruct both engines’ Scout results and representative rotation evidence before calling the original validators. Prevent two workers from overwriting the same results file. In native-current-browser.mjs, assign operations 1–15 plus both mixed viewport sequences to one job per engine and 16–30 to another. Split after rotate-parcel-15. Preserve each operation’s import, consent, cancel, stale review, apply, undo, redo and reopen. Prove that the second job can reproduce the base fixture independently. Reassemble the exact ordered 30 workflows, both mixed cases and both controls for each engine and rerun all existing checks. Do not allow a partial result to pass alone.
3. **RE-10 · Wire the remaining jobs.** Add 19 browser jobs for existing journeys, 11 Firefox and eight Chromium. Together with one extra Scout and two extra API jobs, this takes the existing 23 to 45. Move both complete bridge matrices away from Law. Generate producer routes and verify them against the independent inventory. Reject missing, duplicated, mislabeled, cross-engine, cross-attempt and cross-build evidence. Preserve all six continuous playability scenes, the 12-cycle undo/redo sequences, every deadline and diagnostic. Keep 105 Node files, 16 independent reports and eight isolated pairs. Raise browser parallelism only with the complete planner, reader and test updates.
4. **RE-11 · Verify the gain.** Use standard Ubuntu runners only. Measure peak job overlap from start/finish intervals, queue delay, setup, processing, artifact transport, final tail and total elapsed runner time on normal qualifications. Compare five successful comparable runs, with failures, retries and cancellations reported separately. Require all evidence, lower median turnaround and no recurring queue regression. A sustained increase to 232.45 runner-minutes exceeds the previous proposed 225-minute budget. Treat that as an explicit speed tradeoff. No billing changes or larger runners. Restore the paired RE-08 route if speed or coverage regresses. Keep the repository transfer fix.

**Next speed opportunity.** Profile the continuous playability scenes and the independent final verifier. Firefox Connected determines four of six modeled finishes. Protect the single-session edit history while measuring redundant fixture setup, waits and repeated snapshots. Additional parallel jobs can help again once that bottleneck falls.

## Evidence and limits

[Model](../metrics/royal-express-speed.py) · [1,236 replay rows](../metrics/royal-express-speed.csv) · [Earlier model and measurement conventions](royal-express-scale.md)

Use Python 3.11 or later from the repository root. The script reads the existing committed measurements and uses no network or Actions jobs.

```sh
out=$(mktemp -d)
python3 docs/development/metrics/royal-express-speed.py "$out"
for file in royal-express-speed.csv royal-express-speed-map.csv
do
  cmp "$out/$file" "docs/development/metrics/$file"
done
```

The search tests 26–128 browser workers with eight or 16 Node workers. Fit placements to five runs by descending average task length, respecting engine and fixed group dependencies. Rank on worst and summed wall times across all six replays, then stressed worst and summed wall times, then worker count. RE-07 is a comparison run and contributed to selection. The 60/40 API time split is an assumption. RE-02 receipt substep totals for the two base halves were about 46/45 seconds on Chromium and 57/56 on Firefox, excluding mixed cases and unmeasured work. Keep mixed input on the first worker and allow ten additional seconds on the second for initialization. Stress uses 75/25, 25 additional seconds for API initialization and the earlier replay’s higher startup and movement costs. The model excludes new queue delays and increases in the final download and verification time. These are the largest risks to the estimate.
