# Royal Express

The owner approved starting Royal Express on 2026-12-11, bringing forward the scheduling investigation from [F01](../royal-stewardship/F01-ci-scheduling.md). Royal Stewardship is paused after RS-01. The entry head is PR #165 at `3f1215ee88d7209c25044a37fd494e5183e72aa8`. Keep the draft branch, wait for its active run before a qualification push and leave product behavior, distribution and release permissions unchanged.

| Batch | Deliverable | Decision before moving on |
|---|---|---|
| RE-01 · The Royal Stopwatch | Establish a historical baseline and time browser groups alongside existing Node reports | Identify slow and underused workers, verify measurement coverage and distinguish missing costs |
| RE-02 · The Traveling Court | Model and test redistribution within 16 Node and 23 browser workers | Preserve the scenario, engine, negative case, artifact and attempt inventory. Keep stateful journeys intact |
| RE-03 · The Swift Messenger | Scope fast feedback to affected behavior with minimum offline coverage in both browsers | Test ordinary and full routing. Never treat smoke as completed qualification |
| RE-04 · The Frugal Steward | Measure checkout, installation, compilation, transfer and final verification | Only adopt savings that retain independent verification and failure evidence |
| RE-05 · The King's Discipline | Document focused local testing by change risk | Retain direct reproductions and relevant large fixtures. Keep the full hosted gate |
| RE-06 · The Final Race | Compare five or more comparable successful batches during normal work | Check failures, turnaround, spread and total runner time. Reject lost coverage, increased costs or unrepeatable gains |

The initial targets are 1–3 minutes for focused local verification, 2–4 for ordinary pushes and 6–9 for completed batches, aiming for eight minutes. They are goals. Performance claims require observed results. Keep all deadlines and budgets unchanged. Do not spend runner time on synthetic reruns to fill a chart.

## RE-01 scope

Measure the current schedule before changing assignments. Test the timer with deterministic clocks and failed operations, compare the ordered browser call inventory, check both push paths, and verify the offline HTML against the entry digest. Avoid timing individual gestures inside performance measurements. Timing reports are diagnostic only. A failed test remains failed even when telemetry is unavailable. Revert the RE-01 commit to remove instrumentation and leave historical results intact.

[RE-01 baseline, measurement guide and decision criteria](../../../development/reports/royal-express-re01.md)

[RE-02 assignments, model, evidence checks and rollback](../../../development/reports/royal-express-re02.md)

[RE-03 draft browser scope, verification and rollback](../../../development/reports/royal-express-re03.md)

[RE-04 overhead measurements, verifier concurrency and rollback](../../../development/reports/royal-express-re04.md)

[RE-05 focused local testing by risk and hosted handoff](../../../development/reports/royal-express-re05.md)

[RE-06 hosted turnaround, runner time, coverage and failure analysis](../../../development/reports/royal-express-re06.md)

## Royal Express II

[RE-07 allocation study and proposed trial](../../../development/reports/royal-express-re07.md) compares worker splits within the existing 39-worker ceiling. This historical study informed the RE-08 decision.

The owner approved [RE-08, the paired Scout trial](../../../development/reports/royal-express-re08.md) after RE-07. The trial retains 16 logical Node shards across eight jobs and moves four browser supplement groups within the existing 23 workers. Measure the result on normal completed batches.

[Scout capacity study and proposed RE-09 through RE-11](../../../development/reports/royal-express-scale.md) models up to 200 concurrent jobs. The [updated speed study](../../../development/reports/royal-express-speed.md) proposes 53 workers after splitting independent Scout and API checks. The live schedule remains RE-08.
