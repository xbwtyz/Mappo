# Housekeeping native successor qualification — design

Owner-approved direction; HK-04C implementation next. This is an additive qualification design, not replacement of any required existing gate.

## Gate layers

| Layer | Scope | Admission |
| --- | --- | --- |
| Native routine Scout | existing isolated exact-head selector, native smoke floor, audited lane parity, complete selected test evidence | existing branch marker and pinned scope |
| Native successor full | all active native tests, independently derived tracked inventory, explicit shared-contract inventory, deterministic build, complete native browser evidence | dedicated draft-only explicit opt-in, no automatic full/Grand |
| Legacy full | current 16 Node shards, four browser suites and aggregate, legacy parity | unchanged existing main/review/full request, preserved in archive |

The successor full lane must not claim the historical legacy gate. Before retiring anything, qualify the successor on a no-deletion candidate, reconcile test-by-test coverage and preserve explicit archive evidence. Later replacement of required status names and main/review/publishing contracts requires separate approval.

## Implementation slices

- HK-04C1: define exact active native/shared/legacy inventory classification with independent tracked inventory discovery, duplicate/missing/unclassified rejection, and explicit historical NW01 calibration handling. No deletion, no arbitrary native prefix exemption for shared dependencies.
- HK-04C2: define same-source, same-run/attempt Node evidence and deterministic native standalone parity; reuse verified timing/inventory and artifact utilities where possible. Every selected file accounted for once; preserve all native cases and designated experimental tiers; full corpus/Grand only on explicit owner request.
- HK-04C3: define browser coverage matrix using the existing Firefox and Chromium native offline harness and explicit scenario coverage. Preserve native API, save/archive, geometry, relationships, authority, atomicity and editing witnesses. Distinguish currently missing features from verified cases.
- HK-04C4: add isolated opt-in hosted candidate workflow with explicit exact branch/head admission and independent completion gate. No change to existing ci.yml, release or Pages. Never start full or Grand by routine push.
- HK-04C5: inspect exact hosted proof and compare coverage; only then authorize bounded retirement proposals. Future final native release gate must include complete native regression and full browser acceptance; no credit for archived tests as current execution.

## Invariants

No legacy deletion yet. Archive source `66fbd5bf43e93c5724e9fe5e3dc7a1a8b41fa8f9` and historical tree retained. New World Schema 12 and API contracts, no older save migration, no premature 0.4.0 publication. No broad CI fallback bypass or weakening of existing full gate. New native tests must enter exact inventory; unknown consumers fail closed until classified. Actual retirement and eventual production gate replacement are separate decisions.


## HK-04C1 — exact no-deletion inventory

The new `scripts/development/native-successor-inventory.mjs` independently derives tracked and actual Node files, exact checkout tree entries and the pinned legacy tree. It classifies all 1,229 files after adding its own test: 60 explicitly registered native tests, 23 shared/legacy-dependent contracts (including six legacy smoke tests, 16 CI/release infrastructure tests and NW01 historical calibration), 1,146 historical candidates with exact legacy blob identity. No missing archive file is permitted yet. Unknown new files, modified unclassified files, duplicate rows, invalid modes, dirty tracked tests or missing active files fail closed. Historical status is not proof of safe deletion or executed native coverage. The shared list intentionally retains existing infrastructure until successor contracts are independently qualified. The new inventory test itself is mandatory in the native successor list; exact script admission is additive infrastructure + native Scout. No existing workflow, test execution, runtime or release gate change.

Next HK-04C2: connect this inventory to an exact source/run/attempt evidence contract. No Grand or full workflow automatically invoked.


## HK-04C2 — successor Node regression evidence

Adds an explicit successor regression plan/run/complete CLI, no workflow trigger. Plan independently reconstructs exact current/archive inventory and source/run/attempt/explicit tier; includes every native and shared file (now 61 native + 23 shared), historical candidates remain separate. Weighted assignments use existing audited lane scheduler; exact reconstruction rejects modified assignments, tiers or inventories. Run sets only the explicit tier, uses existing timed Node execution, verifies native HTML/manifest before and after, emits same-identity shard envelope. Complete reconstructs plan and fresh native parity, verifies every envelope, exact per-shard assignment, timing report completeness, no failed/canceled cases and nonempty file results. Shared lane legacy parity is still a required future hosted workflow step, not proved by these unit tests. Scout/Vanguard evidence is explicitly not full experimental corpus; Grand needs explicit owner request. New test covers synthetic stale/forged/missing/failed evidence and all files. No actual successor workflow or Grand run yet. Existing CI and release gates unchanged. Next HK-04C3 browser contract.


