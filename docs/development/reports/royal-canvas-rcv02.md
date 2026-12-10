# RCV-02 — The Layered World

Owner approved “start on the next batch RCV-02” on December10,2026 Pacific. Bounded implementation: read-only scene/presentation boundary, Artistic/Hybrid/Physical inspection views, existing fallback and editing parity, measured overhead. No procedural roofs/ground/scatter, animation, GPU activation, new save fields, capacity increase, merge or deployment.

Entry source `02a16805c7dfce27d8b02be478974b7bf21a939d`. Independently verified [RCV-01 qualification48613251971](https://github.com/xbwtyz/Mappo/actions/runs/48613251971): all41 jobs succeeded,16 Node/23 browser workers; aggregate149400542377 confirmed105 files/1,223 tests and unchanged standalone `19fefc4aee8c4effa492d006c0e68fe6223476f628c2182675482fb6dad7c884`,1,571,410 bytes. Fast Checks48613251985 and Security48613252017 succeeded. RCV-02 new exact-head hosted qualification remains pending until independently verified.

## What changes for the owner

Choose **Display** in compact Workspace or in Advanced controls’ administration section:

| View | Behavior |
| --- | --- |
| Artistic (default) | Existing artwork/materials and compositor order; original selection, diagnostics and editing overlays retained |
| Hybrid | Same artwork plus dashed physical area rings/holes, road/path centerlines and junction markers; existing selection/hover/live highlights retain priority |
| Physical | Existing neutral geometry rendering with accepted Palette materials and attached image facades suppressed; physical live footprints remain visible |

These are display choices, not competing edit modes. The current edit tool, picking, hidden-layer policy, full physical plan and Review/Apply authority remain separate. Camera does not change when switching Display. Display is session-local: no save-format or preferences extension. Same-page Open retains the chosen display; a new page starts Artistic. Explicit editing guides/drafts still render through their existing editor paths above the presentation.

## Implementation and invariants

`src/native/preview-scene.js` provides `nwCreatePresentation().scene(input)`, `nwComposePresentation(scene,view)` and `nwRenderPresentation(ctx,frame,overlays)`. Source tuples include plan, accepted Palette/resource references, revision and draft status. One current scene wrapper is cached by identity; the wrapper and view metadata are frozen. Accepted host values are already immutable and are borrowed rather than cloned or made into a second physical authority. No full-world hash/validation or serialization is added per paint. Actual state-equivalence proof is captured outside timed drawing.

The existing `nwDrawNative` remains the compositor. Artistic delegates the same values and overlay arguments; its current layer order is not silently reordered to a future artistic pass list. Ordered pass names describe this boundary; independent procedural pass implementations are later work. Physical creates a disposable, weakly keyed render projection that removes imagery references while retaining original footprint geometry, IDs, bounds, roads, paths and junctions. Live-area projections also suppress facades. This projection is never passed to picking, validation, the host or archives. Hybrid’s outlines are presentation-only; roads use centerlines, not newly constructed physical polygons.

The public API, physical Engine F source and all45 manifest-owned modules are unchanged. Schema12/API0.62.0/app0.4.0-dev remain. All work, archive, imagery, entity, history and CI limits remain. No cache-memory ceiling or artwork expansion proposal from RCV-01 is activated. The weak physical projection is disposable; artwork caches may be rebuilt on a view switch. No retained-heap/cache-byte or leak-free claim is made. Reserved presentation time remains null; non-null time rejects, so no animation loop is activated.

## Functional evidence and integration

Five additive tests in the existing workbench file cover scene identity invalidation and read-only values; malformed/unsupported views; complete Artistic draw-call/overlay parity; accepted/live image suppression without world mutation; unchanged picking/archives/history across modes; and worker receipt positives plus ten negative mutations. Every prior test/title remains registered; current-file historical guards retain every prior sealed digest. The fast catalog adds the new UI module and five titles. No test file is removed and no deferred/skip/TODO acceptance is introduced.

Both actual browsers exercise the styled13-building courtyard/water/bridge fixture offline at1800×1100/DPR1. Mode sequence Artistic→Hybrid→Physical→Artistic preserves full project, Palette, history, selected physical road and camera; returning Artistic reproduces its pixels exactly. Actual Palette controls cover pending review, mode change, Cancel, Apply, Undo and Redo. A trusted Physical-view Q drag moves the intended illustrated building by4m through the original acceptance path; full project comparison proves every other record unchanged, then Undo/Redo restores exact states. Save/Open retains image resources/style/geometry; a fresh page defaults Artistic. The two pages share one browser context/storage in the final witness, so this also detects accidental persistence of the display choice. Compact Workspace exposes the same control without changing camera or physical state.

The new mounted witness is additive on the **two existing current-api browser lanes**, after their existing API/responsiveness work. The strict aggregate requires both new receipts with exact source/build bytes/run/attempt/engine/producer/input and every mode/gesture/recovery assertion. No new worker, replacement witness, workload deletion, workflow YAML or deadline change. RCV-01 API job intervals were516s Chromium/508s Firefox, leaving substantial margin within the unchanged900-second browser deadline; actual RCV-02 duration remains pending. Separate measurement tooling is not inserted into CI browser lanes.

The immutable Palette/pre-repair build guards are extended through the existing frozen-source builder, instead of changing historical expected hashes. The live build is bound to the new prepared candidate seal; prior Palette and pre-repair graphs remain reproducible from their immutable revisions. Current-UI/pre-repair-renderer comparisons remain separate from historical whole-build identity.

## Measurement method and limits

Compare the unchanged compositor directly with its Artistic adapter in the same browser page/canvas on the exact RCV-01 inputs:13/100/1,000/2,000 buildings, each built-in and Palette, local and fit-overview cameras,1280×720/DPR1. One warmup per path, then eight samples per path with alternating direct/adapter order. This includes scene lookup, view composition and adapter call overhead. Pixel readbacks occur outside timings and must match exactly at each view; accepted document equality is checked afterward.

Results bind the actual candidate standalone digest and separately hashed diagnostic artifact/producer. Local `source` fields identify the preparation checkout:02a16805 for timing and local preparation commitccf069d6 for the final shared-profile UI rerun. Neither is a hosted exact-source qualification assertion; the measured application digest is identical in all four receipts. The prepared standalone digest identifies the measured application. Headless Linux/Playwright observations do not establish presented-frame FPS, hardware GPU timing or owner-machine performance. Local host contention and JIT/raster variability are uncontrolled; some Node integration work overlapped Firefox capture. These facts limit causal attribution. There is no controlled speedup claim against RCV-01’s different protocol.

The RCV-01 **proposed** extraction guard is p95(adapter)≤p95(direct)×1.10+2ms. With eight samples, nearest-rank p95 is the maximum. Misses remain visible below. This proposal is not an existing application acceptance threshold, and its failures are not converted into passes by raising limits, dropping samples or repeating until green. **Performance acceptance against that proposal is pending**, even where functional/pixel evidence passes. Hybrid/Physical timing and DPR2 mode-specific timing are not claimed by this Artistic-overhead experiment; retained full CI still covers existing DPR/layout and editing obligations.

## Scope reconciliation and next format decision

No new saved data is needed for RCV-02; Palette1 remains closed and unchanged. Before accepting authored variation/blending, roof/light/scatter/matching definitions, a versioned closed grammar, capability/domain, resource closure, unit/default/bound, update/history and compatibility proposal must be approved. Do not add optional fields to Palette1 or increase byte/pixel/history allowances as a shortcut.

Recommended next review: bounded RCV-03 ground work, explicitly distinguishing procedural built-in fallback from new authored settings. A default-only derived ground appearance can use existing accepted identity/materials and session display choices without a new saved format; it must preserve explicit Palette1 overrides, clipping, anchors, paint and holes. If RCV-03 needs portable new variation/blending controls, settle their exact format before implementation. No RCV-03 implementation authority is inferred here. Broader material-overview and Firefox large-city costs from RCV-01 remain unresolved; this extraction does not claim to fix them.

## Diagnostic failures retained

Initial new unit comparisons included Save timestamps; fixed test clocks preserve full archive comparisons. The first mounted drag expectation incorrectly assumed immediate acceptance; the witness now preserves and completes the actual Review/Apply path and explicitly selects its intended building. A broader local engine command exposed the latest-build seal assumption; historical graph guards were extended without changing old digests. Two unnecessarily expanded local engine runs were stopped after the relevant seal result while an unrelated long2K producer was still running; no complete-file pass is claimed for those commands. Their old producer remains mandatory in hosted qualification. Focused selected-case and receipt results are recorded separately. Short measurement guard misses are retained, not hidden.

## Results and review references

**32/32 pixel comparisons exact; full accepted state unchanged in16/16 scene/browser configurations. Proposed overhead guard:24/32 within,8/32 outside. Performance acceptance pending.**

| Browser | Scene | View | Direct p95 ms | Adapter p95 ms | Proposed ceiling ms | Within proposal |
| --- | --- | --- | ---: | ---: | ---: | --- |
| chromium | 13-builtin | local | 0.5 | 0.5 | 2.5 | Yes |
| chromium | 13-builtin | overview | 0.6 | 0.8 | 2.7 | Yes |
| chromium | 13-palette | local | 40.5 | 49.3 | 46.6 | **No** |
| chromium | 13-palette | overview | 84.9 | 104.0 | 95.4 | **No** |
| chromium | 100-builtin | local | 2.4 | 1.9 | 4.6 | Yes |
| chromium | 100-builtin | overview | 1.9 | 1.9 | 4.1 | Yes |
| chromium | 100-palette | local | 91.7 | 94.0 | 102.9 | Yes |
| chromium | 100-palette | overview | 325.4 | 366.0 | 359.9 | **No** |
| chromium | 1000-builtin | local | 7.9 | 11.3 | 10.7 | **No** |
| chromium | 1000-builtin | overview | 46.3 | 56.8 | 52.9 | **No** |
| chromium | 1000-palette | local | 130.6 | 123.7 | 145.7 | Yes |
| chromium | 1000-palette | overview | 2,356.4 | 2,181.8 | 2,594.0 | Yes |
| chromium | 2000-builtin | local | 15.1 | 7.1 | 18.6 | Yes |
| chromium | 2000-builtin | overview | 88.8 | 65.5 | 99.7 | Yes |
| chromium | 2000-palette | local | 123.8 | 96.5 | 138.2 | Yes |
| chromium | 2000-palette | overview | 4,933.8 | 5,142.9 | 5,429.2 | Yes |
| firefox | 13-builtin | local | 1.0 | 3.0 | 3.1 | Yes |
| firefox | 13-builtin | overview | 2.0 | 1.0 | 4.2 | Yes |
| firefox | 13-palette | local | 15.0 | 14.0 | 18.5 | Yes |
| firefox | 13-palette | overview | 11.0 | 10.0 | 14.1 | Yes |
| firefox | 100-builtin | local | 3.0 | 2.0 | 5.3 | Yes |
| firefox | 100-builtin | overview | 4.0 | 3.0 | 6.4 | Yes |
| firefox | 100-palette | local | 12.0 | 12.0 | 15.2 | Yes |
| firefox | 100-palette | overview | 21.0 | 23.0 | 25.1 | Yes |
| firefox | 1000-builtin | local | 16.0 | 25.0 | 19.6 | **No** |
| firefox | 1000-builtin | overview | 31.0 | 28.0 | 36.1 | Yes |
| firefox | 1000-palette | local | 41.0 | 38.0 | 47.1 | Yes |
| firefox | 1000-palette | overview | 183.0 | 212.0 | 203.3 | **No** |
| firefox | 2000-builtin | local | 218.0 | 224.0 | 241.8 | Yes |
| firefox | 2000-builtin | overview | 355.0 | 407.0 | 392.5 | **No** |
| firefox | 2000-palette | local | 257.0 | 231.0 | 284.7 | Yes |
| firefox | 2000-palette | overview | 1,010.0 | 983.0 | 1,113.0 | Yes |

Both mounted browser receipts pass all functional assertions. Reference captures use diagnostic Palette patterns, not proposed Canvas art.

| chromium: Artistic | Hybrid | Physical |
| --- | --- | --- |
| ![Artistic](../../images/royal-canvas-rcv02/chromium-artistic.png) | ![Hybrid](../../images/royal-canvas-rcv02/chromium-hybrid.png) | ![Physical](../../images/royal-canvas-rcv02/chromium-physical.png) |

| firefox: Artistic | Hybrid | Physical |
| --- | --- | --- |
| ![Artistic](../../images/royal-canvas-rcv02/firefox-artistic.png) | ![Hybrid](../../images/royal-canvas-rcv02/firefox-hybrid.png) | ![Physical](../../images/royal-canvas-rcv02/firefox-physical.png) |

Local checks:53 retained preview tests plus9 workbench/presentation/receipt tests;23 successor regression tests; three selected current-engine gate/aggregate/archive tests; preserved historical/live-build seal case reported passed before the enclosing expanded local command was stopped. No full-file pass is claimed for that interrupted command. Deterministic current build and verification pass. Full hosted regression remains mandatory and pending.

Raw local receipts: [Chromium UI](../metrics/royal-canvas-rcv02-ui-chromium.json), [Firefox UI](../metrics/royal-canvas-rcv02-ui-firefox.json), [Chromium overhead](../metrics/royal-canvas-rcv02-overhead-chromium.json), [Firefox overhead](../metrics/royal-canvas-rcv02-overhead-firefox.json). Prepared candidate: [identity](../metrics/royal-canvas-rcv02-candidate.json).

## First hosted qualification and bounded correction

[Run48621035262](https://github.com/xbwtyz/Mappo/actions/runs/48621035262), source `b5077d4d81896aaac0b4b619dce07bfdd0ee2e2d`, failed Node shard14; all23 browser lanes and the other15 Node shards passed. The aggregate correctly refused qualification. Failure was one RP-10 reference test still expecting pre-Canvas whole-HTML SHA256 `a5c6fbd89204f581c2b24b4f04b45a673b0731b632bdd10b8f2a3a6032124bf2` from the current-UI/pre-repair-renderer build, whose correctly sealed Canvas reference is `4863e2e85d44df8b95eabffa38bf1a7f3f73bf887581ea6b6d4f549c60b12449`. This was a missed second assertion during the historical seal-chain update, not a renderer/pixel or application failure.

Correction retains an explicit immutable pre-Canvas whole-build hash assertion through the frozen-source builder; retains the unchanged original renderer hash, denied untrusted-Git case, scoped ownership success, all DPR cases and negative receipt assertions; and checks the current-UI reference against its existing Canvas candidate seal. No expected historical digest is overwritten. All14 RP-10 tests passed locally in30.198s, with0 failures/skips/TODO. No runtime, template, build/seal, resource or CI-limit changes. Corrected-source full qualification is relaunched with the same39-worker/900-second plan; earlier successful jobs are not substituted for a same-source combined pass. Eight proposed timing-guard misses remain pending review.
