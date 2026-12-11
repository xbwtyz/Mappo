# RS-11 | Keep the camera responsive without changing the map

**IV. The Living City** · Implementation proposal, no authority to start
**Entry** — RS-05 projection controls and RS-08 measurements.
**Findings** — B1, R2, R3
**Qualification scenes** — Q06 Q08 Q10 Q12

Read the [shared contract and evidence rules](README.md) before work. This guide follows PR #165 at `f66633a8`. Recheck the live branch before relying on symbols or fixture results. All paths below start at the repository root.

## Where to look first

- [`src/native/preview-app.js`](../../../../src/native/preview-app.js) — wheel handler, centerZoom, paint, queuePaint, dimensions and layout callbacks.
- [`src/native/preview-scene.js`](../../../../src/native/preview-scene.js) — nwCreatePresentation, nwComposePresentation and nwRenderPresentation.
- [`src/native/engine/preview-renderer.js`](../../../../src/native/engine/preview-renderer.js) — nwFitCamera, nwWorldToScreen, nwScreenToWorld, nwPaintViewportBuffer, nwPaintWarpedImage and nwDrawImageFacade.
- [`scripts/development/royal-canvas-rcv01.mjs`](../../../../scripts/development/royal-canvas-rcv01.mjs) and [`scripts/development/royal-palette-rp10-render-parity.mjs`](../../../../scripts/development/royal-palette-rp10-render-parity.mjs) — measurements and visual comparisons.

## Separate event handling from drawing

The current wheel handler transforms the camera and immediately paints. A burst of five events can perform five expensive redraws before the user sees one frame. Dropping four camera updates changes zoom and picking. Keep every camera update. Combine only the work that draws the result.

## Work in this order

1. Load the same 2,048-building world at the saved close view and then Fit. Replay mixed wheel directions and anchors. Capture final camera, the world coordinate under each pointer, hit-test IDs, frame counts and elapsed time. Run Artistic, Physical and selected detail combinations. The audit saw roughly 177 ms fitted versus 19 ms close in one Chromium sweep. Do not hardcode those numbers as acceptance thresholds.
2. Retain wheel delta units, clamping, exponential zoom and gesture guards. Update camera state in order. Use the existing queued frame path where safe. Handle an immediate click or Save before the queued draw. Fit, resize, new world and tab hide must invalidate stale pending work. Test keyboard zoom separately.
3. Measure again before reducing detail. If one fitted frame is still expensive, temporarily reduce subpixel ground, road or roof decoration during navigation. Keep physical footprints, selections, bridge extents, active mask and cursor cues. Do not mutate user detail preferences. Explain the chosen idle delay and restore full detail after movement ends, including after interruptions.
4. For R2 compare flat and warped imagery on the same visible buildings. Record full-scene times separately from forced readback. Consider a bounded cache only when the real scene identifies this cost. Invalidate on source image, shape, transform, scale, appearance, undo and removal. Repeat RS-05 after any shortcut.
5. For R3 inventory each main and intermediate canvas. Estimate RGBA8 bytes as backing width × height × 4 per surface. A CSS width and height doubled by DPR require four times the pixels. Measure actual allocations where supported. Propose a measured limit before choosing one. Preserve CSS-coordinate picking when reducing backing resolution. Provide a visible fallback instead of blank output.
6. Verify repeated wheel bursts, alternating anchors, pointer capture loss, DPR changes, resizing to zero and back, cancel, undo and a pending redraw during replacement. Compare camera and selection with the original sequential event model. Compare the settled image with the full-detail reference. Use exact semantic checks and a stated pixel tolerance for browser raster differences.

**Stop if** faster measurements come from suppressing input, permanently disabling detail, stale images, dropped overlays or shrinking the test viewport. A GPU prototype or worker needs a separate proposal.

## Contract acceptance checklist

- Preserve every camera transform and pointer anchor while submitting at most one redraw per animation frame during movement. Test lower detail at overview zoom and restore full artistic detail on idle. Profile the real illustrated scene before introducing any cache.
- Bound viewport and intermediate backing pixels with a visible quality fallback where required. Any experimental cache must have a byte limit, eviction behavior and revision, image, transform and display-scale invalidation. No GPU implementation.
- **Exit test.** Verify reference camera and hit-test parity, overlays, resize, DPR 1/2, artwork edits, warp, physical fallback and final idle image. Demonstrate safe memory behavior under repeated navigation and compare the p95 targets. An unresolved target blocks that claim, even if correctness passes.

## Required scene checks

| Scene | Action | Required observation |
|---|---|---|
| Q06 · Warped stamp | Pan, rotate, zoom, exclude, save, reopen, undo and redo | Conservative bounds, no edge disappearance, no unexplained rearrangement. |
| Q08 · Sparse 2K | Long connectors, move, copy, split, rotate, restore | Report success by operation, effects, budget use and latency. |
| Q10 · Illustrated 2K | Functional access, bridges, water, scoped imagery, warped roof, painted ground, scatter, fitted/local cameras | Exercise cross-system behavior, startup, save, replay, navigation, hit tests and memory. |
| Q12 · Continuous session | Open, edit access, move water, alter artwork, paint, cancel replacement, export, Undo/Redo and reopen in the other browser | No restart between editing steps. Verify accepted state, pending work, protection, restored content and final appearance. |

## Hand back the result

Record baseline and candidate SHA, HTML digest, browser versions, fixture, exact actions, expected and observed outcomes, refusal details and affected IDs where applicable. Attach the focused test command and result, retained regressions, remaining risks and applicable CI status. Do not count a skipped test as a pass. If a mandatory check fails, preserve the smallest failing case, isolate the change and leave the batch open. Never weaken an existing test to hide the failure.

[All batches](README.md) · Previous [RS-10](RS-10-direct-movement.md) · Next [RS-12](RS-12-geometry-dependencies.md)
