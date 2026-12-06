# Royal Memory and Momentum — response time and useful history

Owner approval: “Approved,lets do batch1! Keep the limits unchanged and dont wait for CI,ill let you know when its green.” Approved ten-operation sequence below;01–02 qualified as recorded below. Owner returned green to begin this03–05 pass. Current branch feature/new-world-native-foundation,draft PR165. No merge,release,deployment,migration,new work/history allowance or validation weakening. Subsequent batches require owner-directed continuation. Push/report without waiting/polling new CI.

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


## Batch1 qualified; Batch2 compact history (03–05)

Verified7267e9f792d0aa5db4de6e198d486cae2c894769:Native Qualification47605610958 and Sentinel47605610986 passed. All16 shards,both Scout engines and combined evidence passed;65 files,729 tests,nine witnesses,two representative rotations. No full/browser32-step claim from Scout.

### Representation comparison and decision

The detached tournament exactly reconstructs each candidate before comparing bytes. One-copy measurements,including the same serialization cache:

| Representation |1 column,bytes|4 columns,bytes|Scope |
| --- | ---: | ---: | --- |
|Before+after full snapshots|6547039|6555439|Original reference |
|Anchor plus single replacement byte patch|6527810|6536210|Lossless,but allocation and append changes span almost the whole file |
|Anchor plus copy-record delta|4362415|4368015|Smaller,append-only copy prototype;updates/removals/metadata require more rules or fallback |
|Selected shared byte chunks|4827861|4833377|Generic byte reconstruction;enabled for plain copying in fixed editor |

Choose the generic chunk representation despite the copy-only record prototype's smaller first entry:canonical bytes remain the reference,with no new operation-specific reconstruction semantics. Chunk boundaries survive insertions;exact byte comparison resolves every hash collision. A real same-length FNV collision is included in regression coverage. This is private history storage,not a save-schema change or validation receipt.

### 03 genuine sharing and04 lossless reconstruction

world-history-bytes.js owns copied byte chunks and opaque branded manifests in a WeakMap. Callers cannot forge a manifest or mutate its backing bytes through input/decoded arrays. Adjacent identical before/after manifests actually share storage;unchanged chunks share actual objects. Pool lookup is bounded to the newest retained pair. Older sharing survives transitively;misses store new owned bytes. No global strong dictionary or hidden cross-world cache retains evicted histories.

The first implementation rescanned every retained manifest to build its lookup. That met storage targets but exhausted4M Apply around the19th copy. Sharing actual adjacent manifests and using the bounded newest-pair dictionary removed that repeated index work;the qualifying32-copy matrix now stays below the original4M cap. No allowance renewal or uncharged replacement meter.

A single immutable Scribe is shared by copied-history entries. Records absent from that cache use ordinary exact serialization;the cache supplies no law result. Apply still uses its own freshly prepared writer data and independently reconstructs/validates the candidate. Other operation types retain the full-snapshot representation and participate in the same bounded mixed history.

Encoded-history accounting counts each actual shared chunk payload once,32bytes per chunk header,8bytes per manifest reference plus32bytes per manifest,32bytes per packed pair,and each actual shared Scribe once. Full-reference buffers remain charged by backing-buffer identity. Metadata is included;hash equality alone never earns a storage deduction. This remains the encoded-storage budget,not a V8 heap estimate;immutable project snapshots and JS bookkeeping are not newly claimed to fit16MiB of actual heap.

Packing/lookup,exact comparison,chunk copies,storage traversal and reconstruction are charged to the existing native meter. Byte scans/copies use charged64-byte blocks,consistent with existing byte comparisons;reference traversal is charged. Failed staging leaves published stacks and cached byte totals untouched. Undo/Redo transfer the same owned entries,so cached total retention remains unchanged. Branching/eviction/import drop owners;WeakMap keys do not keep unreachable histories alive.

On replay,the stored canonical buffers are reconstructed afresh into independent arrays. Original stored-expected and stored-target canonical validation and exact byte comparisons still run. Fresh structure,allocation monotonicity,source/relationship law and same-invocation proof eligibility are unchanged. The new codec is not an authority shortcut. The20MiB archive envelope ceiling is reused;no byte/history/work/entity limit is raised. Scan/raw factory paths remain full-reference behavior.

### 05 Thirty-Two Seals results

