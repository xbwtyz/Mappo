# F01 | Balance CI work without losing coverage

**Deferred follow-up** · Deferred proposal, outside RS-01–14
**Entry** — Separate approval after RS-08 shows a persistent scheduling problem.
**Findings** — T2
**Qualification scenes** — Q08 Q09 Q10

Read the [shared contract and evidence rules](README.md) before work. This guide follows PR #165 at `f66633a8`. Recheck the live branch before relying on symbols or fixture results. All paths below start at the repository root.

## Where to look first

- [`.github/workflows/native-successor.yml`](../../../../.github/workflows/native-successor.yml) — matrix size, worker deadlines, dependencies and final join.
- [`scripts/development/native-current-evidence.mjs`](../../../../scripts/development/native-current-evidence.mjs) and [`scripts/development/native-successor-regression.mjs`](../../../../scripts/development/native-successor-regression.mjs) — inventory, lane assignment, attempt identity and aggregation.
- [`scripts/development/royal-palette-rp10-browser.mjs`](../../../../scripts/development/royal-palette-rp10-browser.mjs) — distinguish a primary journey limit from a worker job timeout. [`scripts/development/native-push-routing.mjs`](../../../../scripts/development/native-push-routing.mjs) determines which push path applies.

## Question to answer

Would changing which browser lane runs a group of tests make the developer wait less without spending more total runner time or weakening the evidence? A late artifact could reflect a queue, setup, a slow test or upload. Treat each cause separately.

## Investigation and conditional change

1. Use at least five comparable completed batches from existing evidence. Record tier, source, attempt, lane, engine, job start and finish, setup, actual test execution, upload, aggregate wait and result. Keep retries and cancellations visible. A truncated first page of jobs cannot establish the whole critical path.
2. Compute elapsed turnaround from the chosen common start to aggregate completion. Separately sum worker execution time, including repeated work. Missing timestamps remain unknown. Do not multiply the longest lane by the runner count to estimate cost.
3. Identify the repeat bottleneck. If startup or queue dominates, moving tests might not help. If independent scenarios dominate one lane, model a reassignment using observed durations and the existing worker caps. Preserve stateful sequences, browser pairing, all fixtures and collected evidence.
4. Before any approved workflow edit, compare the old and proposed inventories locally. Count every case by scenario, engine, negative witness and artifact identity. Reject lost, duplicated or misassigned cases. Retain 16 Node shards, 23 browser lanes and all deadlines. Do not move slow cases out of mandatory coverage.
5. If independently authorized to implement the change, validate both ordinary and completed routing on the exact range. Gather at least five comparable subsequent batches during normal work. Compare medians, spread, failures, aggregate timing and total runner-minutes. Do not trigger extra expensive jobs just to populate a chart.

**Decision.** Keep a change only with repeatable shorter turnaround, no increased runner-minutes and complete evidence. Otherwise retain or restore the previous layout. If accounting is incomplete, report the measurement gap instead of claiming savings. Hand back the assignment comparison, job-level data and rollback boundary.

[All batches](README.md)