## HK-04C3A — Operation Swift Preview (owner approved)

Native Preview baseline [47028349855](https://github.com/xbwtyz/Mappo/actions/runs/47028349855): approximately 220s, of which 169s browser QA, 35s initialization, 13s checkout/setup/install, 3s cleanup. Existing 3,007-line browser harness and 144 rotation trials preserved unchanged. Explicit commit markers [native-preview-forge], [native-preview-scout], [native-preview-vanguard], [native-preview-grand] on a relevant preview-triggering push; default Scout. Forge compiles/verifies without browser/container and labels artifact build-only. Scout uses independent Chromium + Firefox mounted offline startup/render, versioned public API inventory, real consent-bound edit/cancel/apply, undo/redo, download/open and invalid archive refusal. Vanguard currently uses conservative full-browser fallback; targeted scenario extraction is HK-04C3B, not claimed complete. Grand retains entire historical harness. Generic native Node test changes no longer trigger browser workflow; runtime, browser tools, builder, manifest and workflow changes do. Explicit preview-only request on unrelated paths requires later dispatch support; markers alone do not override path filters. No full native successor qualification credit for Forge/Scout; full suite remains mandatory for final acceptance. New tier/coverage tests are added to successor inventory; exact browser tooling paths admitted only for isolated Scout. New tier durations not measured yet.


## HK-04C3A qualified; HK-04C3B bounded Vanguard rotation

Exact C3A `0b7cb349d0abf27476d9e793f5143773d1912bd0`: [Node Scout 47029383287](https://github.com/xbwtyz/Mappo/actions/runs/47029383287) 18/18, 85 files, [Preview Scout 47029383369](https://github.com/xbwtyz/Mappo/actions/runs/47029383369) passed both browsers and eight witnesses, [draft 47029390959](https://github.com/xbwtyz/Mappo/actions/runs/47029390959) passed. First runner log to last approximately 55s versus 220s previous run; browser command 4.1s versus 169s. [Qualified Scout artifact](https://github.com/xbwtyz/Mappo/actions/runs/47029383369/artifacts/15682742127). Owner green.

C3B extracts the existing rotation oracle into one shared module; Grand retains the same three worlds, six groups, four angles and all original geometric, authority, diagnostic, replay and cross-browser assertions (144 trials). Explicit [native-preview-vanguard] [native-browser-rotation] runs Scout plus the small:42 rotation cohort, 24 trials each browser / 48 total, verifies exact ordered trial identities and matching browser outcomes, writes a distinct manifest-bound evidence file. Unknown, ambiguous or cross-tier category requests fail closed; Vanguard without category retains full-browser fallback. No automatic path-to-category inference and no automatic Grand. Other targeted categories (roads/access/interaction) remain backlog until independent fixture extraction; no claim of full browser credit. This push explicitly selects the bounded rotation category for hosted proof. Next C4 additive hosted successor workflow once C3B qualifies; preserve full-browser acceptance for full successor.


## HK-04C3B qualified; C3C and HK-04C4A

Exact C3B `348b7a250b09aef88ab7e0da3e5b261a7c1c3ddf`: [Node Scout 47030232585](https://github.com/xbwtyz/Mappo/actions/runs/47030232585) 18/18, [Vanguard 47030232626](https://github.com/xbwtyz/Mappo/actions/runs/47030232626) passed 48 trials (28 accepted, 20 safe refusals, matching per-browser), about 61s elapsed, browser command 9.3s; [draft 47030242073](https://github.com/xbwtyz/Mappo/actions/runs/47030242073) passed. [Playable](https://github.com/xbwtyz/Mappo/actions/runs/47030232626/artifacts/15683731077). Owner green and approved reducing routine mounted rotation to a representative case.

Scout now checks one required accepted small:42 first-building 90-degree case in each browser; Vanguard reuses the same trial already in its 24-case cohort rather than repeating it. All 144 original Grand trial identities remain. Scout evidence v2 adds manifest-bound representative rotation and ninth witness. The larger rotation tournament is research/deep regression, not routine smoke. Preserve Grand until separate coverage reconciliation.

C4A introduces additive, branch-scoped **Node successor Scout candidate** workflow, explicitly gated by marker `[native-successor-scout]` on a successor-related push. Plan verifies open draft PR #165 exact source, independently derives complete active inventory and matrix; runner reconstructs lane, preserves shared legacy parity and native deterministic build; completion requires every shard and exact same-run/attempt reports, independently derives plan and build. Fixed Scout experimental tier, never Grand. No marker on C4A implementation push, so the new candidate workflow does not execute yet; routine existing Scout/Preview qualify its contracts first. No new legacy gate credit, no browser successor aggregate yet. C4B will add same-source/run/attempt browser evidence and combined acceptance, then bounded opt-in run. Any full/Grand qualification needs explicit approval. No deletion or production gate changes.


## HK-04C3C/C4A qualified; HK-04C4B combined successor candidate

Exact C4A `e7ba4d054619fac1e8de7cb32bdc3fe719f0fcfc`: [Node Scout 47030810641](https://github.com/xbwtyz/Mappo/actions/runs/47030810641) 18/18; [Preview Scout 47030810663](https://github.com/xbwtyz/Mappo/actions/runs/47030810663) both browsers nine witnesses including representative rotation, about 56s elapsed and 3.7s browser QA; [draft 47030817829](https://github.com/xbwtyz/Mappo/actions/runs/47030817829) passed; [successor 47030810810](https://github.com/xbwtyz/Mappo/actions/runs/47030810810) correctly skipped without marker. Owner green. [Playable](https://github.com/xbwtyz/Mappo/actions/runs/47030810663/artifacts/15682313961).

C4B adds same-source/run/attempt browser Scout evidence v3; mode, source and deterministic manifest must match exact Node plan. Combined completion independently verifies original per-shard envelopes and downloaded browser HTML against fresh deterministic build, exact nine-witness two-engine inventory and accepted representative rotation. Requires plan, Node and browser jobs all successful. Output explicitly disclaims full browser/experimental and legacy gate credit. Existing full gate untouched. This push intentionally uses bounded successor Scout marker for first actual hosted proof, no Grand or legacy full CI. Native Preview also runs Scout because its evidence producer changed. C5 inspect actual same-run coverage and compare retained contracts; full successor acceptance remains a separate decision, no retirement yet.


## HK-04C5 bounded candidate proof

Exact C4B `71f9834d9ceeb43ab70672ffcefe7b3ff1072860`, [successor 47031478221](https://github.com/xbwtyz/Mappo/actions/runs/47031478221) all 19 jobs, 85 files and 668 passed; independently examined all 16 shard logs, no skipped/TODO/cancel/fail, every outcome count matches; combined browser Scout nine witnesses per engine. 12 native-only and 4 shared build jobs retained appropriate parity. Owner green. Bounded proof only. Full coverage comparison and legacy retirement remain gated. Royal Guard detour approved; [security plan](operation-royal-guard.md), including stronger no-skip/TODO successor aggregate checks. No existing full-gate replacement.


## HK-05B3 Royal Reckoning — inventory and coverage gap register

Exact current `e4ff2898e14fea056d498e732d68c76a195f4c6b`, tree `49c190ce51c9af8194223ca0332c8c3c4def0d20`, compared with pinned archive tree `15fe5eded449e8c59d25cdd9b3abfec64c856609`. Complete nontruncated recursive trees independently retrieved; top-level tests/*.test.js matched exact SUCCESSOR_NATIVE and SUCCESSOR_SHARED arrays. 1231 current, 1168 archived, 62 native, 23 shared, 1146 historical. Zero missing archive tests, zero missing active tests, zero unmatched historical blobs. Only changed legacy top-level test is ci-focused.test.js, intentionally shared. The historical first-token filename groups include 907 ares, 53 square, 25 identity, 25 spatial, 21 building, 21 road, 17 property, 8 local, 7 research, 4 allocated, 4 schema11, and others. Prefix grouping is descriptive, not proof of equivalent assertions or retirement suitability.

| Contract | Existing native evidence | Remaining disposition before retirement |
|---|---|---|
| Geometry, road/access, building/parcel, identity, preservation | Native world geometry, road edit, access, authority, relationships, group and transformation tests | Map legacy assertions to retained native contracts, retired Schema 11 behavior, or explicit gaps. Review per test; no prefix-based blanket equivalence. |
| ARES, square trials and spatial recovery | Native coordinator, recovery, qualification tier and displacement tests | Historical algorithms/data may be archived, but compare recovery/geometry/budget/determinism guarantees; do not claim old tournament results as native proof. |
| Save format and migration | Native world archive, structure, public API; historical calibration retained | Schema 12 deliberately excludes older save migration; preserve legacy migration and fixtures in archive, retain shared persistence until transition. |
| Build, release, CI, diagnostics and hosted QA | 23 designated shared contracts plus native standalone and successor tests | Map actual shared imports, dynamic paths, legacy parity and old workflow consumers. Existing production gates remain intact. |
| Browser interaction and full corpus | Qualified combined RG-04 Scout 19/19, 85 files, 674 passed, nine witnesses in each browser; existing full harness preserved | Full native successor is not yet hosted-qualified; need explicit full native admission, complete same-head browser and experimental coverage, and owner approval before legacy source/test retirement. |

The exact inventory reconciliation is complete; semantic test-by-test reconciliation is not. No tests deleted, no gate replaced, no automatic deeper run. HK-05C1 must present explicit exclusions and bounded proposals, not count historical files as covered by a smaller successor. Resolve active build/research consumers and produce a durable batch manifest first. Full successor qualification remains a distinct owner-approved operation, not a routine Scout. RG-02 repository and archive protection remains owner-side.


## Royal Qualification — explicit full-native successor candidate

The existing bounded Scout remains a separate mode, not full credit. Add exclusive exact commit request for full-native candidate; independently derive Grand tier from the exact commit in plan, Node and aggregate and verify browser checkout/request. Reuse the 16-shard active native/shared inventory and existing full mounted-browser harness without removing cases. Full receipt binds fresh verified standalone source/digest/bytes and same run/attempt, all 48 existing end-of-harness witness flags in Chromium and Firefox, complete 144 rotation cohort with cross-browser outcome agreement and accepted/refused work/effect receipts. Combined verifier independently reconstructs all original Node envelopes and full browser payload, rejects incomplete/substituted evidence; retains explicit legacyGateCredit:false. Full browser job only executes under full request, ordinary Scout unchanged. Synthetic contract tests added; full run unrequested on this implementation push. Full hosted qualification, exact per-test historical disposition and shared consumer resolution remain outstanding. Grand here is the native experimental tier, not the legacy ARES tournament or existing production CI. Existing full gate and release/Pages untouched. Owner approval required before any deeper hosted run or permit activation/deletion.


## Royal Qualification — approved full-native execution

Exact implementation candidate `81c01433ad430aba35bce0ee7cb3bdf1ebb149d9`: [Fast 47042710095](https://github.com/xbwtyz/Mappo/actions/runs/47042710095), [Sentinel 47042710107](https://github.com/xbwtyz/Mappo/actions/runs/47042710107), [draft 47042715967](https://github.com/xbwtyz/Mappo/actions/runs/47042715967) passed; unrequested successor 47042710098 correctly skipped. Owner explicitly approved one full native successor qualification and then confirmed green. This docs-only exact-head request runs the explicit Grand native Node corpus across the 85 active native/shared test files, full existing two-browser harness and 144 mounted rotation trials, with same-source/run/attempt combined evidence and legacyGateCredit:false. Ordinary Fast Checks remain Scout; no legacy full CI, ARES tournament, publication, retirement or permit activation requested. Full proof pending; semantic coverage and shared-consumer reconciliation and exact retirement batch approval remain separate gates.


## Royal Qualification passed; Royal Reckoning — shared-contract first pass

Owner green. Exact no-deletion head `2017dc096cd5ac5a722178cfebfb11b0f412bd81`, tree `9305348d2c7d20d32edb80096f2c5f7d80ed0473`. [Full native successor 47043099981](https://github.com/xbwtyz/Mappo/actions/runs/47043099981) 19/19, attempt 1, 3m57s elapsed; [Fast Checks 47043099950](https://github.com/xbwtyz/Mappo/actions/runs/47043099950) 18/18; [Sentinel 47043099960](https://github.com/xbwtyz/Mappo/actions/runs/47043099960) and [draft CI 47043108923](https://github.com/xbwtyz/Mappo/actions/runs/47043108923) passed. Inspected all 16 original Node shard log summaries: shard-order case counts 26, 34, 41, 34, 39, 111, 27, 25, 25, 22, 27, 49, 29, 126, 35, 55; 705 passed, 0 failures/cancellations/skips/TODO. Combined aggregate reports 85 files, Grand tier, two browsers, 48 witnesses per engine, 144 rotation trials. [Browser log](https://github.com/xbwtyz/Mappo/actions/runs/47043099981/job/144036207461) shows matching Chromium and Firefox outcomes: each 42 accepted and 30 safely refused (parcels 12/12, first and last buildings 12/12 each, building-provider 0/12, roads and junctions 3/12 each). These are tested engine outcomes, not 60 test failures. [Combined verifier](https://github.com/xbwtyz/Mappo/actions/runs/47043099981/job/144037590224) verified 821402-byte standalone, SHA256 `0d8c67bea72c0b7e414f01e464e290f2125762fba5406dfc323f139ee63574af`. No legacy production gate credit; no extrapolation of native behavior to Schema 11. This documentation commit records historical evidence, not full qualification of a new head.

### Shared-contract consumer disposition (23/23 inspected, direct-source first pass)

All 23 exact shared files were opened at the qualified head. The following records direct imports, representative file literals and/or assertion scope. This is not a complete transitive import or dynamic-path closure, and does not authorize removal. Keep all shared tests and their dependencies until the corresponding successor contract is proven and approved.

| Shared test (tests/ prefix, .test.js suffix) | Observed dependency / scope | Required disposition |
| --- | --- | --- |
| build | Legacy core/version, water, districts, city model, isolated worker bundler, root index and versioned dist, schema2 fixture | Retain legacy build pair and fixtures; independently qualify native packaging counterpart before transition |
| c7-junction-preview-worker | Legacy city model, road graph/impact/inspection, reflow, worker, road application/preview and project format | Retain old worker/Apply contracts; map stale/atomic/clone-safe invariants to native equivalents or gaps |
| c7-p2-worker-cancellation | Legacy city model, road preview, junction worker client | Retain; native cancellation and superseded work witnesses need explicit comparison |
| ci-adaptive-execution | ci-node-timing and ci-focused | Keep active exact assignment and push-range checks |
| ci-archive | ci-archive, legacy root/build references in policy fixtures | Keep archival admission/parent evidence checks; retain relevant legacy paths until reviewed |
| ci-ares-p7-qualification | ARES P7 qualification, pilot and reporter research scripts | Retain historical tournament evidence contracts; no automatic native equivalence |
| ci-browser-suites | browser-suites.json, package.json and legacy browser script inventory | Keep existing production browser suites and their consumers pending explicit gate transition |
| ci-focused | ci-focused, retirement permit, distribution/research audits, security sentinel | Active routing and fail-closed protection; retain |
| ci-node-timing | ci-node-timing | Active timing/assignment and evidence completeness; retain |
| ci-trigger | ci-trigger | Active admission/marker/ready-PR routing; retain |
| core | Legacy PRNG, city model, survey, geometry, camera and version | Retain; compare reproducibility and geometry assertions against native generator |
| dev-opt-ci-diagnostics | Research CI diagnostics and diagnostics scripts | Preserve exact-run/failure handling; trace active consumers before relocation |
| dev-opt-diagnostics | Research contract and diagnostics scripts | Preserve original failure evidence/context; trace consumers |
| dev-opt-hosted-build | hosted-build-transfer, legacy index/version and dist literals | Retain hosted transfer contract and legacy build paths until native equivalent and production transition |
| dev-opt-research-shards | Research contract and shards | Preserve exact partition/aggregate invariants; trace shared research users |
| dev-opt-research | Research contract and runner, actual LARE pilot | Retain; distinguish reusable infrastructure from legacy experiment implementation |
| dev-opt-sre-four-shards | SRE pilot and research contract | Retain partition and exact shard evidence tests; legacy experiment dependencies unresolved |
| dev-opt-sre-pilot | SRE pilot and research contract | Retain cross-revision permission/budget/evidence guarantees and research dependencies |
| dev-opt-work-cycle | checkpoint, metrics, manual acceptance, legacy project format/version, ci-full-contract, ci-run-report | Retain active checkpoint and evidence verification; native-first adaptation needed before legacy path removal |
| h1-release-policy | Existing manual stable/exact-green-main release workflow assertions | Retain existing release gate; separate owner-approved production transition |
| persistence | Legacy format, validation, file I/O, recovery, city model, project UI and geometry | Keep legacy save contracts until explicit transition; native archive coverage is not migration coverage |
| road-preview | Legacy city/road model, impact/inspection, preview, building-app helper, project format | Retain; compare selection, authoritative preview, correction and Apply behavior against native |
| schema-12-nw01-calibration | Legacy geometry and reconciliation-budget calibration | Keep designated historical calibration; decide whether it remains required or becomes archived evidence |

Direct-source groups: six legacy runtime/calibration tests (build, two C7 worker tests, core, persistence, road-preview) plus NW01 calibration (seven total); remaining sixteen infrastructure/research/CI/release contracts. Every shared entry stays retained. No claim that these tests constitute complete semantic coverage of the 1146 historical candidates. The original full native proof removes one blocker, not the need for per-test legacy disposition, complete durable research manifest, dynamic reference review or separate bounded deletion authorization. The five-file pilot is output-only; maintain the dormant permit until owner explicitly authorizes the exact pilot and any remaining pilot-specific conditions are satisfied. Next: research manifest completeness and per-test semantic dispositions; batch compatible audit work, then present specific pilot authorization. No runtime, test, workflow, permit, archive or production changes; ordinary documentation Scout only, no new full or Grand request.