Both connected layouts begin with1,024 buildings and receive32 functional copies into specified free sites. Every copy creates five fresh records and preserves the source. Tests independently save/decode the final city and perform every32 Undo and32 Redo transition,checking exact snapshots with consumed allocation retained. Final city equals the accepted32-copy city byte-for-byte.

| Measure |1 column|4 columns|
| --- | ---: | ---: |
|Retained copy steps|32|32|
|Encoded history bytes|7355035|7357989|
|Encoded history MiB|7.014|7.017|
|Unchanged byte ceiling|16777216|16777216|
|Maximum Review work /2M|1394692|1394379|
|Maximum Apply work /4M|3651741|3650131|
|Maximum Undo/Redo work /4M|3080714|3077941|

A separate small-city33-edit case verifies the unchanged32-entry ceiling,oldest-only eviction,exact remaining history floor,Cancel preserving Redo,a fresh branch discarding Redo,and import clearing history/byte ownership. Mixed compact copying/full-reference movement/policy edits replay exact states. The earlier three-copy test now requires all three retained steps;its historical two-entry receipts remain preserved in the prior metrics files.

Codec coverage includes empty/identical/inserted/removed/dispersed bytes,owned input/output isolation,forged descriptor rejection,exhausted meters,actual hash collision and shared-storage conservation. Existing copy Apply corruption and Review/Apply/Undo/Redo fault/recovery guards pass with the new representation. Baseline audit tooling now identifies actual chunked storage separately from its preserved original full-snapshot measurements.

### Costs,limits and validation boundary

Packing adds charged work and CPU activity. The observed maximum Apply is3.66M,leaving about348k work units at the tightest tested case. This is a storage-capacity improvement,not the campaign's30% response-time result. Local runs overlapped targeted checks;elapsed values are retained for provenance but are not controlled speedup/regression measurements. Arbitrary mixed/large edits may still exhaust work or evict history;32 is proven for these representative copy scenarios,not every edit type. Full mounted browser qualification remains operation10.

Local validation:34 distinct targeted tests passed across focused runs(two32-step/ceiling tests,five fault/audit guards,25 archive/codec/evidence/tier tests,and two repeated/mixed-history tests). The32-step test covers64 accepted copies and128 successful replay transitions across both layouts. Build and verification passed,SHA256e30694da70b6062c467a4b577412b27a7c4afb31a7a72199f6757b3d2b602754,1138457bytes;syntax/whitespace passed. Raw measurements/tournament are in royal-memory-momentum-batch2-local.json. Current Scout/Sentinel pending;no full-native marker or Inquisition.

Rollback restores the host's full-snapshot history path and removes the private codec;external archives are unchanged. Next approved batch06–08:measure and reduce canonical/preparation/UI costs,including the compaction overhead,with unchanged limits. Owner cadence remains push/report without waiting/polling the new CI run.

## Batch2 qualified;Batch3 response work (06–08)

Owner returned “all green” to continue the approved batch. Independently verified draft PR165 and branch head ae7caa0cbaebc0050ca48a37c8cf2f1cb92c8be0. Native Qualification47608299960 and Sentinel47608299986 succeeded. All19 qualification jobs passed;combined job145954564137 reconstructed65 files/735 tests,nine witnesses and two representative trials across Chromium/Firefox. Artifacte30694da70b6062c467a4b577412b27a7c4afb31a7a72199f6757b3d2b602754,1138457bytes. This is Scout evidence,not full32-step browser evidence.

### Implementation contract and consumer review

06 Swift Scribe: preparation may seed a new private writer-fragment Map from an actually retained history Scribe. Only identical record object identities reuse fragments. The ordinary fresh structure and full deep-immutability walk still run;new/replaced records serialize normally. Lookup/traversal spends the original6M preparation meter. Private fragment byte lengths preserve exact encoded-byte accounting. No persistent extra seed root,validation result,relationship receipt or new public API is retained. Import/history disposal naturally removes the seed. Non-editor control behavior remains unseeded.

07 Light Caravan: plain compact copy Apply creates a fresh bounded pure-geometry fact cache inside its existing try/finally. Accepted geometry is independently registered against the original4M Apply meter. Only same-invocation immutable geometric calculations may repeat from that cache;Review facts and proof receipts are never borrowed. Unchanged independent reconstruction,connectivity/delta verification,canonical laws and exact bytes still execute. Scope is plain editor copying;other operations retain their existing Apply fact behavior.

