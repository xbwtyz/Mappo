# RCV-03 — The Painted Earth

Owner authorized RCV-03 on December10,2026 Pacific. This batch implements derived built-in terrain variation, inward transitions and existing paint/region integration. No new authored save fields, pack grammar, pixel/archive/history allowances, physical-world rules, animation, GPU activation, merge or publication. Entry branch `feature/new-world-native-foundation`, draft PR165, source `d60665a1b9a0b71433945249f47208152e52063a`.

Entry evidence is explicitly incomplete: corrected RCV-02 qualification48624056063 was observed cancelled, while its Fast Checks/Security passed. No cancelled run is promoted to green. The preceding RCV-02 application hash is399a3762a331d6999190b1c6c3c0826e157f090bb6d0ad373d262867d0616365; its earlier run had23 browser/15 Node lanes pass and one stale HTML-reference assertion, corrected under the existing scope. RCV-03’s exact-source full gate must cover both that correction and the new ground work.

## Owner-visible behavior

Artistic and Hybrid now add softly mottled built-in earth/grass, with world-anchored variation and inward terrain transitions. **Ground detail**, in Workspace or Advanced administration, disables the enhancement and restores the original technical appearance. It defaults on for each new page and is session-local. Physical inspection always bypasses it. Roads, water, buildings, selection and editing remain above the ground pass.

Existing Palette1 material controls, paint, erasing and portable packs remain the authoring path. There is no new theme/variation format or authoring panel in this batch. Opaque paints retain their exact colors. Erasing reveals the same ground underneath. Explicit regional material underlays retain their existing opacity composition; transparent city materials naturally composite over the changed built-in background. Ground detail-off remains the exact old renderer comparison path.

## Implementation and boundaries

`preview-ground.js` generates128×128 opaque RGBA tiles from smooth periodic value noise and low-amplitude grain, with a64m world repeat. Colors distinguish base ground, settlements, regions and parcels. Seed derives from the accepted world identity, not camera/time; saved city identity therefore reproduces the same ground after Open. No image files, network request or accepted resource/entity is created. The pure noise sampler has deterministic, periodic, bounded tests.

The existing visual compositor receives an optional trusted presentation callback. It is called for base/default terrain before Palette materials, paint, roads, water and buildings. Area calls use the exact existing even-odd clip, including holes, and restore/retrace the original path before its outline. The callback does not enter validation, picking, Review/Apply, public commands or archives. Physical render-plan generation and Engine F’s geometry, relationships, permissions, meters and transaction logic are unchanged. One manifest-owned **visual renderer** module and its corresponding hash are updated; all45 modules remain verified.

Transitions use inward gradient quads, clipped to the existing polygons:2m for settlement/region,0.6m for parcels. They blend toward a fixed built-in parent terrain tone. They do not sample arbitrary imported neighboring artwork or promise seamless arbitrary corners. Existing outlines remain. Adjacent default regions share the same world texture phase. Explicit regional material redraw keeps its existing flat underlay before applying the authored recipe.

The context-local LRU contains at most8 textures/patterns:524,288 bytes of owned RGBA tile backing estimate per context. This is an implementation cap on disposable derived graphics, not an increase to accepted artwork capacity. It excludes browser overhead, temporary ImageData, GPU copies and existing viewport paint/water buffers; it is not a peak/resident-memory measurement. Old contexts remain weakly referenced. No global64MiB/96MiB budget,16M-pixel proposal or storage codec is activated.

## Coverage and old-reference preservation

Retained renderer parity still executes every8-case×2-DPR witness in both browsers, with original renderer SHA8676e13df387c7a1c9914d587338f2fe095f88149064c1e2ed0abbfe3285691b. Both current-UI comparison pages use the **public Ground detail-off control**. This preserves the old compositor’s exact contract while the intentionally different new appearance is tested independently. No case, pixel equality, picking assertion or negative receipt test is removed. The old raw draw-stream unit and detached adapter timing control also explicitly select technical rendering. Default-on behavior is covered by the new shipping UI and terrain witness.

Historical whole-build hashes remain immutable. Frozen RCV-02 application/reference graphs are checked against399a3762… and4863e2e8…; all earlier Palette and pre-repair graphs remain guarded. The current candidate/reference are linked through a new prepared seal. The reference builder’s optional renderer substitution checks the immutable source hash before use; existing normal historical builders retain their original path and expected hashes.

