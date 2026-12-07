# Coronation browser worker split and loader correction

Owner requested splitting the two long CIs after the next timeout. Scope is PR165/current native-foundation branch. Preserve every test,engine and CI timeout,work/history/archive/cache/entity/relationship limit,all engine sources,current playable,inactive trial and rectangle. Routine source-bound CI only;no activation,full/Grand,merge,release,production or migration.

## What actually happened

Starting open draft head `4e74ca54dced5a6062f39e2371e07574c504de6f` independently verified. Run47747981740 was cancelled. All16Node jobs and ordinary both-engine Scout passed;Sentinel47747981727 passed. The inactive Chromium job146394171344 lasted606seconds and Firefox146394171289 lasted604seconds. Both logs contain complete original native30API+2mixed+2actual-control receipts with zero network/page errors,before cancellation. Neither emitted a Coronation receipt. The aggregate correctly failed and neither missing Coronation cohort receives qualification credit.

The browser CLI lived in `native-inactive-two-k.mjs` and awaited its worker at module top level. After the native cohort,the worker dynamically imported `royal-coronation.mjs`,which statically imports that still-evaluating native library. This created a circular top-level-await dependency. Live browser handles kept the unresolved import pending until the job limit. This was a worker-launcher defect introduced in the prior pass,not a new native engine assertion failure. Merely adding more time would retain that defect.

## Selected correction

`native-inactive-browser-worker.mjs` is now the explicit process entry. It statically imports the native library first;the library finishes module evaluation before worker execution and any dynamic Coronation import. The native build/verify CLI remains supported. Its browser CLI route moves to the new worker entry,so the library can no longer start a browser while it is still evaluating itself. `--check-modules` exercises the complete loader graph without launching a browser. A subprocess regression requires successful completion within5seconds and a valid completion marker;invalid worker lanes fail before browser execution. No detached background promise or swallowed error substitutes for awaited work.

The marked Coronation plan now requires exactly nine browser workers:

| Workers | Preserved work |
| --- | --- |
| scout | Every original ordinary Scout,representative rotation and Quickening UI witness in both engines |
| inactive-chromium / inactive-firefox | Entire original30API+2mixed+2actual-control native qualification per engine |
| coronation-chromium-stretched / coronation-firefox-stretched | Exact stretched direct-movement lifecycle and independent original law |
| coronation-chromium-sparse / coronation-firefox-sparse | Exact sparse functional-copy lifecycle or explicitly accounted atomic budget refusal |
| coronation-chromium-complex / coronation-firefox-complex | Exact complex access-repair lifecycle and independent original law |

Coronation layouts no longer wait behind the30-workflow cohort inside the same process/job. Each layout has its own source/run/attempt/build/input/target-bound receipt and failure file. Progress messages identify worker start,fixture construction,archive open,lifecycle start and completion. No original operation is removed or relabeled complete. Existing whole-three-layout producer/verifier defaults remain available;explicit single-layout verification cannot earn whole-cohort credit.

The existing browser concurrency cap4 is unchanged;nine workers queue in waves. Node remains16shards. All job timeouts remain10minutes for Scout browsers,15for Node and30for explicitly approved Grand. Account capacity up to40was offered previously;this pass does not alter limits or infer paid capacity. Queue time is distinct from a worker's execution allowance. Actual new durations remain pending;no forecast is reported as a measured speedup.

## Aggregate and false-green protection

The source-bound matrix,artifact-directory allowlist,dispatcher and verifier all derive the same nine-lane inventory. Each inactive worker's original strict full receipt is still required. Every layout worker must provide its own exact playable manifest and freshly verified inactive candidate build;candidate/playable/inventory hashes must match native workers. Expected fixture hashes and target IDs are rebuilt independently by the aggregate. Each single-layout receipt is verified with exactly that expected layout. For each engine,the aggregate then reconstructs and verifies the original full three-layout receipt. Missing,duplicate,swapped,foreign,extra or narrowed workers reject;wrong engine,layout,input,build,case,budget or incomplete lifecycle reject. A partial sparse result cannot claim completed replay or a passed header. Native and Coronation summaries retain their actual statuses and counts.

Ordinary Scout without the inactive marker still has its original one-worker both-engine inventory. An inactive-only Scout still requires its original three workers. Grand retains its original four-worker contract and is not launched. The original CI artifact pins,permissions,dependency lock,retention,complete gate and all prior test assertions remain. No workflow check is made optional.

## Validation and boundary

Local validation:24complete scheduler/timing regressions,4selected inventory/conservation tests and4historical numeric/native source/artifact regressions = **32distinct passes**,zero failures/skips/TODOs. Three new registrations cover the loader subprocess,nine-worker composition and a real-native single-layout producer protocol,including all missing/duplicate/foreign/over-budget/false-completion negatives. All original test bytes remain an exact prefix. The complete small legal Coronation controls still cover four layouts and40mixed edits. YAML and changed JavaScript syntax parse;the new worker import check completes locally. A Node protocol witness compiles the exact native graph,uses its real public API and the original oracle,and verifies one actual2Kstretched lifecycle produces only its assigned receipt. Its page facade is explicitly not browser execution. The new fixture initially omitted the generator name;that fixture was corrected before the final pass. The complete large corpus is not repeated because engines and fixtures are unchanged.

Both builds freshly verify byte-identical. Playable SHA256 `84e50b8eaa7383a0816fd8419ec86daa6c26a320015f0850dde45e68fd84d2d3`,1142592bytes;inactive trial `98940d4d2fe71232c552b66cffa0b04b8c68c383f0704be513e01a2b5ea59ceb`,1167136bytes. No `src/native` or timing-weight file changes. The delivered ZIP and owner checklist remain unchanged. Sparse2Kand mixed-session step19engine budget blockers remain;default activation is still on hold.

Second-pass implementing-agent review checked circular-import elimination,awaited error propagation,CLI/marker/lane guards,normal/inactive/Coronation/Grand matrices,workflow dispatch,chunk naming,default-versus-single-layout semantics,complete nine-worker and per-engine reconstruction,fresh build/input identities,partial refusal accounting,progress/failure artifacts,original test prefix and every unchanged timeout/engine/weight. This is implementing-agent review,not protected independent approval. Push and launch the same bounded Scout/Sentinel/Coronation qualification without waiting. Actual new worker completion remains pending. Rollback restores CI tooling only;all native engines and historical evidence remain untouched.