08 Unburdened Editor: show() accepts the final copied selection and inspects it once. Previously Apply rebuilt the source inspector/paint before rebuilding the copied inspector/paint. Entity/junction selectors still rebuild normally;no speculative DOM cache or geometry change. Preserves copied-root selection,group/unified controls,pivot/vertex reset,clipboard/source state,accepted publication,notification,recovery and other callers' selection behavior. Existing Scout real keyboard clipboard witness now checks a single details clear with MutationObserver and the selected copied ID. The observer is test-only,removed after the observation,and runs in both browser engines. No new workflow/job/tier/manifest or test-file inventory changes.

Second-pass consumer audit covered archive writer/scoped Scribe,preparation/upgrade/fallback,Apply failure paths and exact gates,shared history charge/replay,diagnostic observer and control anchors,source/copy selection and existing mounted clipboard sequencing. Existing fault instrumentation anchors remain intact. This was a second pass by the implementing agent,not independent review. Existing admitted diagnostic module extended rather than introducing an unknown tooling path. Default successor Scout retains16 shards,both mounted engines and combined evidence;Sentinel unchanged. No full marker or Inquisition for this intermediate pass.

### Matched engine measurement

A detached same-source control disables only the two new engine optimizations. Both modes retain current compaction,validators,meters and fixture requests. Three matched sequences per layout alternate execution order;each sequence opens a fresh1024-building city and accepts three copies. Final canonical bytes and history match exactly in all six pairs. Measurements ran separately after correctness checks. Local Node24.22.3 timings are engine-only;UI/browser painting is not measured. These are a same-source control comparison,not a rerun of the previous compiled artifact.

| Median action,ms |Narrow control|Narrow candidate|Wide control|Wide candidate |
| --- | ---: | ---: | ---: | ---: |
|First Review including preparation,n=3|285.99|301.14|308.18|294.63|
|Following Review including preparation,n=6|303.45|236.06|320.37|223.79|
|Following preparation,n=6|108.09|47.02|108.11|41.38|
|Apply,n=9|514.54|446.81|513.26|444.25|

Following Review medians fall22.2%/30.1%;Apply13.2%/13.4%;preparation56.5%/61.7%. First Review shows no consistent benefit;do not claim cold-start improvement. The campaign30% Review/Apply goal remains partial,especially Apply. Samples within a sequence are dependent. Observed ranges,not confidence bounds or stable tail percentiles:

| Observed min–max,ms |Narrow control|Narrow candidate|Wide control|Wide candidate |
| --- | ---: | ---: | ---: | ---: |
|Following Review|286.99–364.51|220.74–270.01|312.14–374.46|215.43–248.25|
|Apply|474.21–574.86|399.87–485.51|478.23–544.16|412.78–478.53|

Raw pairs,limits,source-file hashes,artifact identity and caveats:docs/development/metrics/royal-memory-momentum-batch3-local.json. Chart:royal-memory-momentum-batch3.svg. Reproduce with the exported measureMomentum({samples:3}) from scripts/development/royal-memory-baseline.mjs. The regression uses one sequence per layout and asserts exact parity/work reduction,never a noisy timing threshold.

### History,validation and remaining boundary

The two32-copy layouts still retain7355035/7357989encoded bytes and32steps. Every32Undo+32Redo transition passes exact state/allocation checks. Maximum Review work1394692/1394379;Apply3267741/3266131(previous3651741/3650131);replay3080714/3077941. No limit change:2M Review,4M Apply/replay,6M preparation,16MiB encoded history,32entries,4608entities,20MiB archives. Encoded history remains distinct from JS heap usage.

Thirty distinct targeted tests passed:archive/codec/Scribe11;facts/tier guards10;original Scribe comparison1;history/copy/audit/fault/matched-control8. Covers32-step replay,entry ceiling/branch/import disposal,mixed compact/full history,source/copied-record corruption,late Apply failures,forged Scribes,shallow freeze refusal and meter exhaustion. Final four focused contracts were repeated after narrowing facts to copying,charging history-seed lookup,and integrating the diagnostic into the existing module. Syntax/whitespace,build and verify passed:artifactb9c3bc8f2e411d060949a7e7b475b5f20b0c4be528ce718222d262c1f5965a55,1139166bytes.

