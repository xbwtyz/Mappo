# Royal Handoff — Mappo / Operation Royal Austerity

## Immediate state and authority

Owner requested this handoff while the next optimization was being drafted. Pause implementation after writing it. Resume only from live GitHub evidence, never assume a later user “green” proves qualification.

- Repository: https://github.com/xbwtyz/Mappo
- Branch: `feature/ares-p1-diagnostics`; draft/open/unmerged PR https://github.com/xbwtyz/Mappo/pull/164
- Last independently qualified executable source: `570a8fea837d8d91555f7a9149540ecc32e81813`.
- Qualified tree: `37f891bb7598ceffbed2e4cf2a42022f0d277baa`.
- This handoff is in a subsequent **documentation-only** commit. Read the live branch head; do not call its code SHA newly tournament-qualified. Executable code should remain byte-identical to the qualified source.
- Last verified main: `0c068b4a42389164618aac8f42e2f018cc9edaed` (verify again before stating current main).
- App `0.2.25-dev`, target `0.3.0`, Schema **11**, portable/workspace 1.
- Operation: approved RA-01–RA-10 efficiency campaign. First 50% work target still unmet.
- D-07/live integration remains paused until Austerity closeout **and owner continuation**. Return checkpoint: `docs/development/checkpoints/ares-d07-paused-royal-austerity.json`.
- Separate Schema 12 / Operation New World work exists on `docs/schema-12-constitution`, in another conversation. Do not cross streams. No schema, live/editor, merge, release or deployment work here.

Read `AGENTS.md`, `docs/contributing/development-rules.md`, `docs/contributing/dev-opt-work-cycle.md`, `docs/plans/0.3x/ares-project-deregulation.md`, `docs/plans/0.3x/ares-royal-austerity.md` and the D-07 checkpoint. The owner has already approved compatible detached optimization batches: no repeated micro-approval. GitHub-only CI; do not duplicate CI locally. No subagents unless explicitly authorized. Protect authored/unknown/hard infrastructure, exact selected road intent, generated-only reconstruction authority, shared accounting and all existing resource ceilings. Independent stored-city verification remains unchanged.

## Exact latest qualification

Tournament https://github.com/xbwtyz/Mappo/actions/runs/46359063156

- Head `570a8fea837d8d91555f7a9149540ecc32e81813`, attempt 1.
- All 17 jobs green; 575 seconds = **9m35s**.
- Aggregate job `141653067294` logged 200/200 matched and 300/300 experimental native cases, **60 matched +195 experimental v6 locks** retained, 500 details, zero truncation.
- Downloaded aggregate artifact `15349099812`, name `ares-qualified-46359063156-1`, size 1,307,005 bytes.
- ZIP SHA256 `396506c495bc8b2dcbde77dcd73b60d58448abd292837d7e158e41c62f88160e`, independently matched.
- All 32 reports have correct head/run/attempt, exactly four evidence inventories (`P7_GRAND_SCORE`, `P7_CD_CENSUS`, `P7_RL_CENSUS`, `P7_GRAND_SCHEMA11`), matching selected/native names, no skips/todos and all successful exits.
- All 500 source fingerprints, recovery flags, counts, delta hashes and structural certificates exactly match previous qualified boundary-memo run.

Fast Checks https://github.com/xbwtyz/Mappo/actions/runs/46359063177

- Same exact head/attempt, all six jobs green, 109 seconds.
- Completeness job `141650386392`: **155 tests, 23 files**, including all four new `tests/ares-p7-graph-record-memo.test.js` cases.
- Original `ares-p7-graph-memo.test.js` and `ares-p6-budgeted-graph.test.js` were not selected by this Fast run. Their default paths were preserved, and all 500 whole-city native cases ran, but do not claim those unit files ran. Ensure they are included in the next substantive graph acceptance where relevant through existing supported routing; do not weaken or silently change CI coverage.

Permanent latest analysis: `docs/research/evidence/p7-royal-austerity-graph-record-46359063156-summary.json`.

| Budget | Recoveries | Total work | Reduction from RA-01 |
|---|---:|---:|---:|
| 8M | 26/100 | 2,448,697,448 | 28.4681% |
| 16M | 34/100 | 2,726,224,753 | 24.4162% |
| 32M | 52/100 | 3,085,511,950 | 25.2818% |
| 64M | 71/100 | 2,523,105,997 | 45.5904% |
| 128M | 72/100 | 2,495,545,683 | 36.3151% |

