# Native shard rebalance — measured weights and conserved API suites

Owner approval: “approved,fix both! refresh the weights and split that monster up,keep every test and all limits unchanged.dont wait for CI”. Authorized maintenance on feature/new-world-native-foundation,open draft PR165. No runtime/schema/API/validation/work/history/deadline/job-count changes,no merge/release/deployment or archive modification. This interrupts Royal Quickening after its first qualified batch;it does not start Batch2 optimization.

## Cause and qualified timing source

The native planner reused scripts/ci-node-weights.json,whose historical sourcec959c45cb8cfdc64984187f664924ddd568b4327 predates the native inventory. Only1of65 current files had an actual weight;64 received the same120000ms fallback. The scheduler assigned whole files,so it could neither recognize nor divide the growing public API suite. The last Grand example took615869.527866ms in that file;the newer qualified Scout measured435580.336178ms. These are different tier/run observations,not an application speedup.

Independently retrieved all16 successful Node timing reports from qualified Scout47619556752,source1c7adb270af97ddeb03b90500f4a6df8173a3d34,attempt1. Validated complete65-file coverage,exact source/run/attempt/shard identities,environment and successful timing totals with the existing verifyTimingReports contract before deriving weights. Source environmentv22.23.5/linux/x64/4. The workflow is completed/success;do not use in-progress or failed-run measurements as qualified evidence. New candidate remains separately pending.

## Changes and conservation

Keep the shared historical scripts/ci-node-weights.json unchanged. Add scripts/development/native-node-weights.json and point only native successor planning/tests to it. Existing currentWeights,proposeBalanced,16-shard scheduling,fallback and exact same-run reconstruction algorithms remain unchanged. Every current77-file native/shared path has a known scheduling weight;zero current fallbacks. Unknown future tests retain the existing conservative fallback rather than disappearing from coverage.

For the12 additional API files,the initial weights are estimates derived from the qualified top-level case timings,scaled proportionally so all13 partitions sum exactly to the measured435580.336178ms source-file duration. They are explicitly labeled as estimates,not invented post-split measurements. Other64 files retain actual qualified per-file durations. The same validated manifest format retains its historical two-way proposal field,while actual native planning continues using16groups. No automatic self-updating weights or unreviewed CI writes.

Move every original top-level test registration whole,without altering its body,assertions,loops,fixtures,intents or limits. Shared imports and ten existing helper declarations move to a registration-free .mjs support module in the same tests directory,so import.meta.url-relative paths preserve their targets. No test is imported into multiple suites or registered by the support module. The original API path remains for core contracts. Test-only helper code is not part of the shipped standalone.

| Suite | Original top-level calls | Initial estimated seconds |
| --- | ---: | ---: |
|Core API/contracts|55|4|
|Roads/connectivity/editing|40|5|
|Territory/hierarchy/construction|20|2|
|Locality/index research|17|6|
|Integration/preparation|14|45|
|History proof/replay|10|77|
|Discovery/ranked search|5|32|
|Independent Apply|4|42|
|Editor profile/ratification|4|48|
|Copy Caravan|10|47|
|32-step history capacity|1|94|
|Memory/mixed/faults|4|8|
|Performance diagnostics|3|26|

Total187 original top-level registrations,including all nested cases. The capacity test keeps both1024 layouts and every32Undo/32Redo transition intact. All187 before/after call-body SHA256 values match exactly. The historical mapping/hashes are recorded in docs/development/metrics/native-public-api-split-manifest.json. A durable conservation test requires every original title once and a registration-free helper,while permitting later intentional test-body evolution;the historical body hashes document this refactor rather than permanently freezing all tests.

The active inventory expands65→77files. Existing inventory/producer/consumer tests use the complete updated list;unknown,missing,duplicate and nonblob tests remain refusals. Expected case count is conserved for moved tests;two additive conservation/weight guard cases are introduced. No existing test,case,skip policy or required witness is removed.

## Scheduling effect and limits

The new estimated heaviest group is approximately94seconds,versus the original monolithic file's measured436seconds in the source Scout. This is a scheduling estimate,not a claimed hosted speedup or an end-to-end CI duration. The longest indivisible test limits further balance. Large partitions receive individual runners;many genuinely short files can share another runner. Initial shard7 now contains only the independent-Apply suite(~42seconds estimated). The exact assignment remains deterministic and complete.

Unchanged:16 Node shards and existing per-file execution policy;Node15-minute deadline;Scout browser10minutes;explicit full browser30minutes;plan/aggregate5minutes. Review2M,Apply/replay4M,preparation6M,history32entries/16MiB encoded,entities4608,archives20MiB. Independent reconstruction,canonical law,authorship,allocation and exact atomic history are untouched.

## Validation,coverage and rollback

Focused local run executes all13 API suites:192cases passed,zero failed/canceled/skipped/TODO. Separate timing/scheduling/evidence tests17passed and three synthetic/conservation inventory tests passed. The exact clean-checkout inventory check is deferred until the committed candidate is synchronized;do not weaken it to accept dirty/uncommitted tests. Initial tracked-inventory timing check correctly omitted untracked new files;after staging them,the unchanged check passed. No runtime defect was masked. All moved call hashes were rechecked after the local run.

Syntax/whitespace checks passed;standalone verification confirms unchangedc90d0b172f5c9bb61b44b6bfe04f48ddf079681db5fd2c94b76d8f56db8c28a8,1139612bytes. No browser/runtime change. Existing routine successor Scout+both browsers and Sentinel are requested;no full marker or new job. Same-source/run/attempt/artifact aggregates and complete77-file inventory remain required. Actual new hosted balance and qualification remain pending. No wait/poll after submission.

Second-pass audit covered every split registration hash,all helper bindings/relative URLs,public API fixtures/fault factories,original tier-conditioned loops,native weight/report provenance,conservation of partition duration,planner and verifier weight consumers,old manifest preservation,all new paths and inventory semantics. This is an implementing-agent review,not separate trusted review. Rollback reunites the recorded unchanged calls/support and restores the former inventory/weight consumer;retain timing/conservation evidence. Historical main/archive are untouched.