Hosted Batch3 Scout/Sentinel and the extended actual-browser witness remain pending. Local tests are not mounted browser qualification. No30% overall latency qualification or full mixed/browser32-step claim. Rollback removes seed reuse,fresh copy Apply facts and the direct-selection refresh change;history format,archives and full-reference fallback remain intact. Next09–10:memory/failure/mixed-workload gauntlet and approved full-browser Momentum Coronation,including response timing and32-step mounted coverage. Push/report;do not wait or poll new CI.

## Batch3 qualified;Batch4 Gauntlet of Memory and Momentum Coronation (09–10)

Owner: “all green,lets do batch4!” Independently verified PR165 remains open/draft on feature/new-world-native-foundation at0a2c4adb565e849f122feb5b3ff73da8868ebb3c. Native Qualification47610037711 and Sentinel47610037818 passed;all19 jobs succeeded. Combined145959552314 binds65 files/737 tests,nine browser witnesses,two representative rotations and artifactb9c3bc8f2e411d060949a7e7b475b5f20b0c4be528ce718222d262c1f5965a55,1139166bytes. Scout browser job145957466923 passed the actual single-inspector-clear/copied-selection assertion. No full32-step browser credit from Scout.

### Scope and coverage contract

This final approved batch changes tests,the full browser harness,its evidence verifier and campaign documentation only. No runtime/API/archive/schema/build/workflow/allowance change. Operation09 tests mixed history,faults,branching,retention and cache lifecycle;10 requests the existing full successor gate using the owner-approved[native-successor-full] marker. This is the intended deeper campaign qualification,not an automatic routine escalation or a new Inquisition. Sixteen Node shards,both full offline browsers,all49 existing witnesses,144 rotation trials and same-run combined evidence remain mandatory. No extra job,no changed timeout,no deleted/skipped test. Main/archive,merge,production release and publication remain excluded.

### 09 mixed edits and failure recovery

A connected64-building fixture accepts40 edits in ten cycles:copy,source move,unrelated parcel existence policy,and reverse source move. All40 accept under unchanged limits. The32-entry ceiling removes only the first eight steps. Every remaining Undo/Redo compares the full exact project with monotone consumed allocation. Cancel preserves the32-entry Redo stack;branching after three Undos discards Redo and retains30 steps. A real host save/decode/import compares canonical bytes,clears both history stacks/byte owners and preparation,and refuses old history. Imported project identities differ from previous snapshots. Entire fact statistics match a separately opened identical archive,proving fresh admission state rather than assuming new caches stay empty.

| Local mixed result | Value |
| --- | ---: |
|Accepted edits / retained steps|40 /32|
|Oldest retained history floor|After edit8|
|Encoded history bytes|9618542 (~9.17MiB)|
|Maximum Review /2M|507343|
|Maximum Apply /4M|1338178|
|Maximum replay /4M|503178|

Eight injected cases combine budget exhaustion or unexpected exceptions with two packed Apply staging boundaries and both replay directions before unpacking. Each failure preserves accepted identity,project,allocation and both history stacks/bytes. Apply retry requests the same fresh IDs as the failed reservation;successful branch discards Redo only at publication. Undo/Redo retry restores the independently expected exact project. Independent replay deliberately translates unexpected exceptions to INTERNAL_VERIFICATION_DEFECT;resource refusals retain RESOURCE_EXHAUSTED. Existing source/copy corruption,Calamity matrix,late Apply faults and non-allocation history-law fallback cases also pass with the added test-only unpack boundary hook.

Initial local test corrections were assumptions in new tests,not engine defects:new admission warms fresh facts rather than leaving zero entries;unexpected replay exceptions are intentionally wrapped. Corrected assertions compare independent fresh admission statistics and the documented error class without relaxing preservation. The unchanged exact-checkout inventory guard refused dirty tracked tests during editing;its clean-candidate check is deferred until the pushed tree is synchronized. No guard is weakened or bypassed.

### 10 actual browser capacity and response observations

The full harness adds a mandatory Momentum receipt to each of the existing four browser/layout rows:Chromium/Firefox × narrow/wide1024-building connected cities. A fresh file upload starts each sequence. Every copy uses visible Groups clipboard controls,numeric offsets,Review and E commit;API reads observe snapshots/work only. The original numeric/pointer clipboard witnesses remain intact.

