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