Four added Node cases cover deterministic periodic noise, explicit cache bounds/world transforms, even-odd pass ordering and read-only state, plus positive/adversarial ground receipt validation. The workbench file retains its existing nine tests and now has13. All14 RP-10 tests pass. The historical/latest-candidate/substitution-rejection test passes as an explicitly selected case; its unrelated long producer was not selected. No full-file pass is inferred from that selection.

Both browsers run a shipping UI toggle check with full snapshot/history equality and changed image hashes. An independently admitted synthetic fixture includes a multipart courtyard building, adjacent/concave regions, a region hole, a road and an opaque lake. The detached exact-source renderer probe verifies integer-pan registration, zoom-return pixels, original input preservation, three Save/Open physical round trips, opaque paint, exact erasure, and an existing semi-transparent regional recipe. Hole/notch pixels are independently compared with versions that remove the corresponding conceptual region; this prevents a consistently wrong mask from proving itself correct. Road and lake samples retain their original opaque colors. Physical mode is pixel-identical with detail on/off.

The new ground witnesses are additive on the two existing current-api browser lanes. The aggregate requires matching source/build bytes/run/attempt/engine/input/producer and all terrain proofs, including nonempty bounded cache accounting. The complete native schedule remains16 Node+23 browser workers,41 total routing/worker/aggregate jobs, and900-second browser deadline. No YAML, worker replacement or test deletion. Scale measurements remain a detached local command, not another CI job.

## Measurement scope and limitations

Local rendering observations use pinned Playwright1.56.1 browser bundles on headless Linux. The ground correctness probe is1024×768/DPR1; the shipping UI is1800×1100/DPR1. Existing technical compatibility includes DPR1/2. Mode/gesture/Palette/Undo/Redo/Save/Open witnesses were rerun in both browsers with the new default ground enabled.

The separate scale command uses the fixed RCV-01 connected100/2,000-building inputs,1280×720/DPR1, local and fitted overview views. One warmup per path, three alternating technical/detail samples; readback is outside timings. Table values are descriptive medians, not p95 qualification, displayed FPS or hardware GPU timing. Source fixtures and accepted states are exact; host/JIT/raster variability remains uncontrolled. No performance limit is weakened. Earlier RCV-02 proposed timing-guard misses remain unresolved and are not reclassified as passes.

The added graphics have a measured cost, especially at full-city overview. Further caching, LOD, batching and transition optimization belong to the agreed RCV-10 pass unless an earlier usability blocker warrants a bounded correction. This batch makes no speedup claim and does not declare overall performance acceptance.

## Result and review evidence

New ground proofs pass in both browsers. Retained technical parity:32/32 exact pixel/physical/picking rows across both browsers/DPRs. Four new Node cases plus all previous cases remain; no limits changed.

| Browser | Buildings | View | Technical median ms | Detail median ms |
| --- | ---: | --- | ---: | ---: |
| chromium | 100 | local | 1.5 | 3.0 |
| chromium | 100 | overview | 1.8 | 9.3 |
| chromium | 2000 | local | 8.1 | 11.0 |
| chromium | 2000 | overview | 64.3 | 170.0 |
| firefox | 100 | local | 4.0 | 11.0 |
| firefox | 100 | overview | 4.0 | 16.0 |
| firefox | 2000 | local | 144.0 | 169.0 |
| firefox | 2000 | overview | 292.0 | 583.0 |

Three samples per path; not a threshold pass or a controlled cross-browser speed comparison. Scale cache:four tiles/262,144 owned RGBA backing bytes in each measured scene. The correctness fixture uses three tiles/196,608 bytes.

| Browser | Technical ground | Ground detail |
| --- | --- | --- |
| chromium | ![Technical](../../images/royal-canvas-rcv03/chromium-before.png) | ![Ground detail](../../images/royal-canvas-rcv03/chromium-after.png) |
| firefox | ![Technical](../../images/royal-canvas-rcv03/firefox-before.png) | ![Ground detail](../../images/royal-canvas-rcv03/firefox-after.png) |

Raw receipts and timings are retained under `docs/development/metrics/royal-canvas-rcv03-*.json`. Exact candidate identity is in [royal-canvas-rcv03-candidate.json](../metrics/royal-canvas-rcv03-candidate.json). The diagnostic artifact contains test probes and is separate from the unchanged dependency-free production build process.

Full hosted qualification and owner visual acceptance remain pending until independently verified. No RCV-04 work is authorized by this record; the recommended next review is Royal Waters after assessing this ground appearance and current CI.


## Qualification correction and owner-requested CI window

