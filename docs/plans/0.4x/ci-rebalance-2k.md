# Bounded 2K CI rebalance

Owner requested rebalancing the two long jobs after the incomplete inactive-native qualification. Later offered up to40shards if useful. This pass preserves every test body,all limits,all native engine sources,the inactive candidate,the playable and the rectangle contender. It authorizes scheduling changes and the bounded branch push,not activation,merge,release,production,full/Grand or migration.

## Measured bottlenecks

Starting draft PR165/head `5c8516fb8e58431a7a7b76d796b777d1616897e2` independently verified. Run47739805103 was cancelled;its combined gate correctly failed. All16Node jobs passed850tests across77files;Sentinel47739805118 passed. Browser job146368234653 lasted605seconds,covering the10-minute cancellation and cleanup. The log contains a complete Chromium inactive-native receipt:30API workflows,2mixed API and2actual-control witnesses,zero errors/network;Firefox was interrupted and earns no completed inactive-native credit. Preview47739805090 was correctly skipped.

| Work | Actual prior time | Selected scheduling |
| --- | --- | --- |
| Node shard9 / performance file | 400282ms file;401s test step | 96unchanged registrations across10files |
| Node shard6 / integration file | 179876ms file | Its144225ms native matrix registration gets a separate file |
| Browser | 605s,cancelled | Ordinary both-engine Scout plus inactive Chromium and inactive Firefox workers |

All16original Node timing reports were retrieved and parsed. The selected weights refresh all77old file measurements,then derive estimates for the ten performance partitions and relocated native matrix from actual case timings. The new weights are `native-node-weights-20261207.json`;both previous timing manifests remain byte-identical. Its reproducible two-group proposal remains required by the existing weight validator. The planner checks the retained baseline source before selecting the new schedule. Original historical-source tests remain unchanged and pass.

Predicted longest Node lane:144225ms versus400282ms before;the remainder is dominated by unchanged indivisible110s,105s,86s and77s registrations/files. These are scheduling estimates from one previous run,not a measured new speedup. Sixteen Node workers are sufficient to reach that144satomic-test floor;using40Node workers would add setup without shortening it. The owner’s40-slot capacity leaves room for the16Node plus3browser workers. Browser max-parallel4 and Node max-parallel16 remain unchanged;we do not claim account-level availability or measured future wall time.

## Coverage and exact evidence

No test is deleted or weakened. `native-performance-rebalance-manifest.json` records SHA256 for every original registration,its destination and timing. All96performance registrations retain exact bodies and associated comments;only file-boundary whitespace is normalized. The separate native matrix registration also retains its exact original hash. Its remaining integration siblings are unchanged. The original187-registration split contract retains its old files and titles;those performance registrations remain in the original file. Support imports register no tests. Ten new file paths extend the explicit active inventory from77to87;all16shards remain nonempty and execute every selected file once.

Two new tests verify byte-for-byte registration conservation and strict browser-worker composition. There is no name-pattern exclusion,skip/TODO permission or reduced cohort in hosted qualification. Existing suite/aggregate counts and source/run/attempt/artifact binding remain required. A local timing test initially observed the new files before Git tracked them;tracking the authorized additions resolved that inventory mismatch. The existing historical-weight assertion also exposed the need to preserve its baseline;the new schedule is versioned separately instead of changing that test.

For a source containing `[native-inactive-two-k]`,the source-bound plan now requires exactly `scout`,`inactive-chromium`,`inactive-firefox`. Ordinary non-native Scout still requires its original single both-engine worker. Grand still requires the same four workers and is not launched. The workflow retains its pinned container,Node/npm,Actions,dependency lock,permissions,artifact retention and all10/15/30-minute timeouts.

The ordinary worker runs every original Scout witness,representative rotation and Quickening UI check in both engines. Its explicit offload flag only removes the duplicated inactive cohort from that worker. Each new worker runs the existing complete inactive qualifier in one engine,unchanged:30API workflows,the exact post-fourteen-edit mixed case at both widths,and actual Cancel/Apply/Undo/Redo at both widths. The worker requires matching branch,push marker,SHA,run,attempt and lane before launching the pinned browser.

The aggregate requires exact artifact-directory names for all planned workers and revalidates each original playable. It freshly verifies both inactive native builds and requires identical candidate manifests. It independently reconstructs the base and exact mixed fixture hashes,then validates each engine's full strict receipt with the original verifier. Foreign source/run/attempt,swapped/duplicate/missing engine,omitted workflow,wrong target,input hash,inventory,candidate build,budget or Scout witness fails. Only then may the existing same-run Node+both-engine Scout aggregate finish. Candidate-owned checks remain distinct from protected independent repository approval.

## Validation and boundary

Local validation:19scheduler/aggregate/timing tests,4selected inventory/conservation tests,and4historical-reference/native-source/artifact tests = **27distinct passes**,zero failures/skips/TODOs. Syntax checks pass for every moved module and changed entry. Source/byte-hash witnesses verify the relocated long tests without repeating the complete hosted CI locally. All87selected paths have positive weights and one assignment;unchanged registrations retain their previous execution evidence pending exact-head CI. The exact-checkout inventory test is deferred to hosted clean checkout,where the new source tree is committed.

Both deterministic builds freshly verify. Playable remains1142592bytes/SHA256 `84e50b8eaa7383a0816fd8419ec86daa6c26a320015f0850dde45e68fd84d2d3`;inactive candidate remains1167136bytes/SHA256 `98940d4d2fe71232c552b66cffa0b04b8c68c383f0704be513e01a2b5ea59ceb`. No `src/native` file or engine/rectangle algorithm changes. No user-facing change.

Second-pass implementing-agent review covers measured timing extraction,whole-registration boundaries,shared bindings/import paths,old187-title conservation,new87-file classification,deterministic weights,unchanged timeouts,tier/marker/lane dispatch,strict worker names and identities,clean artifact reconstruction,both-engine full native coverage and aggregate rejection. This is implementing-agent review,not independent protected approval. Submit routine Scout/Sentinel with the explicit inactive marker and do not wait for CI. Hold activation;new scheduling and Firefox completion remain unqualified until exact-head receipts arrive. Rollback restores scheduling and relocations without changing engines or historical evidence.
