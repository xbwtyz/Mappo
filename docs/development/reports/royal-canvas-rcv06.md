# RCV-06 — The Architecture of Light

Implemented for owner review; full exact-source hosted qualification and manual artistic acceptance pending. Baseline corrective RCV-04 source `5c79c95` passed [all41 required jobs](https://github.com/xbwtyz/Mappo/actions/runs/48645530769) in14m20s wall time, including queue/teardown. Owner explicitly approved RCV-06. RCV-05 was not implemented in this checkout and remains pending; no road work is silently included. Draft [PR165](https://github.com/xbwtyz/Mappo/pull/165), no merge/release/deployment authority.

## Before and after

| Previously | RCV-06 |
| --- | --- |
| Plain building fill | Deterministic flat, gabled or hipped roof with ridge and directional shading |
| No built-in cast shadow | Optional static projected silhouette below roads and buildings |
| Original material color only | Tile/slate/thatch/stone palette variants, global session override |
| Ground/water/display controls | Building detail, profile/material, visual height, light direction/color/intensity and shadow controls in Workspace/Advanced |

| Original buildings | New roof/light detail |
| --- | --- |
| ![Before](../../images/royal-canvas-rcv06/chromium-before.png) | ![After](../../images/royal-canvas-rcv06/chromium-after.png) |

## Scope and architecture

A separate read-only presentation module derives roof faces from accepted render areas. Orthogonal rectangles follow their actual world rotation and long axis; gabled roofs use two faces and hipped roofs four. Concave, holed, multipart and non-rectangular outlines take a flat fallback clipped to original even-odd rings. Material/profile auto variants use world ID+entity ID; camera movement cannot reseed them. The renderer retains original picking/overlays and exact old appearance when Building detail is off. Physical display bypasses all roof/shadow effects.

Shadows project a static flat silhouette opposite the light direction, before carrier and building passes. Visual height controls projection length only, not accepted elevation/height or collision. Light tint/intensity affect procedural roof shading; these are not a global relighting of imported imagery, ground or water. Attached art bypasses both new roofs and their new shadows, avoiding conflicts with baked-in lighting. Existing imagery placement, picking and stamp resources remain authoritative.

Controls are global and session-only: no roof data is silently added to Schema12/Palette1 or portable saves. Per-building authored profiles/materials/light settings require separately reviewed format work. Material variants currently supply color/shading rather than detailed tile/straw texture patterns. Overhanging eaves, walls and complex pitched roofs are not claimed here. RCV-05 roads and later batches remain pending.

The cache is a WeakMap of constant-size descriptors tied to render areas: at most four roof faces for supported rectangles; unsupported shapes retain no extra polygon mesh. No new raster cache, resource entities, external dependencies or physical records. Only the F renderer/hash changes among45 engine modules; all physical rules, work/history/archive/resource limits and the offline single-HTML distribution remain intact.

## Automated evidence

New same-source/build/run/attempt/input/producer-bound roof receipts are required in both existing API lanes and aggregate verification. Both Chromium/Firefox pass profiles, rotated rectangular axis, complex flat fallback, courtyard clipping against a building-free control, manual-art pixel precedence, lighting and shadow/material controls, world anchoring, DPR2 redraw, physical mode, unchanged picking, actual move/Undo/Redo/SaveOpen and immutable inputs. The public checkbox changes rendered pixels without touching accepted snapshot/history.

Retained illustrated-stamp, mounted editor gesture/style, ground and water witnesses pass both browsers. Every immutable old renderer comparison remains:8 scenes×2DPR×2browsers=32/32 exact pixel/physical/picking rows with Ground/Water/Building detail off. Existing historical whole-build and old-renderer seals remain separately recoverable through new frozen RCV-04 builders before advancing current seals.

Local Node:19 workbench+31 routing/RP-10+1 historical candidate/rollback+3 gate/aggregate/archive=54 passed,0 failed/skipped/TODO. New three cases and the architecture UI module are explicitly registered in the fast catalog. Ordinary routing, unknown-registration fallback, sensitive changes and completed-batch escalation were exercised. No tests removed or required scenario shortened. All39 workers (16 Node+23 browser),30-minute qualification job caps and900-second RP-10 journey guards remain. A completed-feature full gate is launched; local null-source/run receipts are not hosted qualification.

## Render observations

Descriptive headless software draw measurements,1280×720/DPR1,100/2,000 admitted buildings, three alternating warm draws after warmup. Both paths retain ground/water; only Building detail changes. Not frame rate, p95, performance acceptance or an optimization claim. Raw samples and browser/host/input/probe/build identities are in the paired scale records.

| Browser | Buildings | Camera | Building detail off median ms | On median ms |
| --- | ---: | --- | ---: | ---: |
| chromium | 100 | local | 2.3 | 4.2 |
| chromium | 100 | overview | 10.5 | 11.8 |
| chromium | 2000 | local | 8.5 | 9.0 |
| chromium | 2000 | overview | 111.6 | 170.9 |
| firefox | 100 | local | 9.0 | 10.0 |
| firefox | 100 | overview | 15.0 | 17.0 |
| firefox | 2000 | local | 119.0 | 157.0 |
| firefox | 2000 | overview | 420.0 | 607.0 |

Record the additional drawing cost for separately planned RCV-10 optimization; no existing threshold is relaxed. Manual visual review should assess roof colors, profile readability, shadow direction/strength and the flat fallback in a real city. No RCV-07 work, merge, release or deployment is implied.
