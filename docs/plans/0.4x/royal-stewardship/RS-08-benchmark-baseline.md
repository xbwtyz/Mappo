# RS-08 | Freeze the workload and measure response time

**III. The Proving Ground** · Implementation proposal, no authority to start
**Entry** — RS-07 evidence map and post-I/II comparison build. Confirm O6 and O7.
**Findings** — T1, T2, R2, R3
**Qualification scenes** — Q08 Q09 Q10 Q11 Q12

Read the [shared contract and evidence rules](README.md) before work. This guide follows PR #165 at `f66633a8`. Recheck the live branch before relying on symbols or fixture results. All paths below start at the repository root.

## Where to look first

- [`scripts/development/royal-responsiveness-browser.mjs`](../../../../scripts/development/royal-responsiveness-browser.mjs) — follow the trusted input and draw clocks.
- [`scripts/development/royal-palette-rp10-fixture.mjs`](../../../../scripts/development/royal-palette-rp10-fixture.mjs), [`scripts/development/royal-palette-rp10-browser.mjs`](../../../../scripts/development/royal-palette-rp10-browser.mjs) and [`scripts/development/royal-palette-rp10-report.mjs`](../../../../scripts/development/royal-palette-rp10-report.mjs) — find scene builders, deadlines and receipt checks.
- [`scripts/development/royal-waters-2k-browser.mjs`](../../../../scripts/development/royal-waters-2k-browser.mjs) and [`scripts/development/royal-connected-fixture.mjs`](../../../../scripts/development/royal-connected-fixture.mjs) — waters2kInputs and buildUnitedCityDocument. See [`.github/workflows/native-successor.yml`](../../../../.github/workflows/native-successor.yml) for worker scope.

## What counts as a useful benchmark

A runner finishing a 15-minute journey says nothing about an individual click taking one second. Keep the existing completion and identity checks. Add separately interpretable user timings. This batch observes the baseline. It does not optimize the application.

## Work in this order

1. Record the exact build and HTML digest, browser version, headless or desktop mode, operating system, hardware, power state, display scaling, viewport, load and graphics acceleration. Agree on a reference machine before judging a desktop target. Put hosted CI measurements in a different table.
2. Freeze the sparse scene with long connectors, the connected water scene and an illustrated scene with functional access, bridges, painted ground, scoped imagery, a warped roof and scatter. Inspect real counts for each. Hash input bytes and the ordered action sequence. Store fixed camera transforms, target IDs and approved effects. Report a scene that cannot be constructed within today's limits.
3. Preserve small controls. With the connected builder use 1, 16, 64, 128, 256 and 288 tiles where supported, capacityAudit true as required. Count actual buildings. The audit measured 8 through 2,304. Use separate legal and over-limit admission cases. Large fixture assembly is not Generate time.
4. For editing measure event to first visible acknowledgment, event to complete Review, and consent to visible accepted state independently. Record work spent and refusals separately. For navigation record synchronous handler cost, frame submission and a presentation proxy separately. Two animation frames are a proxy. A synthetic wheel dispatch is not trusted human input.
5. Test actual and isolated cases. Compare fitted versus close camera, Artistic versus Physical, individual detail toggles, flat versus warped art and DPR 1 versus 2. Force pixel readback only in a labeled diagnostic pass. Use a no-observer comparison to estimate overhead. Capture used heap as a sample, not a leak or GPU memory diagnosis.
6. Run at least three fresh sessions per agreed condition. Collect at least 100 measured actions per applicable routine, scene, camera and engine combined across those starts, and 300 warmed frames per profiled display condition. Report cold samples and warmups separately. Alternate baseline and candidate order in subsequent comparisons. Restore identical starting state before independent trials. Keep cumulative journeys separate.
7. Sort valid times ascending. Select the one-based observation at ceiling(0.95 × count). With 100 samples that is observation 95. Report total attempts, successes, refusals, timeouts, missing samples, median, p95 and maximum. Never assign a fast zero to a refusal. A failed mandatory operation fails correctness even if successful samples are fast.
8. Verify the reporting code with known samples. Of 100 samples, 94 at 20 ms and six at 750 ms give p95 of 750 ms. A median-only check would miss it. Repeat with one omitted result to prove the coverage warning works.

## Interpretation and ownership

Proposed p95 goals are 100 ms for visible acknowledgment, 33 ms for navigation work and 500 ms each for ordinary legal movement Review and Apply. Treat 95% of a work allowance as an advisory warning. Report startup, water, history, pack import, Save and Open on their own terms. A shared host missing a desktop target is a prompt to investigate. Do not raise deadlines, rebalance lanes or run a permanent 100-trial suite on every push.

For T2 record job start and end, upload and queue time when available. Artifact timestamps establish arrival order only. Hand this evidence to F01. Give RS-09–11 the immutable fixture identities, machine record, raw measurements, statistical procedure and known limitations.

## Contract acceptance checklist

- Freeze scene inputs, action order, clocks and comparator hashes from section 5. Record cold and warm timings, failure counts, charged work, memory methodology and observer overhead. Establish at least one named reference machine and both browsers before binding timing claims.
- Inspect existing worker completion and cost evidence. Identify avoidable duplication and the critical path. Do not redistribute jobs, increase concurrency or extend a deadline here.
- **Exit test.** Reproduce the direct/coordinated distinction, cumulative water headroom, fitted/local zoom gap and flat/warped draw control, or document why a newer head differs. Demonstrate a deliberately slow sample is flagged for review. Preserve valid fast controls. Record baseline distributions before authorizing comparative optimization claims.

## Required scene checks

| Scene | Action | Required observation |
|---|---|---|
| Q08 · Sparse 2K | Long connectors, move, copy, split, rotate, restore | Report success by operation, effects, budget use and latency. |
| Q09 · Connected 2K | Direct and coordinated move, zero/three/four/five distant lakes, 11 waterfront actions | Distinguish externally composed inputs from ordinary user sequences. Preserve true refusals. |
| Q10 · Illustrated 2K | Functional access, bridges, water, scoped imagery, warped roof, painted ground, scatter, fitted/local cameras | Exercise cross-system behavior, startup, save, replay, navigation, hit tests and memory. |
| Q11 · Boundaries | Exact and over-limit records, history eviction, archive and artwork ceilings | Valid controls pass. Invalid inputs refuse without partial publication. |
| Q12 · Continuous session | Open, edit access, move water, alter artwork, paint, cancel replacement, export, Undo/Redo and reopen in the other browser | No restart between editing steps. Verify accepted state, pending work, protection, restored content and final appearance. |

## Hand back the result

Record baseline and candidate SHA, HTML digest, browser versions, fixture, exact actions, expected and observed outcomes, refusal details and affected IDs where applicable. Attach the focused test command and result, retained regressions, remaining risks and applicable CI status. Do not count a skipped test as a pass. If a mandatory check fails, preserve the smallest failing case, isolate the change and leave the batch open. Never weaken an existing test to hide the failure.

[All batches](README.md) · Previous [RS-07](RS-07-qualification-parity.md) · Next [RS-09](RS-09-water-and-access.md)
