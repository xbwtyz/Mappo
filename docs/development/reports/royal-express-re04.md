# RE-04 · The Frugal Steward

The owner approved RE-04 on 2026-12-11 Pacific. The entry point is PR #165 at e4b328193a1de6d267618f348232da0c421c7417. This batch measures overhead and shortens the final evidence check. Application behavior and the RE-02 browser schedule are unchanged.

## Measurement

The complete [RE-02 run](https://github.com/xbwtyz/Mappo/actions/runs/48900149917), attempt 1, provides all 41 jobs and 561 step records. The [baseline CSV](../metrics/royal-express-re04-baseline.csv) includes job and step timestamps, outcomes, source and attempt. Collect jobs with the Actions jobs endpoint using per_page=100 and verify total_count. Do not use the connector's first-page result as a complete cost account.

| Step | Samples | Median seconds | Summed seconds |
|---|---:|---:|---:|
| Checkout | 41 | 6 | 287 |
| Node setup | 41 | 3 | 87 |
| Browser container initialization | 23 | 23 | 571 |
| Browser dependency installation | 23 | 2 | 41 |
| Node build and verification | 16 | 0 | 3 |
| Browser build | 23 | 0 | 7 |
| Browser reverification | 23 | 0 | 6 |
| Artifact upload | 41 | 1 | 60 |
| Artifact download | 19 | 1 | 18 |
| Final independent verification | 1 | 67 | 67 |

Step timestamps have whole-second precision. A zero median means less than the recorded resolution. The three downloads in the final job took three seconds in total. All 41 jobs consumed 216.68 elapsed runner-minutes from job start through finish. That total includes overlapping jobs and differs from browser test time. These measurements describe one successful attempt. They do not establish billed cost or repeatable savings.

## Change

The final verifier previously reconstructed the mixed-city history and blocker reference sequences in series before checking the rest of the evidence. A local CPU profile assigned about 21.7 seconds to the first reconstruction and 26.5 seconds to the second.

Run those two source-derived reconstructions on two bounded Node threads within the existing aggregation runner. The main thread checks the other receipts concurrently. Both reference workers must return data and exit successfully before the core evidence can pass. A missing result, exception or unsuccessful exit fails the job. The caller terminates both workers on exit or failure.

The references still come from the checked-out source. Each invocation recomputes the histories. The threads never read browser artifacts or restore cached references. The original blocker reconstruction functions retain their implementation and exports. Returned reference metadata is small. The change adds no GitHub job or matrix worker.

Within one combine invocation, calculate the functional and imagery fixture identities once each and the four RP-10 fixture hashes once per scene. Reuse those values for the two browsers. Individual receipt checks, artifact identity checks, case inventories and validation limits remain in place.

## Decisions about other overhead

Retain the pinned browser container, package installation, full history, independent compilation and all artifact contents. Historical snapshot tests need Git history. Package installation and builds are already short. Upload and download times do not justify changing evidence retention or adding another artifact format. Container startup has a larger aggregate cost, but replacing the qualified browser environment would require its own compatibility work.

## Verification and rollback

Replay all 23 original browser artifacts through the old and new combiners. Compare the combined evidence bytes. Also compare the original verifier-call inventory and blocker reconstruction implementation. Test that reference workers fail on a missing message, an unsuccessful exit after a message, an exception and an unknown task. Retain the existing worker inventory, timing and receipt-placement tests.

A profiled local sequential replay took 72.9 seconds. Initial concurrent replays took 36.2 and 32.1 seconds and produced identical combined evidence. The unprofiled sequential control took 74.2 seconds. The latest concurrent replay took 32.1 seconds, about 42 seconds less. All three replay outputs matched byte for byte. Local results guide the change. Hosted step timings and subsequent normal batches determine the final performance and runner-cost conclusions.

Revert RE-04 as a unit to restore sequential reconstruction and repeated fixture-identity calculation. RE-02 scheduling and RE-03 fast checks remain independent. Merge, release and later batches require separate approval.
