# RCV-01 — The Artist’s Foundation

Owner authorized RCV-01 on December 10, 2026 Pacific. Scope: audit, reproducible fixture/baseline tooling, proposed presentation interfaces and budgets. No user-facing changes. No runtime, schema, pack grammar, numerical limit, workflow, test inventory, backend or publishing changes. RCV-02 is not authorized by this record.

Entry: documentation head `9f0ad0b3fd475be968584cf1b8cd4cdd50569639`, draft PR165, branch `feature/new-world-native-foundation`. Exact runtime baseline `df437fd612e4b5e331d45034ef4a09bf359e6f08`; its standalone remains SHA256 `19fefc4aee8c4effa492d006c0e68fe6223476f628c2182675482fb6dad7c884`, 1,571,410 bytes. All45 maintained Engine F module hashes are verified before creating a diagnostic artifact. Prior Palette run [48600887892](https://github.com/xbwtyz/Mappo/actions/runs/48600887892) qualified all41 jobs, including16 Node and23 browser lanes. The documentation head’s three workflows also succeeded. These prior results are not qualification of new tooling.

## Reproduction and measurement boundary

Run `node scripts/development/royal-canvas-rcv01.mjs chromium` and then the same command with `firefox`, using pinned Playwright1.56.1 and its browser bundles. An optional final numeric argument limits diagnosis to one supported building count. Output goes to ignored `artifacts/royal-canvas-rcv01/`. The script verifies Engine F and builds both the unchanged production HTML and a separately hashed diagnostic HTML. The latter appends a private measurement function through the existing compiler’s source reader. It is never the playable build or a shipped API. No metering code or runtime sources are patched.

Each case uses a fresh offline browser page,1280×720 CSS pixels, DPR1, exact fixture bytes, deterministic identifiers, seed42 for connected cities and fixed timestamps. The diagnostic canvas also measures1280×720 backing pixels. It calls the exact maintained `nwDrawNative` and qualified `nwCreateEditorHost`, without UI-panel work or transport inside operation timings. The existing mounted app starts normally underneath; fixture resources have not been drawn before their first diagnostic draw. Thus “cold” means first fixture admission/draw in this page, not a cold OS/browser binary or empty driver cache.

Protocol: one first draw;12 repeated same-camera draw submissions at local view;12 at deterministic fit overview;8 declared pan/zoom camera variants; one instrumented submission-count draw; a separately timed synchronous pixel readback; one Palette Review/Apply and Undo/Redo on styled cases; Save and three Open/Save cycles. Screenshot readback occurs outside timed samples. p50 and nearest-rank p95 retain all samples, including slow first observations; with12 samples p95 is the maximum. These are descriptive baselines, not statistically established thresholds.

Submitted call counts observe the diagnostic main context only; calls on offscreen contexts are not included. Draw submission duration is JavaScript/Canvas call time, not presented-frame time, FPS or GPU time. Readback flush includes readback overhead. Pan/zoom variants measure renderer work at changed cameras, not trusted input delivery. CPU/browser/OS/viewport are recorded in raw receipts; hardware acceleration and actual GPU execution are not established. No claim about Jeremy’s laptop performance follows from headless Linux. Runs are sequential across browsers to avoid deliberate benchmark contention; ordinary host contention remains uncontrolled.

## Fixtures and coverage

| Family | Actual buildings | Fixture/asset source | Views and intended use |
| --- | ---: | --- | --- |
| Hamlet |13| Retained RP-10 gallery, courtyard image/shared stamp, water overlap/island, three bridge materials, regions, bends and junctions | Existing camera(30,0,3); fit overview; all16-slot diagnostic Palette versus built-in materials |
| Township |100| Seed42 connected tiles; surplus buildings and their exclusive access paths/relations removed before full independent admission | Local(48,0,3); fit overview; functional access, parcels, roads; built-in/Palette |
| Capital |1,000|125 connected eight-building tiles,10 columns | Same local camera; fit overview; built-in/Palette |
| Metropolis |2,000|250 connected eight-building tiles,10 columns | Same local camera; fit overview; built-in/Palette |

Every fixture receives fresh independent6M admission; actual entity/relationship/resource counts, decoded RGBA estimates, byte sizes and input hashes are frozen in receipts. Fixtures never raise construction/admission budgets. The13-building scene carries environmental detail; larger fixtures measure connected functional-city scale. They are complementary workloads, not a controlled claim that building count alone predicts drawing cost. The large fixtures do not fabricate lakes or buildings with artwork merely to claim coverage.

Final-qualification fixture plan: preserve these exact inputs as baselines; add a separately identified Capital mixed-pack configuration and exact2,000-building dense/sparse/irregular layouts before RCV-12. Reuse the existing RP-10 connected/sparse/irregular2,048-building journeys as existing functional evidence, without relabeling them2,000. RCV-01 does not repeat their30-action histories. Add DPR2 and ultrawide measurements before adopting universal display budgets; current RP-10 DPR1/2 and layout parity remain prior functional evidence, not RCV-01 timing samples.

## Existing renderer and resource inventory

| Concern | Current implementation | Consequence for Canvas |
| --- | --- | --- |
| Physical authority | Engine F accepted project; `nwRenderPlan` derives areas, roads, paths, junctions, image placements and bounds | Keep IDs, topology, picking and validation authoritative; scene caches cannot become a second world |
| Mounted orchestration | `preview-app.js` combines workbench updates, camera/layout compensation, renderer, drafts, diagnostics, selection and handles | Separate renderer cost from UI work; the Advanced panel can fit the camera, so comparisons must freeze actual camera |
| Base composition | Ground, settlement/region, regional material masks, parcels, ordered paint, water/shore, roads/paths/bridges, buildings/imagery, junctions, overlays | Extraction must preserve actual existing draw order before introducing new artistic ordering |
| Material resolution | Palette render index and resource canvases use WeakMaps; city/region/object precedence; stable incident-road-ID junction choice | Preserve anchors, holes, opacity, override and junction semantics; repeated patterns still require per-draw work |
| Water/paint composition | Viewport-sized paint and water-ground buffers keyed by destination canvas | Each full-size RGBA backing estimate is4×width×height×DPR² bytes; not a world-sized buffer |
| Imagery | Shared decoded image canvases in Map, trimmed against active images on paint; affine/warped facades and separate warp buffers | Preserve shared resource ownership, image placement, clipping and overhangs; weak reachability alone is not a byte budget |
| Existing culling | Conservative rejection for ordinary areas, roads, paths and junctions; wide edge/miter extents retained | Do not replace full physical plan/picking with a culled authority; water composition/warped images remain distinct costs |
| Roofs/scatter/light | No new Canvas procedural roofs, decorative instance distributions or lighting subsystem | Derived instance counts for these future features are zero, not measured capacity |
| Animation | Current repaint/event scheduling, no approved Canvas animation runtime | Interface can reserve an optional time input; no ticking loop in RCV-02 |
| Portable contracts | Schema12 city, current envelope/domains, Palette1 closed fields/16 slots, Imagery RGBA/shared stamps | No reinterpretation or invented accepted fields; explicit format proposal precedes saved feature data |
| Preferences | Camera/workspace/session controls differ from accepted Palette style | View/quality/overlay choice belongs outside portable physical records; define its persistence deliberately |
| Build/CI | Offline single HTML;45 verified F modules;16 Node+23 browser workers,900s routine browser deadline | Existing jobs/tests and exact source/run/attempt aggregate stay intact; diagnostics do not self-qualify |

Verified numerical limits:9,216 entity/combined planned records;10,240 relations;6M independent/admission work;2M Review;4M Apply/replay;20MiB archive;32 history entries/16MiB; image input2MiB, maximum dimension2,048, per-image1,048,576 pixels, shared city4,194,304 pixels; archive depth64, values1.2M, token4,096. Source references: `engine/world-primitives.js`, `world-structure.js`, `world-archive.js`, `preview-host.js`. Research-only larger work flags do not describe the playable application and are not used here.

## Reused Palette evidence and missing observability

Frozen evidence: [RP-10 qualified receipts](../metrics/royal-palette-rp10-qualified-evidence.json), [acceptance](royal-palette-rp10-acceptance.md). Eight actual mounted source/destination journeys retain272 accepted actions,272 Undo and272 Redo; pressure, negatives, physical edits, offline recovery, renderer parity and DPR/zoom witnesses remain separate proof domains. Existing trusted input-to-two-rAF opportunity samples are reused:20 camera and20 brush samples per browser across the four scenes. Chromium p95 camera107ms/brush99.9ms; Firefox32ms/35ms. They are hosted observations from different hardware/environment than this new baseline, not a speed comparison or presented-frame guarantee. Existing full pan-route wall times also include automation and multiple events.

Accepted-state fidelity is checked independently of timings: full physical project values compared with object keys and entity/relation registry order canonicalized; other array order remains significant. Host Apply/Undo/Redo/Open still use ordinary guards. A browser exception/network request fails the measurement. Decode estimates count resource pixels, not actual resident memory or all transient copies.

Exact retained cache bytes, peak heap, GPU memory, compositor presentation timestamps and input-to-presented-frame latency are not exposed uniformly by the current runtime/browsers. Receipts record unavailable counters as null. The script does not retain weak-cache entries artificially to enumerate them. For1280×720/DPR1, one full-size canvas backing estimate is3,686,400 bytes; a main canvas plus paint scratch plus water-ground copy would be11,059,200 bytes before images, warp buffers, temporary ImageData, browser copies or main UI canvas. DPR2 quadruples these estimates. This is a conditional allocation model, not observed resident/peak memory. Repeated Open/Save checks stable bytes and physical state; they do not prove garbage collection or absence of leaks.

Pressure evidence already establishes1.5M-pixel editing and81.25%-pixel admission/recovery with atomic edit refusal under current limits. Its browser refusal text was overwritten by a later Save probe; it cannot identify the exact exhausted meter. Independent preflight provides stage attribution. Preserve that limitation rather than claiming all accepted art capacity is fully editable.

## Proposed presentation boundary for RCV-02

These are interfaces for review, not implemented APIs or saved formats:

- `SceneInput`: immutable accepted revision, project reference/fingerprint, accepted Palette and image references; isolated draft descriptor; stable seed/version. No authority flags supplied by artwork.
- `ViewSpec`: camera, viewport, DPR, inspection/quality/overlay choices and optional reserved time value. Defaults reproduce today’s render; no animation scheduling.
- `deriveScene(input)`: immutable physical-ID-linked draw descriptors and conservative visual bounds; source revision/style fingerprint included. Geometry/picking remains Engine F’s full physical plan.
- `compose(scene, view)`: deterministic ordered passes with explicit world/surface/object anchors and clipping. First adapter delegates to existing drawing semantics; no arbitrary user compositing/code.
- `renderCanvas2D(target, commands)`: consumes read-only presentation values. No mutation methods, Apply receipts, archive edits or schema authority.
- `RenderCache`: disposable entries keyed by source revision/geometry identity, style/resource version, camera scale/DPR where relevant; explicit invalidation/eviction accounting. Cache contents never serialized.

Proposed artistic pass order to settle before later features: base ground/territories → paint → water/shore → roads/paths/junction surfaces/bridges → receiver-aware visual shadows → procedural buildings or explicit artwork → decorative scatter → physical diagnostics, selections, handles and drafts. Preserve current fallback’s actual junction/building order during initial extraction; do not quietly change its pixels to match the future list. Shadow receivers, bridge/vegetation occlusion and permitted layer movement need explicit per-feature rules. Explicit building images outrank auto matching and procedural fallback. Physical inspection bypasses embellishments while retaining the same world and active edit mode.

## Proposed budgets — decisions, not changed limits

| Proposal | Numerical target | Status and rationale |
| --- | --- | --- |
| RCV-02 adapter overhead | Matched p95 draw submission ≤ baseline×1.10+2ms for every browser/scene/view; report sample count and failures | Proposed extraction regression guard; remeasure baseline/candidate on same host/browser/session and alternate order; stored one-off values are not portable CI deadlines |
| Interactive drawing goal | Local built-in p95≤16.7ms; styled local≤33.3ms; full-city overview≤50ms | Aspirational Canvas targets, not current passes, FPS guarantees or relaxed existing tests; material-heavy misses must be visible |
| Input responsiveness goal | Trusted event→canvas/two-rAF opportunity p95≤100ms, max≤200ms on declared benchmark hardware | Proposed separate input metric; current hosted Chromium camera p95 already misses100ms; real presented-frame measurement remains separate |
| Cache budget design | Account derived graphics bytes separately; propose64MiB retained cache and96MiB transient graphics working set at1280×720/DPR1, scale viewport buffers explicitly for DPR | Design targets only; cannot enforce until byte accounting/eviction exists; exclude canonical accepted artwork from disposable-cache accounting but include its decoded copies in total memory reports |
| Artwork expansion candidate |16,777,216 shared pixels (64MiB RGBA),4,194,304 pixels/image, dimension≤4,096 |4× shared/per-image candidate; feasibility and separate owner approval required; not admitted by this batch |
| Portable storage investigation | Compare existing RGBA/base64 against a bounded compressed-resource representation before choosing new archive/input/history allowances |16M RGBA becomes≈85.3MiB base64 before JSON/city; simply raising decoded pixels is incompatible with20MiB archive and16MiB history; do not promise expansion without a full plan |

All current work, history, archive, image, entity and CI deadlines stay unchanged. Any future compression dependency/container, format/domain, byte allowance, resource-history optimization or new enforced threshold needs an explicit reviewed proposal. Do not preemptively raise archive/history to make these aspirational capacities pass. Canvas2D remains the starting backend; no measurements here compare WebGL or justify GPU activation.

## Risk register and next decision

| Risk | Evidence/impact | Bounded response |
| --- | --- | --- |
| Material-heavy composition dominates | See measured tables below; small detailed water/shore scene differs materially from simple large-city closeups | Extract semantics first; profile selected passes later without inventing faster graphics now |
| Global traversal and pattern setup grow with overview | Every visible material/carrier remains work despite ordinary culling | Preserve local view and overview as distinct cases; investigate repeat/culling/cache only against fixed inputs |
| Capacity axes conflict | Raw RGBA/base64, full envelope/history and transient canvases consume different budgets | Separate storage/resource/history feasibility approval before changing any allowance |
| Weak cache lifecycle unmeasured | No common retained-byte/heap instrumentation | Add bounded cache telemetry/eviction semantics in a separately authorized implementation; no leak-free claim |
| Headless timing differs from owner machine | Browser/CPU differences and unverified acceleration | Keep raw context; owner artistic review and later real-hardware performance remain distinct |
| Refactor accidentally changes picking/order | Renderer/UI concerns currently coupled; Palette masks/water/image overhangs subtle | Require same physical fingerprints, both-browser fallback screenshots/selection/gestures, current tests and full completed-batch gate |
| Saved-data dependencies arrive early | Roof/light/scatter/matching need grammar beyond Palette1 | Draft exact format/capability proposal during RCV-02 before accepting new state; do not implement later features under extraction approval |

Recommended next authorization: **RCV-02 only**, presentation/scene extraction and artistic/hybrid/physical inspection scaffolding with unchanged fallback, same-world proofs, measured overhead and owner visual review. Adopt or adjust the proposed extraction overhead guard explicitly. Keep format drafting read-only until separately approved; keep capacity/GPU/new graphics, animation and RCV-03 onward out of this authority. No merge/release/deployment.

## Tooling checks and diagnostic failures

Small fixtures were checked for repeatable input hashes and invalid count/type rejection before the final matrix. Preparatory diagnostics caught a missing portable-domain declaration in the first styled fixture, an order-sensitive physical-state comparison, and excess work from using full scan-validation merely to compare an already admitted large project. Fixture installation now uses normal host serialization; comparison checks complete values with only registry/key ordering normalized. No runtime guard or budget was changed. One exploratory40-sample large-material run was stopped; the final protocol is12 samples and is not compared as a speedup. Preparatory/partial receipts are not accepted as final measurements. Final matrix verification requires every declared case, ordinary admission, both views, exact sample counts, three stable archive cycles, physical equality, no page errors/network requests and the unchanged production build hash.

The new harness is detached and is not added as a39th/40th CI test lane. Existing full qualification still checks the application; local baseline receipts do not become hosted performance acceptance. No existing tests were edited.

## Measurement results

Measurements taken locally on December10,2026 Pacific; no hosted RCV-01 performance qualification is claimed. Both browser matrices have8/8 complete cases. Total384 fixed-camera draw samples,128 changed-camera submissions,16 first fixture draws,48 Open/Save cycles,8 Palette Apply operations with Undo and Redo. Every case completed ordinary admission, exact physical comparison, no browser errors and no HTTP requests.

| Browser | Buildings/style | Local p50/p95 ms | Overview p50/p95 ms | Changed-camera p95 ms |
| --- | --- | ---: | ---: | ---: |
| chromium | 13-builtin | 0.2 / 1.4 | 0.4 / 2.6 | 0.3 |
| chromium | 13-palette | 34.5 / 47.7 | 71.9 / 96.6 | 54.0 |
| chromium | 100-builtin | 1.9 / 21.3 | 1.5 / 2.0 | 1.5 |
| chromium | 100-palette | 89.9 / 115.4 | 241.2 / 335.5 | 131.2 |
| chromium | 1000-builtin | 3.7 / 9.6 | 11.9 / 54.7 | 7.5 |
| chromium | 1000-palette | 91.1 / 100.7 | 1,988.2 / 2,400.7 | 116.1 |
| chromium | 2000-builtin | 6.8 / 21.7 | 26.8 / 59.8 | 7.5 |
| chromium | 2000-palette | 79.0 / 116.3 | 4,555.8 / 5,092.9 | 127.5 |
| firefox | 13-builtin | 1.0 / 3.0 | 1.0 / 3.0 | 2.0 |
| firefox | 13-palette | 9.0 / 14.0 | 11.5 / 16.0 | 10.0 |
| firefox | 100-builtin | 2.0 / 6.0 | 3.5 / 7.0 | 3.0 |
| firefox | 100-palette | 9.0 / 16.0 | 18.5 / 22.0 | 15.0 |
| firefox | 1000-builtin | 5.0 / 11.0 | 20.0 / 32.0 | 7.0 |
| firefox | 1000-palette | 16.5 / 29.0 | 111.0 / 208.0 | 19.0 |
| firefox | 2000-builtin | 126.5 / 168.0 | 234.0 / 273.0 | 179.0 |
| firefox | 2000-palette | 147.5 / 425.0 | 615.5 / 740.0 | 169.0 |

| Browser | Buildings/style | First Open ms | First draw submission ms | Palette Review/Apply ms | Save ms | Reopen p95 ms (n=3) |
| --- | --- | ---: | ---: | ---: | ---: | ---: |
| chromium | 13-builtin | 22.2 | 22.8 | — | 6.3 | 14.1 |
| chromium | 13-palette | 24.4 | 172.3 | 12.6 / 22.2 | 10.2 | 18.0 |
| chromium | 100-builtin | 85.7 | 4.1 | — | 35.9 | 68.9 |
| chromium | 100-palette | 115.1 | 182.0 | 9.9 / 44.7 | 25.8 | 55.8 |
| chromium | 1000-builtin | 628.5 | 19.0 | — | 253.8 | 574.4 |
| chromium | 1000-palette | 708.1 | 257.5 | 7.7 / 276.3 | 261.6 | 377.7 |
| chromium | 2000-builtin | 921.9 | 18.9 | — | 419.9 | 768.6 |
| chromium | 2000-palette | 947.5 | 111.8 | 7.8 / 451.0 | 379.5 | 727.9 |
| firefox | 13-builtin | 22.0 | 6.0 | — | 8.0 | 15.0 |
| firefox | 13-palette | 25.0 | 20.0 | 6.0 / 10.0 | 5.0 | 14.0 |
| firefox | 100-builtin | 76.0 | 5.0 | — | 37.0 | 70.0 |
| firefox | 100-palette | 93.0 | 33.0 | 7.0 / 34.0 | 24.0 | 61.0 |
| firefox | 1000-builtin | 729.0 | 24.0 | — | 287.0 | 485.0 |
| firefox | 1000-palette | 816.0 | 60.0 | 14.0 / 328.0 | 281.0 | 592.0 |
| firefox | 2000-builtin | 11,595.0 | 176.0 | — | 5,135.0 | 10,067.0 |
| firefox | 2000-palette | 10,821.0 | 242.0 | 47.0 / 5,549.0 | 5,793.0 | 10,705.0 |

| Fixture | Buildings | Entities | Relations | Encoded input bytes | Decoded source RGBA bytes |
| --- | ---: | ---: | ---: | ---: | ---: |
| 13-builtin | 13 | 69 | 0 | 21428 | 2048 |
| 13-palette | 13 | 69 | 0 | 71477 | 34816 |
| 100-builtin | 100 | 407 | 417 | 214198 | 0 |
| 100-palette | 100 | 407 | 417 | 264267 | 32768 |
| 1000-builtin | 1000 | 3999 | 4125 | 2136705 | 0 |
| 1000-palette | 1000 | 3999 | 4125 | 2186774 | 32768 |
| 2000-builtin | 2000 | 7999 | 8250 | 4296094 | 0 |
| 2000-palette | 2000 | 7999 | 8250 | 4346163 | 32768 |

Measured bottleneck: textured whole-city drawing in this Chromium configuration. The2,000-building Palette overview has approximately5,092.9ms p95 submission time, while its local view is116.3ms. This identifies a workload/backend path, not a proven single hot function. The equivalent Firefox overview is740.0ms; Firefox also records substantial2,000-building host-operation spikes. Retain these values: the data do not support a uniform browser winner or universal60FPS claim. Aesthetic targets above are visibly unmet by several cases; none is silently declared passed.

The run used AMD EPYC 7763 64-Core Processor, 9 reported logical CPUs and 10451402752 reported system-memory bytes, Linux6.18.64, local Nodev24.22.3. Chromium141.0.7390.37; Firefox142.0.1. CI remains pinned to Node22.23.5/npm10.9.9; this is local browser evidence.

Raw receipts: [Chromium](../metrics/royal-canvas-rcv01-chromium.json), [Firefox](../metrics/royal-canvas-rcv01-firefox.json). All32 captured image hashes are recorded; four selected references are retained below. The remaining captures can be reproduced in the ignored output directory using the harness. Diagnostic RGB patterns test sampling/registration; they are not proposed Canvas artwork.

![chromium-13-palette.png](../../images/royal-canvas-rcv01/chromium-13-palette.png)

![chromium-2000-palette-overview.png](../../images/royal-canvas-rcv01/chromium-2000-palette-overview.png)

![firefox-13-palette.png](../../images/royal-canvas-rcv01/firefox-13-palette.png)

![firefox-2000-palette-overview.png](../../images/royal-canvas-rcv01/firefox-2000-palette-overview.png)
