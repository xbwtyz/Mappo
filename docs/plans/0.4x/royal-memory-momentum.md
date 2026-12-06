# Royal Memory and Momentum — response time and useful history

Owner approval: “Approved,lets do batch1! Keep the limits unchanged and dont wait for CI,ill let you know when its green.” Approved ten-operation sequence below;this pass implements01–02 only. Current branch feature/new-world-native-foundation,draft PR165. No merge,release,deployment,migration,new work/history allowance or validation weakening. Subsequent batches require owner-directed continuation. Push/report without waiting/polling new CI.

## Qualified baseline

Copy Caravan completed on5e286d38996244eaf62084e80ba145beb4ece955. Native Qualification47602261885:16/16 shards,748 cases,49 witnesses in Chromium/Firefox,144 rotation trials and combined evidence passed. Sentinel47602261834 passed. All four1,024-building layout receipts include real numeric/mouse copying,Cancel,reuse,source/history and actual download/reopen checks. Artifactf9b8849e950eca3ca15c6f00fa2806bf6552d9555b9ef5c4d4b87147acc3276f,1132901bytes. PR/current head independently verified before work.

| Batch | Operations | Acceptance focus |
| --- | --- | --- |
|1 Measure|01 Royal Stopwatch;02 Treasury Inventory|Phase/work baseline,retained-byte inventory,sharing already present and explicit measurement gaps |
|2 Compact history|03 One City One Ledger;04 Book of Changes;05 Thirty-Two Seals|Choose genuine sharing and lossless deltas/patches against full reference;target32 representative copy steps under16MiB |
|3 Accelerate interaction|06 Swift Scribe;07 Light Caravan;08 Unburdened Editor|Measured encoding,preparation and UI work reductions;target30% lower median Review/Apply with tail behavior reported |
|4 Qualify|09 Gauntlet of Memory;10 Momentum Coronation|Mixed edits/faults/cache disposal and both actual browsers with complete exact-head evidence |

Keep2M Review,4M Apply/replay,6M preparation/admission,16MiB encoded-history budget and32-entry ceiling. Preserve independent Apply reconstruction,all validation gates,exact byte comparisons,source ownership and monotone consumed IDs. Target history capacity is fixture-specific,not a guarantee for every edit. Statistical/response targets require matched baseline/candidate workloads;no observed speedup claimed from instrumentation or different runners.

## Batch1 implementation and scope

Adds diagnostic-only scripts/development/royal-memory-baseline.mjs,one test in existing native-public-api.test.js,and these plan/measurement records. No src/runtime,API,UI,workflow,job,limit or generated artifact changes. Rollback removes these additions. Routine Scout and Sentinel are sufficient;no full-native marker or Inquisition. Hosted results for the new candidate remain pending.

The script executes the real editor as quiet control and a private test-only copy of the same host as observer. Only that Node module gains clocks around existing host spans/canonical/render-plan calls and a read-only inventory of private history references. Original imports,meters,factories,validators and transaction logic still run. No hook enters the production module/standalone/API. Each pair must match exact canonical result,Review/Apply/replay work and history counts/bytes;any mismatch rejects the baseline. The observer does not retain publication/validation authority.

Run three observations per layout,alternating quiet/observed order. Measure first Review,Cancel/repeated Review,Apply,Undo/Redo. First Review preparation is recorded separately from its2M meter. Only top-level clock spans are summed;nested spans overlap. Canonical spans include relationship validation and writing,not writer-only time. Render-plan build is not browser canvas rasterization. Report min/median/max and sample counts;three observations do not justify stable tail percentiles or a causal instrumentation-overhead estimate.

Example command: `node scripts/development/royal-memory-baseline.mjs /tmp/mappo-memory-baseline.json`. The CI regression uses one observation per layout to bound diagnostic cost;it does not claim a performance distribution. Script accepts1–5 samples and never runs automatically on import.

## 01 Royal Stopwatch findings

Unmodified local Node24.22.3 medians,three observations per layout:

| Engine action |1 column,ms|4 columns,ms|
| --- | ---: | ---: |
|First Review including preparation|317.42|272.78|
|Repeated Review after Cancel|198.89|182.79|
|Apply|424.36|424.31|
|Undo|439.15|427.62|
|Redo|458.22|441.72|

Two illustrative instrumented Apply observations identify the main work:

| Phase,inclusive of its own validation |1 column,ms|4 columns,ms|
| --- | ---: | ---: |
|Independent reconstruction|193.92|195.53|
|Apply proof|35.72|37.27|
|Candidate canonical gate/write|5.38|5.17|
|Before-city canonical gate/write|165.73|169.61|
|Render-plan build|2.34|1.83|

