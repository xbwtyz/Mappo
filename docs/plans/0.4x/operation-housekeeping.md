# Operation Housekeeping — MappoStudio repository organization

Owner directive 2026-12-02 Pacific: abandon independent transfer and clean the existing `xbwtyz/Mappo` repository. MappoStudio is the application name; Mappo internal shorthand. Preserve Git history and current legacy main, releases, tags, Pages, PR evidence, and all native capabilities. Keep New World on the authorized feature branch. The entire New World operation remains the 0.4.0 release gate. Do not infer approval to merge, publish, rewrite history or delete historical releases.

## Inventory baseline

Qualified branch `032ee6956bf0c66f281f71fbdd90d885a1301c68`, tree `bd018255748a1c07e0d3c0bbe5f04c91affba16f`; legacy main baseline `66fbd5bf43e93c5724e9fe5e3dc7a1a8b41fa8f9`. Git tree blob counts (not LOC or repository storage size):

| Area | Files | Treatment |
| --- | ---: | --- |
| Total | 3573 | Retain history |
| src | 331 | 63 native, 268 other source; prove dependencies before retirement |
| tests | 1396 | 1228 top-level *.test.js, 59 native-specific; retain shared tooling/contract coverage |
| scripts | 383 | Audit native build, QA, CI and shared research support |
| docs | 1311 | 920 research; preserve historical evidence and index active material |
| dist | 130 | 143798616 blob bytes; historical retention policy applies |
| .github | 15 | 14 workflows; preserve exact-head gates and publication safeguards |
| remaining root/style | 7 | distinguish legacy entrypoint from native build |

The existing native standalone builder rejects dependencies outside src/native and non-relative imports. Hosted Native Preview qualified on the exact baseline. This is runtime isolation evidence, not proof that CI, tests, packaging, documentation or research dependencies are isolated.

## Bounded cleanup sequence

| Step | Objective | Acceptance |
| --- | --- | --- |
| HK-01 | Reorient repository navigation and inventory | Root README, documentation and plan indexes prioritize native work; old history accessible by pinned link; clarify agent rules; no runtime or workflow changes |
| HK-02 | Dependency and coverage map | Trace native runtime/build/QA, CI planners, test imports, tooling, fixtures, generated assets and docs; classify active/shared/legacy/archive; identify all consumers before relocation |
| HK-03 | Establish native-first verification/build entrypoints | Keep native offline artifact and exact-head Scout/Preview, API contract and historical compatibility/refusal checks; propose explicit separate legacy qualification lanes; no test deletion to get green |
| HK-04 | Separate legacy source and fixtures | Only after HK-02/03 proof; incremental relocations or removal from development tip of genuinely obsolete files using normal commits, preserving historical refs; validate build and test closure |
| HK-05 | Rationalize research and historical distributions | Prefer indexed Git history and existing pinned archival references; specific retention-policy proposal before removing any compiled snapshot or research evidence; no history rewriting |
| HK-06 | Reconcile docs, packaging and workflow entrypoints | Active documentation and source consistent; distinguish native dev version/build from historical release entrypoints; no unapproved release or full suite routing change |
| HK-07 | Qualify cleaned native baseline | Exact-head hosted Scout, Native Preview and draft checks, dependency parity, archive/history/API evidence and playable build; continue U-09B |

HK-01 candidate is navigation/documentation only. Future relocation and retirement require the exact dependency/retention evidence in this plan and a bounded approved implementation. Existing protected retention and CI policies remain operative. Do not alter legacy main or MappoStudio separate repository. Do not claim storage savings from removing tracked tip files; history remains retained.


## HK-01 cancellation and HK-02 dependency reconnaissance

