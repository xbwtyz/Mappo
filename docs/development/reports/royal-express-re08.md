# RE-08 · Paired Scout trial

The owner approved the [RE-07 four-move option](royal-express-re07.md). This changes completed Scout qualifications on draft PR #165. Expect 33 jobs in Native Qualification, comprising the planner, eight Node jobs, 23 browser jobs and one aggregate. Fast Checks and Security Sentinel remain separate. Grand still uses 16 individual Node jobs and its own browser set.

## How to read a run

The [planner](../../../scripts/development/native-successor-regression.mjs) produces the same 16 numbered reports from the same file assignments. It checks the logical inventory and emits pairs 1+9, 14+5, 11+13, 6+16, 8+10, 2+12, 3+4 and 15+7. The matrix includes eight rows for Scout. The maximum parallelism remains 16 to accommodate Grand.

Each [Node job](../../../.github/workflows/native-successor.yml) prepares a detached worktree at the exact source for the second shard. It copies the plan and verified build before either test process starts. Each shard runs in a separate process and directory, verifies its own plan and build and uploads its own report under its original name. A failed first test or upload leaves the job failed and still permits the second test and its successful upload. Cancellation, missing prerequisites or expiry of the shared 30-minute job limit can prevent a second test. Any failed job blocks acceptance. The aggregate still requires all 16 distinct successful reports for the same source, run, attempt and build.

Four [Canvas supplement assignments](../../../scripts/development/royal-express-schedule.mjs) change. Firefox 08D moves from Irregular to Supplement, Firefox 08E from Connected to Sparse and 09B2 from Supplement to Sparse in both engines. Firefox Sparse already executes the API groups for 08E and 09B2. Canvas supplement timing names now end in `-supplement` so those groups remain distinct. Report filenames, test identities, engine and action order within each journey stay intact.

## Verification and decision

Check the exact matrix and reject missing, duplicated or substituted shards. Exercise failure in the first directory and verify the second copy is unaffected. Compare the 177 browser groups and 80 routed files with the frozen RE-02 ledger plus only the four approved moves. Replay retained browser evidence under the new placement and run the affected journeys. Preserve deadlines and failure diagnostics.

Use the [RE-06 measurement method](royal-express-re06.md) with the new job count. Sum the elapsed time of each physical job once. Record both Node test steps and uploads separately. Measure workflow creation through aggregate completion. Retain failed runs, cancellations and retries. Do not apply the historical 41-job import check to paired runs. Compare at least five normal successful Scout batches before declaring repeatable gains. The 11m 25s projection and 214.88 runner-minute median are estimates. Historical runner limits for comparison are 215.63 minutes at the median and 214.16 at the mean.

If coverage is lost, cost rises or turnaround fails to improve repeatably, revert the RE-08 change as a unit, including workflow, planner, timing labels, shared placement and associated tests. Preserve the historical evidence. No product, save-format or release changes are included.