These are specific observer samples,not stage medians or promises. Residual engine time includes work outside those spans,freezing/comparisons/index handling and observation overhead;it remains visible in phaseAccounting. Before-city canonicalization includes a full fresh law gate and must not be described as165ms of string writing. Do not remove that gate based on timing alone.

Qualified hosted UI observations remain separate in royal-memory-momentum-qualified-ui-baseline.json,source/run/job bound to the Copy Caravan qualification. First numeric Review273–275ms in Chromium/370–410ms in Firefox;Apply across numeric/pointer435–456ms/444–490ms. Different environments,UI modes,cache states and delivery overhead prevent subtracting local Node timings to estimate browser overhead. Canvas drawing,inspector refresh and event delivery are not yet separately timed. This is an explicit measurement gap for08/10,not evidence that browser UI is free or dominant. No new browser run is requested in this audit batch.

## 02 Treasury Inventory findings

Audit three accepted copies,then inspect the actually retained stacks. Each entry's charged bytes must equal before buffer+after buffer+Scribe retained fragments,and stack totals must match host.history().bytes. Count actual backing-buffer identities,exact byte contents,fragment input-record identity and snapshot object sharing separately. Hashes only bucket comparisons;full byte equality confirms duplicates. Record UTF8 sizes must sum exactly to the real Scribe's retainedBytes before using the sharing model. Count JS object references but do not invent heap-byte sizes for objects,strings or Maps.

After three copies,two entries remain:

| Retention component |1 column,bytes|4 columns,bytes|
| --- | ---: | ---: |
|Canonical buffers,currently retained|8750587|8761787|
|Scribe fragments,currently charged|4356502|4362102|
|Total encoded-history charge|13107089|13123889|
|Distinct canonical contents,sharing model|6562926|6571326|
|Unique immutable fragment input records,sharing model|2178988|2181788|
|Combined sharing model|8741914|8753114|

The adjacent accepted project is already the same immutable JS snapshot in both entries. Its canonical before/after buffers are different allocations with identical bytes. Thus snapshot objects already share;buffer storage does not. The two Scribes also encode almost entirely overlapping immutable record sets. The sharing model is hypothetical storage reuse,not implemented savings or actual V8 heap usage.

Actual retained canonical backing buffers equal their charged totals here:four allocations,three distinct contents. Fragment Map/string overhead,active city/render state,fact caches,temporary buffers and GC behavior are outside the encoded-history budget. heapBytes remains null. A process heap delta would not establish retained-history size or a leak.

### Consequences for the next design

1. Genuine adjacent-buffer/fragment sharing has measurable opportunity:about4.37MB less encoded retention for the two-entry example. Changing accounting without sharing real storage is not an optimization.
2. Sharing whole snapshots alone cannot achieve32 copy steps. Thirty-two append-only copy entries need33 distinct whole-city canonical states. Even at the original city's size,the uncompressed checkpoint floor is72097080/72189480bytes,over the unchanged16MiB budget,before caches or overhead. This floor is specific to whole-checkpoint storage for the append-only fixture;it is not a lower bound on lossless compression/deltas.
3. Operation04 must compare a lossless compact representation and reconstruction costs against full snapshots. Preserve exact reconstruction/bytes,independent validation,fault handling,eviction and consumed allocation. Keep a full-reference path. Do not merely reduce charged byte counters or increase the budget.
4. Apply reconstruction and the before-city canonical law/write are stronger measured engine targets than render-plan construction. Actual browser painting remains unmeasured;do not generalize that2ms result to the whole UI.

## Validation and next boundary

All six local quiet/observer pairs matched exact canonical bytes,work,replay and history. The new CI test passed its additional one-pair-per-layout comparison and retention/conservation assertions;18 evidence/tier/helper tests passed(19 targeted tests total). Script/test syntax and whitespace checks passed. Standalone verification confirms unchanged artifactf9b8849e950eca3ca15c6f00fa2806bf6552d9555b9ef5c4d4b87147acc3276f,1132901bytes. The local baseline is not hosted qualification. Local report identifies qualified runtime source and the containing diagnostic commit separately.

No product speedup or extra Undo capacity is implemented in batch1. Next:03–05 storage contenders,with true sharing plus lossless delta/patch evaluation necessary for the32-step target. Keep every current limit. Await owner-reported CI outcome;do not poll or wait on the new run.