Initial source `f36edd560c46ee877df0593bbb0d5097809ad2f7`, [run48631182802](https://github.com/xbwtyz/Mappo/actions/runs/48631182802), passed all16 Node shards. Both current-law browser lanes failed around4m20s: transparent artwork correctly revealed procedural ground, while the old test demanded flat `[230,229,216,255]`. These were assertion failures, not timeouts. Source audit found the same old-color assumption in courtyard clipping. Other hosted work was still running at inspection; this is not a full qualification pass.

As in owner-cited `d60665a`, preserve the historical reference while giving the current presentation an independent oracle. Transparent facade now compares to the identical world coordinate with the triangle undone; redo must restore the logical project. Courtyard clipping compares to ground sampled before attaching artwork. Both exact old flat-color assertions remain and exercise the public Ground detail-off control. Picking, geometry, all transactions, history, Save/Open and work-budget assertions remain. No runtime/build seal changes.

The owner requested lifting the CI time window. Native Node/browser qualification job wall caps change15 to30 minutes; Grand stays30, planning/aggregation stay5. This bound prevents indefinitely hung jobs and caps runner use; it is not an application capacity. Extra job time covers setup and several retained campaigns. All39 workers and strict same-source/run/build/attempt acceptance remain. RP-10 scenario acceptance remains900 seconds and individual browser actions remain15 seconds. This workflow change cannot extend already-running jobs; the next exact-source gate gets the new window.

Focused validation: four selected workflow/concurrency tests passed; all60 imagery Node tests passed with0 skipped/TODO. Both imagery and courtyard browser witnesses passed directly in Chromium (6.721s/6.492s) and Firefox (7.922s/9.382s), with0 page errors. Full corrected-source hosted qualification remains mandatory and pending.


## Illustrated-stamp harness correction

[Run48633579602](https://github.com/xbwtyz/Mappo/actions/runs/48633579602), source `6be3bea1fa7561468ee541c8301dc6268dc5c92e`, passed the corrected imagery and courtyard witnesses in both browsers, then both current-law lanes failed with `ReferenceError: entity is not defined` in illustrated-stamp setup. The preceding correction used an overly broad text replacement and accidentally inserted courtyard-only setup into a second function. This was an agent-introduced test harness error, not a timeout or application failure.

Restore the entire illustrated witness exactly from `f36edd56`, preserving its16 transaction proofs and every receipt/assertion. An exported-function diff audit against that source confirms only the intended imagery and artwork functions remain changed. No production code, app build, workflow, test inventory or limits change. The owner reported fire immediately after RCV-04 green; no RCV-04 implementation started and that batch remains paused. Targeted illustrated witnesses run in both browsers before the fresh same-source full qualification; partial earlier successes are not acceptance evidence.

Both focused illustrated witnesses passed: Chromium6.180s, Firefox9.434s,16 proofs each and0 page errors. Build verification retains SHA256 `af41c9b6fbd056223937d791887ade7357212f418361cac1c1810773d4589deb`. Hosted correction qualification remains pending.


## Water-palette exact-coordinate control

[Run48635498234](https://github.com/xbwtyz/Mappo/actions/runs/48635498234), source `4e6a2600c0217e8b6a4d6ba31e0950546e4a6ccc`, progressed beyond corrected imagery/illustrated witnesses, then both law lanes failed RP-07. It compared exposed ground to a different dry coordinate, and island-edge ground to an interior island coordinate. Flat terrain previously made these equal; procedural terrain correctly differs. Both engines reported222/216/188 versus220/214/186. This is a stale spatial test oracle, not a timeout.

The test now first opens a separate copy of the identical world and camera with waterBody entities removed, samples the exact three affected coordinates, and reopens the unchanged original fixture. Transparency, land-side and island-edge checks retain exact equality against that independent water-free control. All original material/opacity, banks, islands, overlaps, region precedence, physical edit, history, Save/Open, texture and bridge crossing checks remain. Export-function audit confirms only qualifyPaintedWaters changes. No production, fixture, receipt-verifier, workflow, inventory or limit change. RCV-04 remains paused.

Validate the corrected water witness and both later law-lane palette campaigns (style exchange and creator handbook) in Chromium and Firefox before a fresh same-source gate. Earlier partial CI successes remain non-qualifying.

Focused checks passed: RP-07 shoreline Node case1/1, no skips/TODO; Chromium water/style exchange/creator handbook4.257s/3.550s/8.923s; Firefox6.448s/5.285s/11.432s. All six browser campaigns passed their existing receipts. Fresh hosted qualification pending.