255 successful city/budget combinations; **72 unique cities**, not 255 cities. At 128M average work is 24.955M/city; original 39.186M. First target total <=1,959,290,946 (50% reduction), still 536,254,737 work away. Work units are accounting, not milliseconds. Current observed median 128M time 9,778.5ms versus previous 8,528ms did not improve; CI contention is uncontrolled. Never claim causal runtime improvement.

## What the last qualified code does

`ares-p7-graph-record-memo.mjs` reuses completed immutable junction/road **copies** across different whole-graph builds. Full exact content keys include IDs, signed zero and nested unknown metadata. Mutable inputs are re-keyed every time. Own-descriptor audit bypasses accessor/non-data inputs. Capacity 8,192 entries, 4M key chars, 64K per key; oversized/full cases compute without retaining. Descriptor audit, serialization, lookup and key storage are charged; incomplete copy/storage never inserts.

`ares-p6-budgeted-graph.mjs` accepts an optional record memo; historical default remains fresh. `createP7GraphMemo({recordReuse:false})` retains the old default, while fresh P7 roots opt in. All duplicate indexing, graph classification, intersections, adjacency, connectivity, terminal extraction and issues still run. No partial topology or validity result is cached by record reuse. Independent graph oracles and stored-city verification do not receive it.

At 128M: 1,036,812 record hits; 52,573,748 gross avoided copy work; 20,789,960 lookup and 113,910 storage work. Actual root saving is 30,276,263 (another **1.1987%** versus boundary memo). Retain the measured improvement, but do not spend the next session micro-tuning this small gain.

## Current incomplete candidate — preserved as a draft patch only

`docs/research/drafts/p7-overlap-preparation-unqualified.patch`

Patch base: `570a8fea837d8d91555f7a9149540ecc32e81813`.
Patch SHA256: `d1893d8a54bc363256f555b0c104836725686c2f6d9d52ae39ee264585c9aaff`.

**Not installed in executable branch source. No tests written, no tests or syntax checks run, no CI request for this candidate, no qualification or savings claim.** Scratch contains partially edited source versions; GitHub contains only this documentary patch. If using the same scratch environment, compare before applying to avoid double application. If scratch is lost, the patch preserves all draft work.

Hypothesis: `measureBlockAncestry` repeatedly calls `roadFaceOverlapArea`, which triangulates both polygons afresh for every overlapping old/new face pair. Existing bounding-box rejection already filters disjoint faces. Reuse completed pure triangulations while retaining every original pairwise triangle clip, exact bounds comparison, triangle order, area summation, ancestry thresholds and downstream verification.

Draft changes span five files:

1. New `scripts/development/research/ares-p7-overlap-preparation.mjs` imports existing `triangulateRoadFace`, `boundsOf`, `polygonSignedArea`, `clipToConvexPolygon`. Root-scoped exact coordinate keys preserve vertex order and signed zero; audit own coordinate/index data descriptors. Rings <=8 vertices bypass caching; >1024 also bypass. Re-key mutable rings every lookup.
2. Caps: 2,048 entries, 2M key chars, 65,536 retained triangle point slots. Charge audits/keys and retained points/boxes/key before insertion. Cache only completed triangulations; preserve original exceptions, no insertion after interrupted computation or storage. Prepared triangles and boxes are frozen. Existing clip loop copied exactly, with no altered arithmetic/tolerances/order.
3. `ares-p7-fresh-boundary-input.mjs` owns a new root-scoped memo/accessor.
4. `ares-p7-border-broadening-new-lands.mjs`: optional `measureBlockAncestry(...,{overlapPreparation:null})` default remains original. Only fresh preparation calls opt in. Other overlap checks, production geometry, ownership verification and final stored-city verification unchanged.
5. `ares-p7-grand-recovery.mjs` and `ares-p7-grand-schema11-register.mjs` expose/assert finite bounded `overlapPreparation` telemetry. Existing all-255 v6 gates unchanged.

Review carefully before continuing. Key audit/storage cost may outweigh triangulation saved, especially on ordinary small faces; the <=8 bypass is only an unmeasured hypothesis. Do not tune indefinitely if marginal. No direct scheduling change was made. We investigated 302,614,385 work spent in prior arms before successful 128M reconstruction cases, but retained the current escalation order rather than implementing speculative reordering.

Necessary tests before push: exact raw overlap parity (not approximate equality) for concave/collinear/small polygons, disjoint/touching/crossing inputs, repeated and changed coordinates including -0, full ancestry-result parity on splits/merges; independent roots, mutation after reuse, invalid/clockwise triangulation errors, descriptor/accessor bypass; budget interruption during triangulation and storage, no retained partial result; entry/key/point caps and oversized rings; charged overhead and actual root comparison. Preserve the original function's arithmetic and exceptions. Tests must be meaningful and run on GitHub, not locally.

