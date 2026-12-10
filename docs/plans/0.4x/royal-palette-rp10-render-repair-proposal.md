# RP-10 existing-renderer performance correction — proposal

Status: owner approved2026-12-10. Implement only this bounded correction and its qualification. Royal Canvas remains paused.

## Measured problem

The original Chromium2,048-building prototype completed in1,215.8 seconds, beyond the unchanged900-second browser deadline. It is timing evidence only, not RP-10 qualification. The isolated revised connected Chromium journey completed all30 source actions,30 Undo/Redo traversals and four destination actions in1,353.391 seconds (22m33s), still beyond900 seconds. The independent full-intent oracle was added afterward; that earlier large-scene result is diagnostic timing only, not current-producer or hosted qualification. Moving the journeys into10 dedicated browser lanes (owner-approved39 total workers) removes retained-test stacking but cannot excuse an individual journey exceeding its deadline.

The runtime itself is still exactly the existing qualified Palette build. Harness changes use the documented read-only archive API, transfer serialized text rather than deep objects, reuse an unchanged pre-action observation, capture a fresh camera once per uninterrupted polygon ring, and use actual keyboard Undo/Redo. All required physical/Palette equality, independent admission,30-action history, saved downloads and cross-city steps remain.

A bounded fake-context submission audit on the admitted connected fixture counted11,143 strokes and6,193 fills;11,066 strokes and6,169 fills had path bounds wholly outside the viewport (99.4% combined). It also counted3,675 pattern constructions. This is submission-count evidence, not GPU timing, pixel equivalence, or proof of a safe optimization. Raw result: `docs/development/metrics/royal-palette-rp10-draw-submissions.json`.

## Recommended bounded correction

Modify only existing presentation drawing in `src/native/engine/preview-renderer.js` and its maintained manifest identity, plus focused regression/qualification evidence:

1. Compute the visible world rectangle from the actual camera and CSS viewport.
2. Before submitting ordinary area fill/stroke paths, reject only bounds strictly disjoint from that rectangle, expanded for the existing screen-space stroke and antialiasing extent. Keep intersecting/uncertain bounds.
3. Before ordinary road/path material work, use conservative line bounds expanded by physical half-width, the maximum applicable visual edge extent and screen-space stroke allowance. Explicitly retain a physically offscreen carrier whose visual edge reaches the viewport. Fall back to drawing for uncertain/nonfinite bounds.
4. Reject fully offscreen junction drawing only with its actual radius, incident-road extent and stroke allowance included.
5. Preserve the full plan, physical picking, selection, diagnostics, accepted state and independent geometry validation. Leave artwork/warp rendering, water union/shore compositing and selection overlays on their existing paths in this correction. Do not introduce new caches, LOD, roof/scatter systems, backend/GPU activation, formats, capacities or API methods.

This is a bounded existing-Palette performance fix, not authorization to begin the Royal Canvas architecture or its later presentation campaign. Existing work limits and every retained test remain. No main/archive/merge/release/deployment authority.

## Required acceptance

- Capture the pre-correction renderer from immutable baseline source and compare original/corrected drawing on the same fixtures in Firefox and Chromium.
- Same-browser pixel/semantic parity with justified antialias tolerances at viewport boundaries; reference is never generated from the new implementation.
- Cover near-edge and crossing objects, rotated/concave/holed geometry, transparent/large visual edges, regional and object overrides, selected/hovered objects, bridge/path materials, custom imagery/warp overhang, pan/zoom and DPR1/2. Verify full physical picking and original data remain exact.
- Repeat the actual cumulative2K journey and its history/recovery under the unchanged deadline; distinguish diagnostic timings from presented FPS.
- Independently verify all39 workers and same-run aggregate on the exact pushed candidate. Stop for any broader production/data/permission change rather than expanding this repair.

## Approval requested

Approve only this bounded existing-renderer correction and its tests/measurement, then resume RP-10 qualification on the current development branch. Preserve every existing test, application allowance and per-job deadline; retain the approved39-worker schedule and keep Canvas paused. No merge, release or deployment.