HK-01 `b9f750f53d828c24472407f322920e42fdf44bad` changed only Markdown, but root README.md was not on the exact native route allowlist. [Fast Checks 47020736978](https://github.com/xbwtyz/Mappo/actions/runs/47020736978) selected broad fallback; owner canceled. Draft CI correctly skipped full suites. No qualification credit from cancellation. Compared complete untruncated Git trees against pinned main: 237 changed blob paths, no removed blobs, sole non-admitted path README.md. Correction admits exactly README.md, with selector tests and policy documentation; no exemption for generic roots or shared code. Existing native runtime and qualified preview remain unchanged. Exact corrective Scout pending.

### First dependency map (not a completed removal audit)

| Consumer / lane | Dependencies confirmed from source | Classification / implication |
| --- | --- | --- |
| Native offline build | scripts/development/native-standalone.mjs, entry src/native/preview-app.js, recursively traversed relative imports; rejects escape from src/native | Active runtime boundary |
| Native Preview | .github/workflows/native-preview.yml, standalone builder, native-browser-qa.mjs and native-browser-helpers.mjs, Playwright pinned 1.56.1, native modules, docs/api/0.33.0/manifest.json | Active verification |
| Native API/fireproof tests | native-public-api.test.js, native-fireproof.test.js, manifest, helper, host/runtime | Active contract |
| Native qualification tiers | native-world-qualification-tiers.test.js imports scripts/ci-focused.mjs; Grand test consumes tier helper, host, archive and relationship validator | Active shared routing dependency; preserve all tiers |
| Royal Procession | native-group-api-tournament.mjs, royal-procession workflow, native standalone artifact, checkpoint cohort JSON and grand baseline Markdown | Active opt-in research; do not delete evidence |
| Schema 12 NW01 calibration | tests/schema-12-nw01-calibration.test.js imports src/core/geometry.js and src/core/reconciliation-budget.js | Legacy/shared calibration dependency; **not removable yet** |
| Fast Checks | ci-fast.yml invokes ci-trigger, ci-archive, ci-focused, CI full contract and weights; preflight and all parallel jobs still run legacy npm build and check root index.html/dist parity | Shared qualification explicitly depends on legacy packaging even for isolated native changes |
| Legacy packaging and full gates | package.json at 0.3.0, scripts/build.mjs, src/core/version.js, index.template.html, root index.html, current dist pair; main/review full inventory | Protected until separate native-first verification contract is qualified and approved |
| Releases/Pages | manual workflows; historical distributions, release and retention policy | Archive/protected; no deployment or deletion |

A broad inventory does not establish individual files as dead. A bulk test-import scan hit connector call limits; full transitive dependency and dynamic path/fixture audit remains HK-02 work. Do not start deletions or claim full separation based on this reconnaissance. Next: finish native test and CI dependency mapping with bounded batches and design the native-first build/verification path (HK-03). Keep legacy full gates intact until replacement is separately authorized and qualified.


## HK-02A qualification and HK-02B census

HK-02A exact head `31306c89d3c104252fc4b6e487c8d94c39184070`: [Fast Checks 47021870710](https://github.com/xbwtyz/Mappo/actions/runs/47021870710) 18/18, [draft CI 47021878258](https://github.com/xbwtyz/Mappo/actions/runs/47021878258) route only; observed CI_FOCUS nativeFoundation=isolated, qualificationTier=scout, 82 selected files across 16 shards (infrastructure + native-foundation). Owner green. Native runtime unchanged from qualified departure; do not relabel the old browser run.

### Native test consumer census (60/60 inspected)

All 59 native-specific top-level Node test files plus schema-12-nw01-calibration.test.js were retrieved at the exact HK-02A commit, in four batches of 15. Scanned relative string literals and file/process access calls; this is static reconnaissance, not a dynamic coverage proof.

| Outside native runtime | Direct consumer(s) / reason |
| --- | --- |
| scripts/development/native-standalone.mjs | native-preview.test.js builds the standalone |
| scripts/development/native-browser-helpers.mjs | native-fireproof.test.js; browser harness support |
| docs/api/0.33.0/{manifest.json,reference.md,quickstart.md} | native-public-api.test.js; fireproof reads manifest |
| scripts/ci-focused.mjs | native-world-qualification-tiers.test.js; also consumed via native displacement and Grand helpers |
| src/core/geometry.js; src/core/reconciliation-budget.js | schema-12-nw01-calibration.test.js; both modules contain no relative imports detected in scan |
| Native test helpers | displacement-support.test.js, qualification-tiers.test.js; tests themselves are active |
| Other explicit relative paths outside native runtime | None detected in remaining inspected native tests |

No legacy save fixture reads were found in those 60 tests. This does not mean the existing legacy smoke/CI infrastructure is independent.

### Mandatory smoke and CI dependencies

The seven exact smoke names from ci-focused.mjs are build, core, persistence, ci-trigger, road-preview, c7-junction-preview-worker and c7-p2-worker-cancellation. Six are legacy-dependent; ci-trigger tests shared workflow routing and reads ci.yml/ci-fast.yml. The first four are explicitly required by selectTests.

- build: legacy version, water/river and district/city models, worker bundler, index.html and versioned dist pair, historical save fixture and schema10 helper.
- core: legacy geometry, PRNG, city model, survey generator, renderer camera, version.
- persistence: legacy format, validation, recovery, project-files, file IO, city model, geometry adapter, version, historical fixture files.
- road-preview and C7 worker checks: legacy road/city/editor/worker modules and helper/format paths.
- ci-focused imports ci-full-contract and ci-node-timing; timing uses tracked top-level tests and ci-node-weights.json. Legacy build/parity is performed in preflight and parallel runners even for the native isolated route.
- The infrastructure profile additionally selects CI/dev-opt/release policy tests. Their legacy paths must remain available until audited and explicitly separated; no claim that all are native-only.

The census establishes the direct native and mandatory smoke boundary. Deletion safety still requires transitive closure and verification of dynamic consumers; legacy full-gate paths remain deliberately retained.

### HK-03 proposed native-first contract (next owner-green implementation boundary)

Keep existing full review/main/merge/release CI and legacy build/parity exactly intact initially. Add a separately identified, exact-head native lane for draft development only: build deterministic standalone twice and compare bytes, validate manifest SHA and offline browser evidence, retain native/schema12 test inventory, exact selection/replay and completeness plus a qualified shared routing/contract set. Do not equate a successful native lane with full CI. Preserve historical smoke/calibration and legacy checks in the existing lane; before any reduction of duplicated legacy builds, explicitly establish what those checks protect and qualify a replacement/unchanged legacy evidence contract. No arbitrary root-path admission, no missing/deleted-test bypass, no Grand runs or full CI merely to clean documentation.

First HK-03 slice should establish a native build parity verifier using the already-existing builder and test surface, without editing the full workflow. Subsequent routing/legacy separation changes require reviewed exact-scope policy and test proof, including real hosted evidence. Retire only genuinely obsolete paths after this contract qualifies and the retention rules are reconciled.

HK-02B is a documented census and proposed boundary, not removal authorization or runtime isolation proof beyond the existing builder. No runtime, workflow, test, schema or package change in this batch.


## HK-02B qualified; HK-03A native standalone parity

Exact census head `62b0a7931fdac868fb516276af1daf43316b3473`: [Scout 47022651440](https://github.com/xbwtyz/Mappo/actions/runs/47022651440) 18/18, observed isolated Scout 68 selected files; [draft CI 47022656526](https://github.com/xbwtyz/Mappo/actions/runs/47022656526) success, full suites skipped. Owner green.

HK-03A candidate: existing isolated standalone builder now exports writeNativePreview and verifyNativePreview, with CLI --verify. Re-read actual HTML bytes and exact existing manifest fields, check valid expected source SHA, byte count and digest, and compare against fresh deterministic output. A self-consistent forged HTML/manifest pair fails parity. Local non-CI source null remains supported, hosted workflow independently checks checkout SHA and verifies retained HTML before and after Firefox/Chromium QA. Added temp-directory regression for correct build, source, size, hash, malformed manifest, substituted bundle, missing file and restoration. No manifest format, application runtime, schema, public API, full CI or legacy parity change; native preview scope already admits these exact paths. No legacy smoke or other tests removed. Qualification pending. Next HK-03B: native smoke inventory and explicit separation design, retain existing legacy checks until independently qualified replacement contract.


## HK-03A qualification and HK-03B minimum native smoke contract

Exact HK-03A `417c564301ced51073c4aacc5aca109950013529`: [Scout 47023445242](https://github.com/xbwtyz/Mappo/actions/runs/47023445242) 18/18, observed isolated Scout 68 selected files, [Native Preview 47023445470](https://github.com/xbwtyz/Mappo/actions/runs/47023445470) success, [draft 47023449847](https://github.com/xbwtyz/Mappo/actions/runs/47023449847) success. [Playable verified artifact](https://github.com/xbwtyz/Mappo/actions/runs/47023445470/artifacts/15678924505). Owner green.

HK-03B candidate adds explicit immutable NATIVE_SMOKE_TESTS (12 files) and verifies every file exists in the exact tracked inventory and is present in the selected native plan. The plan records the independently derived nativeSmoke list; exact plan reconstruction in test/shard/completeness already rejects any substituted plan. Covers native preview and deterministic artifact, generation, public API and Fireproof, structure, geometry, relationship integrity, authority, archive, coordination, connectivity and recovery collection. Missing or unselected required files and duplicate inventories fail closed. Unit tests pin the list, exercise all missing/unselected cases, check detached return and prove additional native/calibration tests and legacy smoke remain selected. The native smoke contract is a minimum floor, **not** an abbreviated replacement for full native Scout. No tests removed, no legacy/full-gate change, no runtime or build change. Existing browser artifact remains linked to its own exact source; qualification pending.

Next HK-03C: design/implement the isolated native build lane without changing full/main or fallback gates; audit all legacy build tests and CI consumer assertions before changing preflight/shard parity. Do not weaken the historical smoke or full coverage contracts silently.


## HK-03B qualified; HK-03C1 lane scheduling

Exact HK-03B `bb0abde5d71e18c3246e7d3b119c210e7a4e9a58`: [Scout 47024486301](https://github.com/xbwtyz/Mappo/actions/runs/47024486301) 18/18; [draft 47024492647](https://github.com/xbwtyz/Mappo/actions/runs/47024492647) passed. Observed isolated Scout, 82 files, all 12 required native smoke files. The 16 weighted groups mixed native/shared consumers in every runner. Owner green.

HK-03C1 candidate partitions the *unchanged* selected test inventory into native-only and shared build consumers on independently established isolated route only. Exact conservative list of 51 audited native tests; qualification tier/Grand/displacement helpers, schema12 calibration, CI and legacy tests, and unknown new native-named tests remain shared. Existing weight-based shard-count cap unchanged; allocate nonempty lanes proportionally to historical weights with file-count bounds and independently reconstruct the deterministic assignment at execution/completeness. Single-runner mixed assignments remain shared; full, fallback and other draft routes use their unchanged scheduler. Tests cover complete unique file assignment, determinism, all shard counts, zero weights, unknown paths, mixed lane and full fallback. No build steps skipped yet. Next HK-03C2: use verified assignment in parallel runners to compile native-only lanes independently while retaining exact legacy preflight and shared-lane parity. No runtime or workflow changes in C1. Qualification pending.


## HK-03C1 qualified; HK-03C2 independent shard compilation

Exact C1 `cfe89d8aefebdb3c2312c7523ed703ae502b581c`: [Scout 47025042642](https://github.com/xbwtyz/Mappo/actions/runs/47025042642) 18/18, [draft 47025052659](https://github.com/xbwtyz/Mappo/actions/runs/47025052659) passed. Actual isolated Scout 82 selected files, 51 native-only files in shards 1–13, 31 conservative shared files in shards 14–16. Owner green.

C2 candidate: a parallel runner must reconstruct the exact event, checkout, plan, inventory, assignments and tier using the existing runCLI verification before it can emit a build lane. Only an isolated non-broad native-foundation plan with an entirely audited native assignment can use the existing native standalone builder plus --verify. All shared, unknown, mixed, fallback and non-isolated assignments retain legacy npm build and root/dist clean parity; legacy preflight and single-runner behavior remain unchanged. No test omitted and no full/main/merge/release change. Explicitly admit only the exact ci-fast.yml path to the pinned route for this reviewed correction, retaining additive infrastructure tests. Tests cover malformed/out-of-range shard, mixed/unknown/fallback routes, exact workflow admission, both build paths and reconstruction order. At the C1 assignment, 13 of 16 parallel legacy builds can be replaced; including preflight 17 to 4 legacy compilations. Native verification adds native builds; no measured compute or wall-clock improvement claimed yet. Qualification pending; actual lane logs and same-attempt completeness required before further retirement.


## HK-03C2 qualified; HK-04A retirement admission boundary

Exact C2 `3d2e37986669f22bcb62b1b2fd7311f7796b9402`: [Scout 47025508091](https://github.com/xbwtyz/Mappo/actions/runs/47025508091) 18/18; [draft 47025513873](https://github.com/xbwtyz/Mappo/actions/runs/47025513873) passed. Observed isolated Scout 82 files and 12 smoke files. Verified actual job steps: preflight plus shards 14–16 legacy parity success; shards 1–13 native parity success and legacy step skipped. 17 to 4 legacy compilations (76.5% reduction); no wall-time or total compute savings asserted. Owner green.

HK-04A [legacy retirement inventory and decision](housekeeping-legacy-retirement.md) enumerates every tracked historical distribution by immutable blob identity and compares legacy groups against the pinned main tree. The existing retention rules explicitly prohibit routine historical build deletion and require specific approval, while the current full CI, release and Pages contracts depend on legacy packaging. Current isolated routing also deliberately fails closed on deleted files or shared paths. Do not change these guards merely to obtain green results. No deletions or workflow changes in this batch.

**Decision needed before HK-04B:** approve a draft-only retirement policy using a verified immutable legacy snapshot, with a separately qualified native successor to the existing full-gate contract before any legacy source/test removal. Preserve historical releases, save fixtures, distribution identities and legacy main. Approve reference-audited archival candidates individually or in an explicit bounded batch; do not infer approval for Pages, tags, main, release, history rewrite or irreversible deletion. Until then, do not retire protected files. This records a real policy blocker rather than silently replacing old guarantees.


## HK-04A qualified; HK-04B owner-approved archival policy

Exact HK-04A `69aa19f5f5547c2289fa3c66a5e2c8199bc86337`: [Scout 47026130696](https://github.com/xbwtyz/Mappo/actions/runs/47026130696) 18/18, isolated Scout 68 selected files; [draft CI 47026136630](https://github.com/xbwtyz/Mappo/actions/runs/47026136630) passed. Owner approved the archive and native-only development approach on 2026-12-02 Pacific.

Created and independently read back [archive/mappo-0.3.0](https://github.com/xbwtyz/Mappo/tree/archive/mappo-0.3.0), ref points exactly to `66fbd5bf43e93c5724e9fe5e3dc7a1a8b41fa8f9`, tree `15fe5eded449e8c59d25cdd9b3abfec64c856609`. This is the legacy 0.3.0 code baseline, not a claim of release publication. Existing main unchanged. Archive is operationally frozen; branch protection/ruleset has not been applied or verified because connector does not expose the necessary settings operation. Never move/delete this ref; use pinned SHA links for durable evidence.

Approved direction: preserve legacy archive and history; make development tip native-first via normal commits; qualify successor native full gate before retirement; explicit bounded reference-audited batches, not blanket deletion. Retention amendment recorded. No main, release, Pages, tag, force push or irreversible deletion authorization. No files retired in HK-04B.

Next HK-04C: implement additive successor native qualification contract, initially separate from existing full gate, with opt-in hosted qualification rather than automatic Grand/full invocation. [Successor design](housekeeping-native-gate.md). Actual legacy retirement follows evidence and bounded batch approval, not merely this document.


## HK-04B qualified; HK-04C1 successor inventory

Exact archive-policy head `c321a77faab73fdd7c6524d9e3e01ed223541a6b`: [Scout 47027036628](https://github.com/xbwtyz/Mappo/actions/runs/47027036628) 18/18, isolated Scout 68 files; [draft 47027046780](https://github.com/xbwtyz/Mappo/actions/runs/47027046780) passed. Owner green. HK-04C1 implements explicit native/shared inventory and exact archive-blob historical classification, independently derived from current tracked files and pinned archive tree. All 1,228 existing test files retained; new dedicated test adds one. No legacy files deleted, no actual gate replacement or full/Grand request. See [successor contract](housekeeping-native-gate.md). Qualification pending.


## HK-04C1 qualified; HK-04C2 regression contract

Exact C1 `0134901f0f60e264e9e833decd492e48a36c0891`: [Scout 47027592176](https://github.com/xbwtyz/Mappo/actions/runs/47027592176) 18/18, isolated Scout 83 files; [Native Preview 47027592153](https://github.com/xbwtyz/Mappo/actions/runs/47027592153) passed, [playable artifact](https://github.com/xbwtyz/Mappo/actions/runs/47027592153/artifacts/15682650855); [draft 47027598561](https://github.com/xbwtyz/Mappo/actions/runs/47027598561) passed. Owner green. C2 adds independent successor Node plan/run/complete evidence and negative regression tests; no successor hosted run yet, no legacy retirement, no runtime change. See [contract](housekeeping-native-gate.md). Qualification pending.


## HK-04C2 qualified; HK-04C3A Swift Preview

Exact C2 `b847ee32631ef5a2a63db052cbe128ddf07dabd2`: [Scout 47028348882](https://github.com/xbwtyz/Mappo/actions/runs/47028348882) 18/18, [Native Preview 47028349855](https://github.com/xbwtyz/Mappo/actions/runs/47028349855) success, [artifact](https://github.com/xbwtyz/Mappo/actions/runs/47028349855/artifacts/15681364687), [draft 47028356083](https://github.com/xbwtyz/Mappo/actions/runs/47028356083) success. Owner green and approved tiered browser qualification. C3A separates Forge/Scout from full browser suite, narrows triggers and retains Grand unchanged; Vanguard conservative full fallback pending scenario partition. No legacy gates changed or files removed. See [successor plan](housekeeping-native-gate.md). Qualification pending.


## HK-04C3A qualified; HK-04C3B Vanguard rotation

Exact C3A `0b7cb349d0abf27476d9e793f5143773d1912bd0` passed Scout 18/18 and two-browser Scout; observed 55s elapsed versus 220s previous full browser run. C3B adds explicit bounded 48-trial rotation category and reuses all historical rotation assertions in Grand (144). No runtime changes or legacy deletion. This push requests only bounded Vanguard rotation. See [successor qualification](housekeeping-native-gate.md). Other targeted categories use full fallback pending dedicated extraction; qualification pending.


## HK-04C3B qualified; HK-04C3C/C4A

C3B `348b7a250b09aef88ab7e0da3e5b261a7c1c3ddf`: Scout 18/18, bounded Vanguard 48/48 verified outcomes (28 accepted/20 safe refusals), 61s elapsed, draft CI passed. Owner green and approved retaining a representative mounted rotation rather than routine tournament. C3C adds exact one accepted rotation per browser to Scout, no duplicate in Vanguard, Grand unchanged. C4A introduces opt-in Node-only successor Scout candidate workflow and exact plan/lane/report aggregation. Not invoked on this implementation push. C4B combined browser evidence and acceptance next; no full or Grand request, legacy retirement or publishing. [Successor contract](housekeeping-native-gate.md). Qualification pending.


## HK-04C3C/C4A qualified; HK-04C4B combined candidate

Exact C4A `e7ba4d054619fac1e8de7cb32bdc3fe719f0fcfc` passed 18/18 Node Scout, browser nine witnesses each engine (56s elapsed, 3.7s actual QA), draft; successor workflow correctly skipped without marker. Owner green. C4B connects same-run browser artifact/witnesses to independently reconstructed Node reports and explicitly bounded combined evidence. Opt-in successor Scout requested this push, no Grand/full, no legacy gate replacement or deletion. [Contract](housekeeping-native-gate.md). Qualification pending.


## HK-04C4B qualified; Royal Guard detour approved

Exact C4B `71f9834d9ceeb43ab70672ffcefe7b3ff1072860`: [successor 47031478221](https://github.com/xbwtyz/Mappo/actions/runs/47031478221) 19/19, 85 files, 668 actual passes, zero skipped/TODO/fail/cancel, 16 shard reports independently checked, 12 native/4 shared builds; both browser Scout engines and nine witnesses, [Fast 47031478195](https://github.com/xbwtyz/Mappo/actions/runs/47031478195) 18/18, Native Preview and draft success. HK-04C5 bounded proof accepted; not full successor replacement or retirement admission.

Owner approved [Operation Royal Guard](operation-royal-guard.md) before legacy retirement. RG-01 adds strict successor no-skip/no-TODO outcome evidence and false-green negatives, with baseline security findings. RG-02 settings require owner action: main and archive unprotected, rulesets list empty, connector cannot configure. Remaining RG-03–06 supply chain, adversarial evidence, coverage charter and security sentinel. No retirement or gate replacement until coverage reconciliation and explicit bounded approval. No full/Grand requested. RG-01 qualification pending.


## RG-01 qualified; RG-03A pinned draft workflow dependencies

Exact RG-01 `5f12250f6b12bba64f817ed6e62515e3ee2ccc08` qualified isolated Scout 18/18, 85 files, draft success; successor correctly skipped. RG-02 protection remains owner-side. RG-03A pins 34 action references and 2 container references across three active draft workflows to previously executed identities; adds exact pin regression. Full/main/release untouched; no new successor/Grand request. See [Royal Guard](operation-royal-guard.md). Qualification pending.


## RG-03A qualified; RG-03B test-only dependency isolation

Exact RG-03A `46255f2b862aea44e8afa7649873a07c374c4c9b` passed 18/18 and browser Scout, verified pinned Docker digest and action identities, draft green. RG-03B adds private Playwright lock and integrity-checked scriptless npm ci in two active browser workflows, optional macOS dependency omitted, root runtime unchanged, exact routing and graph regressions. Direct registry verification pending actual hosted install. No Grand, full or successor request. [Royal Guard](operation-royal-guard.md). Qualification pending.


## RG-03B1 correction

Exact RG-03B `d4969fad0fc9b8081d897d9ed6ff371cdefea961` Fast and draft green, Preview red (47035461493): npm ci installed two packages successfully; container Git diff compared two different manifest files instead of committed versions. Correct exact-source/scoped safe.directory and explicit HEAD comparison in both browser workflows; regression added. No weakening integrity or runtime changes, no Grand. Qualification pending; RG-03C deferred.


## RG-03B1 qualified; RG-03C exact Node toolchain

Exact correction `6bfa6cb4de6c61e6215d777d757fa817798f334a` Fast 18/18, locked npm ci and browser Scout both engines passed, draft green. Owner green. RG-03C pins nine active draft setup-node sites to qualified Node 22.23.5 / npm 10.9.9, verifies each, adds exact contract tests. Complete 15-workflow census records 12 remaining tag-based workflows for separate retirement/hardening. No runtime/full/release/Pages changes, no Grand. [Royal Guard](operation-royal-guard.md). Qualification pending.


## RG-03C qualified; RG-04 Royal Inquisition

Exact RG-03C `554c4036b79b1c9346af15b28af5f0b10e182dc3` Fast 18/18, 85 files, both browsers nine witnesses, pinned toolchain verified, draft green. Owner green. RG-04 tightens exact evidence identities, filenames, receipt and environment checks, adds adversarial cases and requests one bounded combined successor Scout. No full/Grand or deletion. [Royal Guard](operation-royal-guard.md). Qualification pending. Next RG-05, RG-06, coverage/retirement reconciliation, bounded authorized archive cleanup, packaging and final qualification, then resume U09B.


## RG-04 qualified; RG-05 Coverage Charter

Exact RG-04 `d98289d81dc1a1b3f6858cba307bb4bc235cf657` Fast 18/18, combined successor 19/19 with 85 files and 674 passed cases, both browser Scouts, draft green. Owner green. RG-05 establishes [Royal Coverage Charter](../../contributing/native-coverage-charter.md) for change-based evidence and explicit deeper qualification/retirement approval. Documentation only, existing gate behavior unchanged. Next RG-06, then HK-05A census, HK-05B exact retirement proposal, HK-05C approved cleanup, HK-06 packaging, HK-07 final qualification, U-09B and U-09C. RG-02 remains parallel owner action. No full or Grand. Qualification pending.


## RG-05 qualified; RG-06 Security Sentinel

Exact RG-05 `1647a87ef4ce18393edfec3cb5c21990ed657761` Fast 18/18 and draft green. RG-06 separate one-job bounded draft Sentinel: recognizable credential patterns in current changed text blobs, active workflow policy and isolated npm lock advisory audit, redacted output, high/critical/unavailable fail. Exact path admission and adversarial tests. No full/Grand or runtime change; no whole-history or container vulnerability claim. Owner-side settings remain outstanding. Qualification pending; HK-05A census next. [Royal Guard](operation-royal-guard.md).


## RG-06A qualified; HK-05A Royal Census

Exact RG-06A `6a0991dc8eb5fdb693083976abfaaaa43492c49d`: [Fast Checks 47038446932](https://github.com/xbwtyz/Mappo/actions/runs/47038446932) 18/18, [draft CI 47038452286](https://github.com/xbwtyz/Mappo/actions/runs/47038452286) passed, [Sentinel 47038446967](https://github.com/xbwtyz/Mappo/actions/runs/47038446967) passed with 256 text blobs, zero exclusions, zero credential findings, zero workflow findings and zero dependency advisories. Owner green. HK-05A records complete current/archived tracked-tree census in [retirement inventory](housekeeping-legacy-retirement.md): 3591 files, 286520331 uncompressed bytes; dist and research 84.3%. 128 historical dist paths (137381375 bytes) match archive exactly and are candidates for filename-specific review only. Active 0.3.0 parity and 3e6 witness excluded. No deletion, workflow or runtime changes; docs-only qualification pending. Next HK-05B bounded exact reference audit and proposal, HK-05C only after explicit approval and appropriate gate proof. RG-02 remains owner-side; archive ref still unprotected.


## HK-05A qualified; HK-05B1 Royal Appraisal

Exact HK-05A `c919bb585125e1cbeed28783fabeb0ab2c0dac4b`: [Fast Checks 47038788622](https://github.com/xbwtyz/Mappo/actions/runs/47038788622), [Sentinel 47038788638](https://github.com/xbwtyz/Mappo/actions/runs/47038788638), [draft CI 47038795571](https://github.com/xbwtyz/Mappo/actions/runs/47038795571) passed. Owner green. HK-05B1 adds read-only exact-source distribution reference census tool, opt-in on this existing Scout only, scanning all tracked text for all 130 literal basenames (including two protected witnesses), grouping generated outputs, docs/evidence and potential active consumers, and separately enumerating generic/dynamic path leads in executable and policy areas. Verify archived SHA for each distribution. Binary content, external links, transitive and constructed references not resolved by literal scan. Reports are leads, not deletion eligibility. Exact tool path admitted with additive infrastructure/native test coverage; no new runner, no changes to workflow, runtime, dependency or existing qualification tests. No retirement. Hosted report pending; next inspect report, verify active consumers and preserve pinned historical references, then research audit HK-05B2, coverage reconciliation HK-05B3, explicit retirement decree HK-05C1 and approved batches only. HK-06A native package, HK-06B documentation, HK-07 qualification, U-09B resume. Full successor proof remains required before legacy source/test removal.


## HK-05B1 qualified; HK-05B2 Royal Treasury

Exact HK-05B1 `19fbf21aeb1087d37fb2cec1db2a918be57fa2f5`: [Fast 47039334183](https://github.com/xbwtyz/Mappo/actions/runs/47039334183) 18/18, [Sentinel 47039334163](https://github.com/xbwtyz/Mappo/actions/runs/47039334163) and [draft 47039342057](https://github.com/xbwtyz/Mappo/actions/runs/47039342057) passed. Owner green. Hosted Appraisal report located in [shard 14](https://github.com/xbwtyz/Mappo/actions/runs/47039334183/job/144023576975): 130 rows, 85 matching text paths, 36 generic leads, five additional potential executable consumers; 123 doc-referenced candidates (123134914 bytes), five hold (14246461 bytes), two preexisting protected. Details in retirement inventory. HK-05B2 adds exact archived 920-path research audit (919 JSON and one unqualified patch), literal basename scan across tracked text, separate generic leads, self-reference exclusion, per-row and grouped classifications. Reuses read-only Git helpers; explicitly opt-in existing Scout only, exact path admission and additive tests. No deletion or full/Grand; report and qualification pending. Next HK-05B3 coverage reconciliation; unresolved distribution/research generic/active consumers and historical links remain blockers to actual retirement.


## HK-05B2 qualified; HK-05B3 Royal Reckoning — inventory reconciliation

Exact HK-05B2 `e4ff2898e14fea056d498e732d68c76a195f4c6b`: [Fast 47039797360](https://github.com/xbwtyz/Mappo/actions/runs/47039797360) 18/18, [Sentinel 47039797322](https://github.com/xbwtyz/Mappo/actions/runs/47039797322) and [draft 47039803406](https://github.com/xbwtyz/Mappo/actions/runs/47039803406) passed. Owner green. [Treasury evidence](https://github.com/xbwtyz/Mappo/actions/runs/47039797360/job/144025109699) summary: 920 archive-matched research paths, 844 no literal references, 65 documentation, 11 potential executable consumers; 62 generic leads. See retirement inventory; no candidate approved to delete. Current and archive recursive trees independently retrieved and complete; 1231 top-level Node test paths, 62 registered native + 23 shared + 1146 archive-identical historical; zero missing/unclassified. Historical prefix families are leads, not coverage proof. Existing qualified successor Scout evidence is bounded; full successor gate implementation and explicit qualification, shared contract dependency resolution and test-by-test coverage disposition remain outstanding. See [successor gate](housekeeping-native-gate.md). This documentation-only reconciliation does not authorize retirement. Before HK-05C1 approval, finish consumer and coverage dispositions and present exact bounded batches with exclusions; prepare a separately approved full successor qualification for legacy source/test removal. No new runner, full/Grand, runtime or deletion. Documentation qualification pending.


## HK-05B3 qualified; HK-05C1 Royal Decree

Exact HK-05B3 `9107df8c19a72087bf94738ac0d81c12d9a66148`: [Fast 47040264150](https://github.com/xbwtyz/Mappo/actions/runs/47040264150), [Sentinel 47040264134](https://github.com/xbwtyz/Mappo/actions/runs/47040264134), [draft 47040269909](https://github.com/xbwtyz/Mappo/actions/runs/47040269909) passed; successor correctly skipped. Owner green. [First conditional retirement pilot](housekeeping-retirement-decree.md) proposes five oldest development HTMLs (250567 bytes), exact archived hashes and four literal documentation references per path; no literal executable consumers. Generic review partially complete; current D/T routing forces full Node fallback and successor full gate remains outstanding. No deletion authorized or performed; proposed separate bounded routing correction requires approval, full successor requirement must be resolved before execution, remaining generic and external-link risks recorded. No CI/workflow/runtime changes. Documentation-only qualification pending. Next HK-05C1A consumer disposition and catalog, followed by explicitly approved routing and applicable full successor qualification before pilot deletion.


## HK-05C1 qualified; HK-05C1A Royal Catalog

Exact HK-05C1 `90f90ebae1018de3dd922391f0214bb8f0d21e34`: [Fast 47040973173](https://github.com/xbwtyz/Mappo/actions/runs/47040973173), [Sentinel 47040973223](https://github.com/xbwtyz/Mappo/actions/runs/47040973223), [draft 47040979864](https://github.com/xbwtyz/Mappo/actions/runs/47040979864) passed. Owner green to continue preparation. [Royal Catalog](housekeeping-retirement-decree.md) records pilot-specific review of all 36 original generic leads, archive links and independent three-tree matching of all five pilot blobs. Current/main/release/Pages protections unchanged, potential external URL impact and dynamic references remain limitations. No deletion or full/Grand request. Next HK-05C1B bounded exact-manifest retirement routing and negative proof; HK-05C1C full successor policy/qualification remains a separate gate. Docs-only qualification pending.


## Consolidated five-operation closeout — owner approved; Demolition Permit candidate

Exact Catalog `19d878cb5c80ac31b2ea6be514d6deaba4bc425e`: [Fast 47041476787](https://github.com/xbwtyz/Mappo/actions/runs/47041476787), [Sentinel 47041476749](https://github.com/xbwtyz/Mappo/actions/runs/47041476749), [draft 47041481597](https://github.com/xbwtyz/Mappo/actions/runs/47041481597) passed. Owner approved consolidating remaining work and proceeding with permit implementation, not actual retirement or a full/Grand run. Remaining operations: (1) Demolition Permit (HK-05C1B), (2) Royal Qualification (HK-05C1C, coverage reconciliation and separately authorized full successor proof), (3) Great Demolition (HK-05C2/C3 exact approved batches only), (4) Royal Reconstruction (HK-06 native package/docs), (5) Coronation (HK-07 final qualification; resume U-09B). No earlier constraints waived.

Permit candidate integrates exact five-path historical-output-only routing with independently reconstructed push/cumulative destructive statuses and archive/approval/before/current blob checks, exact draft branch, exact first deletion push plus only two catalog docs, subsequent unchanged historical deletion state, and full fallback for unknown changes. Approval pin deliberately null; no deletion exemption active. Actual route and selection retain raw changed paths, independently derived retiredPaths, additive infrastructure/native tests and exact-head plan completeness. Adversarial synthetic tests and exact tooling path admission; no workflow/runtime changes, no deletion, no full/Grand. Hosted proof of current dormant implementation pending; activation and actual first retirement still separately gated. See [decree](housekeeping-retirement-decree.md).


## Demolition Permit qualified; Royal Qualification candidate

Exact Permit `600ec6ebda82887c6730ce317538e797f037135e`: [Fast 47042197465](https://github.com/xbwtyz/Mappo/actions/runs/47042197465) and [Sentinel 47042197444](https://github.com/xbwtyz/Mappo/actions/runs/47042197444) and [draft 47042203596](https://github.com/xbwtyz/Mappo/actions/runs/47042203596) passed. Owner green; permit remains dormant. Royal Qualification adds an exclusive explicit full-native successor mode to the existing candidate workflow, retaining Scout and existing legacy gate. Full mode derives Grand native Node tier from exact commit request, independently verifies same-run/attempt full browser receipt, existing 48 browser witness fields per engine and 144 rotation cohort identities and receipts, deterministic native artifact and all 85 native/shared Node files. No change to full browser harness itself, no new workflow or automatic deep run. Ordinary Scout and Sentinel qualify the implementation; successor workflow is not requested on this push. Full-native candidate execution still requires explicit owner authorization. Semantic legacy coverage and shared dependencies remain separate unresolved requirements; full candidate proof does not equal legacy full-gate equivalence. No activation or retirement.


## Royal Qualification — approved full-native execution

Exact implementation candidate `81c01433ad430aba35bce0ee7cb3bdf1ebb149d9`: [Fast 47042710095](https://github.com/xbwtyz/Mappo/actions/runs/47042710095), [Sentinel 47042710107](https://github.com/xbwtyz/Mappo/actions/runs/47042710107), [draft 47042715967](https://github.com/xbwtyz/Mappo/actions/runs/47042715967) passed; unrequested successor 47042710098 correctly skipped. Owner explicitly approved one full native successor qualification and then confirmed green. This docs-only exact-head request runs the explicit Grand native Node corpus across the 85 active native/shared test files, full existing two-browser harness and 144 mounted rotation trials, with same-source/run/attempt combined evidence and legacyGateCredit:false. Ordinary Fast Checks remain Scout; no legacy full CI, ARES tournament, publication, retirement or permit activation requested. Full proof pending; semantic coverage and shared-consumer reconciliation and exact retirement batch approval remain separate gates.


## Great Demolition qualified; HK-06A Royal Forge

Owner redirected Housekeeping away from continued historical inventories and toward primary native development. Exact `4fd80abd3a44042486f01cd9de17232ce78de7f6`: [Fast Checks](https://github.com/xbwtyz/Mappo/actions/runs/47048149860), [Sentinel](https://github.com/xbwtyz/Mappo/actions/runs/47048149858), [draft CI](https://github.com/xbwtyz/Mappo/actions/runs/47048158211) passed. 104 historical dist snapshots retired cumulatively, 26 remain, 171506916 tracked bytes before Forge. Legacy archive/main unchanged. Research retirement, historical test semantic dispositions and remaining publishing holds deferred; no more routine historical audits. Native runtime is primary; root package is retained only for existing shared/production gate contracts.

Forge: private dependency-free native package in src/native, authoritative application/API/schema identity, branded versioned standalone title/header, explicit native build and verify commands, exact native packaging path qualification and parity tests. Existing artifact name and manifest schema remain unchanged for downstream consumers; root package/build, shared legacy tests, main/release/Pages untouched. Routine hosted Scout and Native Preview required; no full/Grand. Qualification pending. Next reconcile native-first guide and final baseline, then resume U-09B rather than another cleanup campaign.


## Owner decree — native-only active branch

Owner explicitly directed removal of the legacy kingdom instead of further small-batch review. Exact pre-cutover source `18870b60646b8e50bd46416c8da13737544b3904` remains recoverable in Git; legacy archive pinned at `66fbd5bf43e93c5724e9fe5e3dc7a1a8b41fa8f9`. Replace root build identity with native 0.4.0-dev, remove legacy runtime/build outputs and retired research/test/tooling from active branch, retain native tests, generic timing/reporter and independent same-run aggregate proof, security checks and opt-in native diagnostics. Routine native Scout now primary; no separate legacy gate or full/Grand by default. Existing main untouched; draft-only promotion guard refuses review-ready transition until separately approved native release gates. No archive/history rewrite. This is deliberate removal of archived legacy coverage from active development, not a claim that native tests reproduce every historical assertion. Qualification pending. Correct any native dependency or contract failures before resuming U-09B. Historical doc links may refer to pre-cutover paths; use pinned archive/pre-cutover history. Remaining owner-side branch protection unchanged.
