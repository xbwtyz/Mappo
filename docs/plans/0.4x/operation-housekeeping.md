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