If accepted, prepare one cohesive candidate commit with focused tests, plan/checkpoint updates and `[ares-qualification-treasury]`; require all500/all255 and exact native/detail accounting. Extend the versioned oracle only if new wins appear, preserving historical versions. On regression or negligible benefit, revert/drop the candidate, retain evidence and qualified graph-copy code. Current qualification oracle **v6**, `pilotPlan` selects v6, 60 matched +195 experimental locks. Never feed city IDs or winner inventories into solver decisions.

## Baseline and preceding milestones

- RA-01 original: head `92f5dcfb87e4655235a4f36b5fc0f2b32d94cde0`, run46340912080. 128M work3,918,581,893; 70 cities/236 combinations. Archive `p7-royal-austerity-ra01-46340912080-summary.json`.
- Shared source: `69f6584cca015c59cc6948f9f4a411e95baf6f62`, run46347358449, 16.3650% 128M reduction, 71 cities/237 combinations.
- Reconstruction-first: `3bd242e13d9aee7a18eac0ebdf84b8ce1f2fd819`, run46349584894, 19.0402%, 72 cities/240 combinations. Existing experimental tiers attempt the same regional reconstruction pipeline before adaptation, with bounded first budget and fallback. Not live integration.
- Physical-route BVH: `83c7c2188259115b3e1e207b870a6abcaaa7322e`, run46352673568, 27.8058%, 255 combinations. Only preparation occupancy phases use conservative immutable spatial snapshots; independent verification uses full city.
- Exact preparation: `d9618710c3c4b736466585f51ab893c685177b48`, run46354783547, 30.6206%. Immutable explicit purpose avoids unused fractional-movement diagnostics while keeping exact candidate checks and standalone default diagnostics.
- Boundary predicates: `389d4e66dab07809973290ebb0d1d495bcc76352`, run46356690062, 35.5424%, 128M work2,525,821,946, median8,528ms. Pure immutable-outline Boolean memo never reaches stored-city verifier.
- Latest graph copies: above, 36.3151%, all outcomes/certificates unchanged.

All summaries live under `docs/research/evidence/`. Read actual committed artifacts for details instead of trusting memory. Full500 runs are substantial; combine compatible changes, preserve complete execution and do not run tournaments for tiny speculative tweaks.

## Workspace and connector mechanics

Last scratch: `/workspace/scratch/e02870c2bf05`, partial source in `Mappo/`, **not a full git checkout**. No authenticated gh/git route; use GitHub connector. Existing raw evidence files: `ra01/qualified.json`, `physical-route.json`, `exact-preparation.json`, `boundary-memo.json`, `graph-record.json`. Analysis scripts `analyze-graph-record.py` etc. These are optional conveniences, not durable prerequisites. Refetch and digest-check artifacts if missing.

Tools: discover only relevant GitHub names via `ALL_TOOLS`, then use `github_get_pr_info`, `github_fetch` REST, `github_fetch_workflow_run_jobs/artifacts`, `github_fetch_workflow_job_logs`, `github_download_workflow_artifact`. Fetch REST JSON is in `structuredContent.content` as a string; fetch_file content is source text. Avoid huge PR diff/body and full registry output. Job arrays fit first page (17 and6). Check every Promise.allSettled result.

Writes: create exact tree entries from an explicit changed-file inventory; create_tree based on current tree, create_commit with current parent, update_ref with expected_sha lease. Re-fetch PR/head and actual new CI links. No force update. Do not accidentally include scratch-only drafts or unchanged fetched production source. Document-only handoff commit includes evidence/plan/checkpoint/this handoff/patch, **no research executable source**. No merges or publishing.

## Resume sequence

1. Read this handoff and rules; independently reconstruct current PR/ref, qualified run/attempt/jobs/artifact and documentation-only descendant.
2. Confirm executable source still equals qualified570a8f; if newer code exists, inspect it and qualify separately.
3. Review the archived overlap patch and test scope; apply only once if pursuing this hypothesis.
4. Add tests and inspect the focused CI selection so original relevant suites are not falsely claimed.
5. Push a coherent candidate and verify actual qualification status; hold all500/255/detail gates.
6. Measure net root work, not gross counter sums; observe timing without causal claims. Keep or drop on evidence.
7. Complete remaining useful RA work and RA-10 closeout; do not force every named batch into its own experiment. Return to D-07 only after owner continuation.

User values concise truthful reports and “Royal Timekeepah”, linked exact CI/PR. Do not fabricate green, locked wins, duration or background monitoring. A continuation cue authorizes the next compatible batch, not merge/release or indefinite unattended work.