For32 accepted copies,the harness checks unchanged old records,exact fresh effects/IDs,source metadata/geometry,translated copy position,access binding and capacity after every step. A further canceled Review preserves the full history. All32 Undos and32 Redos use actual toolbar controls,compare complete expected snapshots with consumed allocation,and keep the same encoded-history total. Final accepted state has1056 buildings. Actual download/reopen compares canonical world bytes and clears history/clipboard. Expected snapshots are stored as plain test strings,not retained browser proof caches;no runtime hook or private host edit is used.

Raw32 Review/Apply/Undo/Redo control-action timings per layout are retained in ratification-results.json/browser-full-evidence.json. Summaries use sample count,min,median,max and are independently recomputed by the verifier. Review includes first-revision preparation in its first observation. These include browser automation/event delivery and synchronous UI work;they are not presentation FPS,stable tail percentiles or a same-run baseline speedup. Existing batch3 controlled engine measurements remain the only new optimization comparison. The30% overall latency goal is still partial.

The verifier requires exactly32 sequential copy receipts,160 distinct fresh IDs,64 ordered exact replay receipts,fixed limits,correct history counts/bytes,all preservation/archive/disposal witnesses and truthful summaries. Synthetic full evidence now includes these receipts;23 new negative mutations reject missing/incomplete/API-substituted/duplicate-ID/over-budget/wrong-limit/wrong-position/incorrect-replay/false-summary or missing-witness evidence. The combined full result reports four Momentum layouts,128 copies and256 replay transitions only after every receipt passes. This is candidate-owned verification,not repository protection or independent trusted review;no new protection claim is made.

### Validation and honest completion boundary

Local validation:29 distinct targeted tests passed excluding inventory checks(2 new gauntlets,4 existing fault/corruption/fallback cases,9 evidence regressions,11 archive/codec/Scribe and3 facts cases). Two synthetic inventory cases also passed;the exact-clean-checkout case is pending synchronization rather than claimed passed on dirty tests. Final evidence tests reran after all verifier mutations. Syntax/whitespace and deterministic build/verify passed;runtime artifact remainsb9c3bc8f2e411d060949a7e7b475b5f20b0c4be528ce718222d262c1f5965a55,1139166bytes. Raw local gauntlet/evidence scope:royal-memory-momentum-batch4-local.json.

Second-pass producer/consumer review covered the new full-harness block and every receipt field,existing clipboard/rotation/witness contracts,offset fixture placement,public lastAttempt versus replay API limitations,selection/tool visibility,Review/Cancel/E sequencing,toolbar history,download/import revision waits,and private fault-injection anchors. Node supplies replay-work evidence;browser receipts do not invent replay work because the public replay API does not expose it. Existing clean-inventory,exact-source/run/attempt/artifact,all-node and all-browser aggregate gates remain required. No new test file or active-inventory count change. This is a second review by the implementing agent,not a separate reviewer.

Operation09 has local evidence;10 is implemented and submitted for hosted full qualification. Do not declare the campaign fully qualified before exact-head combined and Sentinel pass. No local browser execution or total JS heap/GC guarantee. Thirty-two mixed steps here are proven at64 buildings;1024-building32-step qualification concerns functional copying,not every edit type. Rollback removes this batch's added tests/receipt requirement/harness block while retaining prior runtime and historical evidence. User cadence:push/report now,do not wait or poll future CI. After owner reports results,inspect raw actual browser receipts and limits before claiming coronation;remaining30% latency work must stay visible.

## Batch4 first submission failed — standalone history helper collision

Owner reported red during the requested last-ten-checkpoint chart work. Exact5e5d222b3b08cc2c62cec18f3b62056498e212c6:Native Qualification47611705869 failed. All16 Grand Node shards passed;browser145962885617 failed in Chromium and aggregate145964832494 correctly refused. Sentinel47611705836 passed. First-pass failure remains recorded. The browser stopped at the existing1024-building mounted API copy(qa line3185),before the new32-step Momentum sequence;no new full-browser capacity credit is earned.

This is a real runtime distribution regression introduced with the compact codec,not a CI configuration or fixture failure. native-standalone.mjs concatenates modules into one IIFE. world-history-bytes.js added a private equal() declaration;world-scale-edit.js's later equal() replaced it in the flattened scope. History chunk lookup consequently ran JSON structural comparison/metering for byte arrays,exhausting the4M Apply allowance. ESM tests kept the helpers isolated,and small Scout browser copies did not expose the large-city budget failure. Deterministic build/syntax parity alone did not establish module behavior parity.

