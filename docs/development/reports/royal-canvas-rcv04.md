# RCV-04 — The Royal Waters

Implemented on the native draft branch after RCV-03 exact head `7f4318bc` passed [all41 required jobs](https://github.com/xbwtyz/Mappo/actions/runs/48637367141). Owner approved RCV-04 and resumed with green after reported fires. This report grants no RCV-05, merge or release authority. Exact-source hosted qualification and owner visual review remain pending.

## Visible result

Built-in lakes, rivers and oceans gain static teal/blue variation, shallow edge gradients and soft land banks. Detail is anchored to accepted world ID and world metres, with no animation. Water detail is enabled by default and can be disabled in Workspace/Advanced display controls without changing accepted city, history or saved data. Physical view bypasses it.

| Before | After |
| --- | --- |
| ![Original water](../../images/royal-canvas-rcv04/chromium-before.png) | ![Built-in water detail](../../images/royal-canvas-rcv04/chromium-after.png) |

## Composition and limits

The presentation module reads accepted water rings; it never edits them. Kind-specific periodic128×128 textures repeat over64m. Ten nested translucent strokes produce soft banks up to1.5m onto land and shallows up to3m into water. Other water bodies and the full wet union mask these strokes, preserving islands, concave/multipart boundaries and overlap interiors. Roads, paths, bridge decks, buildings and editor overlays retain their original higher passes.

Compatibility choice: any explicit Palette water fill or shore binding (city, region or object) selects the complete original water compositor for that scene. Existing imported water materials, anchors, regional opacity and edge conventions remain exact. Built-in detail outside a partially styled water region is deferred; no new authored format or reinterpretation of Palette1 is introduced. This conservative whole-scene fallback is visible in the implementation and covered by exact regional-style parity.

Each main canvas owns at most eight disposable tile entries (524,288 estimated RGBA bytes) and one reused viewport edge canvas, estimated4×backing width×backing height bytes. The1024×768 diagnostic viewport reports3,145,728 edge bytes. Estimates exclude browser/native object overhead and duplicate GPU storage. No world-sized raster, new physical entity/resource record, capacity increase, work/history relaxation or new dependency. Only the Engine F renderer module/hash changes; physical rules and45-module engine inventory remain.

## Evidence

Both supported browsers pass new required witnesses for exact overlap probes against independently admitted union geometry, island-hole ground against a water-free control, multipart ocean, bounded land banks, static world anchors under pan, zoom return, DPR2 redraw, explicit regional opacity, road and iron-deck crossings, physical mode, unchanged input/SaveOpen and cache eviction. The public Water detail switch changes displayed pixels while accepted snapshot/history remain exact.

Existing ground witnesses pass both browsers. Retained tapestry/paint/brush/water-palette campaigns pass both browsers. Original built-in water pixel expectations explicitly use the public Water detail-off control in the three affected historical campaigns; assertions and all interactions remain. The immutable pre-repair renderer comparison retains all8 scenes×2DPR×2browsers:32/32 exact pixels, picking and physical state. New-water default appearance has separate additive evidence rather than receiving legacy parity credit.

Node checks:16/16 workbench cases (13 retained+3 new),14/14 RP-10 cases,1/1 selected historical candidate/rollback/substitution case,0 skipped/TODO. Every earlier whole-build seal remains immutable; frozen RCV-03 original and old-renderer reference builders are added before advancing current candidate seals. New receipt negative cases reject missing masks/anchors/crossings, resource overages, absent timings, foreign run/source/producer/input and missing visual change.

New receipts are mandatory in the two existing API lanes and aggregate verification. No CI lane or deadline change:16 Node+23 browser workers,30-minute qualification job caps,900-second RP-10 scenario guards. Full exact-source gate is launched for this completed feature batch, not documentation-only work.

## Descriptive rendering observations

Standalone headless software observations, not frame rate, p95, controlled speedup or acceptance thresholds.1280×720/DPR1;100/2,000-building independently admitted cities with four added water bodies, including overlap and an island; three alternating warm draws per path after warmup. Both paths retain new ground, and only Water detail changes. Original RCV-01 scenes without water were unsuitable for measuring this pass and are not reported as water performance evidence.

| Browser | Buildings | Camera | Water off median ms | Water on median ms |
| --- | ---: | --- | ---: | ---: |
| chromium | 100 | local | 1.9 | 50.7 |
| chromium | 100 | overview | 3.8 | 58.1 |
| chromium | 2000 | local | 10.6 | 65.9 |
| chromium | 2000 | overview | 117.6 | 191.6 |
| firefox | 100 | local | 9.0 | 26.0 |
| firefox | 100 | overview | 17.0 | 30.0 |
| firefox | 2000 | local | 147.0 | 179.0 |
| firefox | 2000 | overview | 471.0 | 484.0 |

The bank pass has a measurable software-rendering cost, particularly overview draws. Optimize measured costs in the separately planned RCV-10; no timing thresholds are relaxed and no performance acceptance is inferred. Raw samples, browser/host metadata, input/probe/build hashes and caches are in the paired scale metrics.

## Remaining review

Exact-source hosted qualification and manual artistic review remain pending. Static illustrative depth/bank bands are not bathymetry or physical wetness. Explicit imported water uses the original complete compositor; there is no animation, new pack grammar, quality preset, GPU backend or water-specific authored control. RCV-05 requires separate approval. Roll back this bounded presentation batch while preserving frozen baseline/history if required.


## First hosted qualification: routing catalog correction

[Run48643406493](https://github.com/xbwtyz/Mappo/actions/runs/48643406493), source `b10985fe3297c30e20a14b265757058600139548`, failed Node shard4: the ordinary-push routing test expected fast but received complete. RCV-04 added three retained workbench tests without registering their titles in the fast catalog. The router correctly refused an incomplete catalog; the explicit completed-batch planner had returned its complete route before examining catalog registrations, so that preflight alone did not catch this omission. Other jobs were still running at diagnosis; no full qualification is claimed.

Correction registers the three RCV-04 workbench cases in the existing fast suite and the new preview-water module in reviewed UI modules. The existing ordinary-routing test additionally requires water-only updates to select browser smoke and all three water cases without qualification credit. No router algorithm, thresholds, test removal, required gate, runtime or app build changes. Run the complete browser-tier/routing test file, then both checked-in planners against the actual before/after source and marker. Launch fresh same-source full qualification; earlier partial jobs are not substituted. RCV-05 approval was immediately followed by owner-reported fire, and no RCV-05 implementation started.

All17 browser-tier/routing cases passed locally in60.351s,0 failed/skipped/TODO. App verification retains SHA256 `c19884a2f119330ac2d67ed45bf7629075688ccc7e3a80e299be77e7cab85184`. Corrected-source hosted qualification remains pending.
