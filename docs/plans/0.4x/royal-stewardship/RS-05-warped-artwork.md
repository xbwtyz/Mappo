# RS-05 | Keep warped stamps visible and out of exclusions

**II. The Honest Map** · [Approved 2026-12-11](../../../development/reports/royal-stewardship-rs05.md)
**Entry** — O4 and a preserved set of existing scatter saves.
**Findings** — R1
**Qualification scenes** — Q05 Q06 Q10

Read the [shared contract and evidence rules](README.md) before work. This guide follows PR #165 at `f66633a8`. Recheck the live branch before relying on symbols or fixture results. All paths below start at the repository root.

## Where to look first

- [`src/native/engine/world-scatter.js`](../../../../src/native/engine/world-scatter.js) — nwScatterStampRadius and nwEvaluateScatter.
- [`src/native/engine/world-structure.js`](../../../../src/native/engine/world-structure.js) — nwImageFramePoint and nwImagePlacement. Determine the direction of each transform.
- [`src/native/engine/preview-renderer.js`](../../../../src/native/engine/preview-renderer.js) — nwBuildImageWarpMesh and nwDrawImageFacade. [`src/native/preview-scatter.js`](../../../../src/native/preview-scatter.js) — nwDrawScatterInstances.
- [`scripts/development/royal-canvas-rcv07.mjs`](../../../../scripts/development/royal-canvas-rcv07.mjs) and [`tests/native-imagery.test.js`](../../../../tests/native-imagery.test.js) provide starting controls.

## Why a tree can disappear

The editor estimates how far a stamp extends from its center. A bounding radius that is too small lets the renderer omit an image that still touches the screen. The same underestimate can allow artwork inside a painted exclusion. Fixing the radius can also alter spacing and which saved instances survive. Demonstrate both consequences separately.

## Rebuild the asymmetric witness

Use rcv07Fixture and its decorative definition. Give it an opaque white 16 × 16 RGBA resource, a local outer rectangle from (−3, 0) to (3, 6), center (0, 2.5), U = (12, 0), V = (0, 12), opacity 1 and clipping off. For the source warp use a rectangle from (−0.25, −5.5/12) to (0.25, 0.5/12). Declare the required imagery, placement, shared image and warp domains using their valid ordering. Choose one stamp variant with unit scale, zero rotation, density 1 and 24 m cells. Apply, save and reopen.

The audit estimated 8.846 m while the farthest projected mesh target was about 12.971 m away. For the first instance sample the point 10 m above its center in world Y. On a 512 × 512 canvas at zoom 20, move the camera center from the instance to 22 m above it. Sample the same world point at screen (256, 56) and (256, 496). White becoming transparent demonstrates culling. Separately add a custom 0.5 m radius exclusion centered on that world point, Apply and reopen.

## Work in this order

1. Trace local coordinates, normalized image coordinates, mesh targets, world placement and the final screen Y flip on paper. Derive an independent expected position for each asymmetric corner. Do not use the proposed helper to generate its own expected answers.
2. Compare the sign of the V contribution in the bounds and draw paths. Project the target with the same forward basis used for drawing. Reverse an inverse mapping only after checking its determinant and handedness. Avoid fixing a local sign by inverting the camera for everything.
3. Split the display-only conservative bound from the persistent placement decision when their compatibility requirements differ. Include the correct pivot, scale, orientation, clipping and overhang. A deliberately enormous bound that disables culling is not a valid solution.
4. Compare old and new source keys, instance IDs, suppressions, positions, exclusions, neighbor spacing and accepted pixels. Test an ordinary unwarped stamp, a rotated asymmetric one, reversed axes where valid, multiple zoom levels, transparent borders and a genuinely offscreen control. Test the standalone HTML as well as the isolated draw.
5. If old placements change, report the number, identities and reason. Preserve the old evaluation path pending an owner decision on versioning. Do not regenerate existing maps silently. Give RS-12 the projection tests so extraction cannot reintroduce the defect.

**Exit evidence** includes the two visible pixel samples, the independent projected maximum, the exclusion result on fresh placement and a separate comparison of prior saves. A screenshot alone cannot prove stable identities.

## Contract acceptance checklist

- Use one pure image-frame projection for mesh targets, footprint bounds and culling. Distinguish correcting display bounds from changing persisted scatter evaluation. Evaluate existing placement IDs, exclusion masks, suppressions and painted results before accepting a changed algorithm.
- **Exit test.** Reproduce the asymmetric warped stamp from the audit. A visible point stays visible when panning. Artwork cannot intrude into a fresh exclusion. Verify rotations, extreme supported transforms, zoom, transparent inputs, Save/Open, Undo/Redo and prior Schema 12 fixtures. If correcting existing placement changes a saved composition, stop that activation and submit an explicit version or compatibility choice.

## Required scene checks

| Scene | Action | Required observation |
|---|---|---|
| Q05 · Exchange | Load domain variants, transfer both ways between browsers, compare prior accepted fixtures | Content, dependencies, identity and versions remain intelligible and lossless. |
| Q06 · Warped stamp | Pan, rotate, zoom, exclude, save, reopen, undo and redo | Conservative bounds, no edge disappearance, no unexplained rearrangement. |
| Q10 · Illustrated 2K | Functional access, bridges, water, scoped imagery, warped roof, painted ground, scatter, fitted/local cameras | Exercise cross-system behavior, startup, save, replay, navigation, hit tests and memory. |

## Hand back the result

Record baseline and candidate SHA, HTML digest, browser versions, fixture, exact actions, expected and observed outcomes, refusal details and affected IDs where applicable. Attach the focused test command and result, retained regressions, remaining risks and applicable CI status. Do not count a skipped test as a pass. If a mandatory check fails, preserve the smallest failing case, isolate the change and leave the batch open. Never weaken an existing test to hide the failure.

[All batches](README.md) · Previous [RS-04](RS-04-archive-domains.md) · Next [RS-06](RS-06-roads-and-limits.md)