Bounded correction:uniquely prefix every new codec top-level helper/constant(private byte pool,maximum,gear,fail/check/data/equal). No codec algorithm,byte model,validation,history cap,work allowance,public API or bundler architecture change. No test deletion or expectation masking. Existing other generic private helpers are not broadly refactored here;general bundle isolation remains separate build hardening.

Two regressions execute the actual generated HTML script in Node,replacing only DOM bootstrap with a private return of the real bundled functions. No implementation hook is added to the artifact. A32768-byte repeated-content case failed before correction:compiled38417 work versus isolated module2080. After correction the same code paths agree exactly on bytes,work,storage and private branded refusal. The test reads diagnostics using the compiled module's own diagnostic reader;the compiled error constructor is distinct from the ESM constructor. Both1024-building layouts then run three copies and every Undo/Redo through the compiled host and ESM host,requiring complete project,Review/Apply meter and history equality. This is compiled-engine execution,not local mounted-browser QA.

Validation:two compiled regressions and11 archive/codec tests pass(13 targeted cases);syntax/whitespace and build/verify pass. New artifactc90d0b172f5c9bb61b44b6bfe04f48ddf079681db5fd2c94b76d8f56db8c28a8,1139612bytes. Consumer review covered all renamed references,flat dependency ordering,diagnostic identity,codec metering/ownership,existing fault anchors and full producer/consumer receipts. No workflow or test-file inventory changes. The previously approved full successor marker requests the same full gate again;new hosted results remain pending. Push/report without CI waiting. Historical local response/history measurements remain local evidence,and charts explicitly mark the failed full qualification. Rollback reverts this bounded naming correction/regressions while retaining failure evidence;it is not permission to ship the broken bundle.

## Owner-approved full browser deadline correction

Owner reported red on0f32887cc728e5ef8e49954dbcb8a86b60199590. Native Qualification47612978969:all16 Grand Node shards passed;browser145966738739 was canceled at the existing10-minute job deadline,and aggregate145969320800 correctly refused incomplete coverage. Sentinel47612978973 passed. Runner log begins05:25:36UTC,cancellation05:35:35;there is no new assertion failure in the retrieved browser log. The previous history-packing error was cleared in the executed Chromium large-city cases.

Chromium narrow completed all32copies,32Undo,32Redo,exact consumed allocation,7355035 history bytes and actual download/reopen. Its raw receipt reports Review median241.3944775ms,Apply449.6741065ms,Undo446.284939ms,Redo452.4247035ms(n=32 each). The whole narrow Momentum sequence took about199seconds,including automation,complete state transfer/comparison and validation overhead. Chromium wide completed its existing clipboard witness and was still running its Momentum sequence at cancellation;Firefox/full aggregate coverage remains unqualified. These partial receipts are actual observations,not a complete campaign pass or a new matched latency comparison.

The added four history sequences require128 accepted copies and256 replay transitions,plus128Reviews and full state checks,alongside the previous full harness. The implementation underestimated the expanded qualification workload's job-deadline impact. The30-minute ceiling is headroom for the explicitly requested full suite,not a target interaction latency or promised run duration.

AGENTS rule6 required approval before changing the restrictive deadline. Owner approved: “approved but usually it doesnt take that long?” Bounded change:browser job timeout becomes `${{ needs.plan.outputs.tier == 'grand' && 30 || 10 }}`. Full Grand gets30minutes;routine Scout remains10. Plan5minutes,Node15minutes,aggregate5minutes remain unchanged. No new job,removed test,altered assertion,renewed editor meter or changed runtime/history budget. Every full receipt and exact-head all-job gate remains mandatory. The existing workflow/evidence test now checks all four deadline declarations exactly;all9 targeted evidence tests pass. Deterministic standalone verification remains unchanged atc90d0b172f5c9bb61b44b6bfe04f48ddf079681db5fd2c94b76d8f56db8c28a8,1139612bytes.

Second-pass review covers tier producer values(scout/grand),existing job selectors,conditional deadline,unchanged matrix/permissions/pins/aggregate and test consumers. No claim of independent reviewer execution. Submit the same owner-approved full successor request again;do not wait/poll its new CI. New full qualification remains pending. Rollback restores the browser10-minute deadline and its associated exact expectation;the runtime and historical failure evidence remain intact.
