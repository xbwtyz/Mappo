# RS-09 | Stop distant water consuming unrelated edit budgets

**IV. The Living City** · Implementation proposal, no authority to start
**Entry** — Frozen RS-08 fixtures and work counters.
**Findings** — G1
**Qualification scenes** — Q08 Q09 Q10 Q12

Read the [shared contract and evidence rules](README.md) before work. This guide follows PR #165 at `f66633a8`. Recheck the live branch before relying on symbols or fixture results. All paths below start at the repository root.

## Where to look first

- [`src/native/engine/world-water.js`](../../../../src/native/engine/world-water.js) — nwValidateWaterPhysical, nwCompleteRetiredWater, crossing preflight and span checks.
- [`src/native/engine/world-geometry.js`](../../../../src/native/engine/world-geometry.js), [`src/native/engine/world-land.js`](../../../../src/native/engine/world-land.js) and [`src/native/engine/world-access-treasury.js`](../../../../src/native/engine/world-access-treasury.js) — transformed polygons, retirement and narrower access search budgets.
- [`scripts/development/royal-waters-2k-browser.mjs`](../../../../scripts/development/royal-waters-2k-browser.mjs) — waters2kInputs, WATERS_2K_ACTIONS and verifyWaters2kReceipt. Retain [`tests/native-waters.test.js`](../../../../tests/native-waters.test.js) and [`tests/native-bridge-lifecycle-matrix.test.js`](../../../../tests/native-bridge-lifecycle-matrix.test.js).

## Why a faraway lake can block a house move

Transforming every footprint once for every body of water consumes work even when no objects touch. A small lake at the edge of the map can push the operation past a deterministic limit. A faster CPU cannot change how many units the engine charges.

## Reproduce three distinct experiments

| Case | Setup and action | Audited signal |
|---|---|---|
| Sequential creation | Start with waters2kInputs().document. For k = 0 to 3 create 10 m squares at minimum X = 90000 + 20k and Y = 90000. Use automatic-crossing wrapping container-create for a lake. Review, approve exact effects and Apply each time. | The fourth Review exhausted 2 million units. The first three survived reopening. |
| Access regression | Use separate copies with zero and three lakes. Move the fixture's buildingId by dx 0.1 and dy 0 with clearance and reconstruction false. | The dry comparison reviewed. The three-lake comparison reached the 1.4 million access allowance. |
| Deletion | Compose five valid lakes externally in a synthetic fixture, allocating legal IDs and water domains. Open and save it first. Submit container-retire for the last lake. | Review exhausted work. This file was not created by five successful in-app edits. |

## Work in this order

1. Record operation, accepted revision, candidate counts, transformed footprint count, access work, Review work, Apply work and elapsed time. Keep failed observations. Repeat the original control with a decorative building from (85000,85000) to (85010,85010), height 4. Cancel successful diagnostic previews before the next request. Use fresh hosts to separate order effects.
2. Trace the water-by-building and water-by-carrier loops, including preflight and independent Apply. Measure repeated transformations before selecting an index. First try preparing each immutable footprint and its bounds once per validation scope. Charge preparation, lookup and exact tests honestly.
3. Enumerate plausible neighbors using conservative spatial bounds. Expand for full road width, access path width, clearance and applicable tolerances. Long sparse carriers, holes, multi-part shorelines, touching boxes and shared junctions must not be filtered out by mistake. Keep deterministic order and the existing exact intersection predicates.
4. Keep the index subordinate to validation. A preview's list of candidates cannot be the final proof. Recompute or validate ownership and revision on Apply. Invalidate on translation, reshaping, deletion, undo, redo, rejected attempts and world replacement. Prefer a short-lived index over a global cache.
5. Compare with exhaustive enumeration on tractable fixtures. Every genuine contact must appear in the candidate set. Extra conservative candidates are acceptable. Compare accepted geometry, bridge spans, provider bindings, conflict IDs and refusal behavior. On a disagreement preserve the smallest failing world and revert the optimization.
6. Complete the three legal cases through Apply, Undo, Redo and reopen. Run all eleven waterfront steps without resetting between actions, from water-under-road through wet-split and water-away. Include a forbidden wet contact. A refused operation must leave accepted state and history untouched.

**Report** headroom as allowance minus spent, separately for every applicable meter. During the audit the Chromium water-away Apply had 11,852 units left out of 4 million. Use current controls for acceptance. Never borrow from Apply during Review or reset an exhausted access search.

## Contract acceptance checklist

- Prepare immutable world-space footprints and plausible water/carrier candidates once per valid scope. Meter preparation and invalidate on changed geometry or revision. Retain exact intersection, bridge, access, ownership and independent acceptance checks.
- **Exit test.** On the 2,048-building connected fixture accept the fourth distant lake, move the served building with three distant lakes and remove the fifth lake from the separately composed valid fixture. Exercise the original 11-step waterfront lifecycle, true conflicts, wet-to-dry transitions, moved junctions, save and replay. Compare indexed candidates against an independent exhaustive reference on tractable worlds. Report headroom at each step.

## Required scene checks

| Scene | Action | Required observation |
|---|---|---|
| Q08 · Sparse 2K | Long connectors, move, copy, split, rotate, restore | Report success by operation, effects, budget use and latency. |
| Q09 · Connected 2K | Direct and coordinated move, zero/three/four/five distant lakes, 11 waterfront actions | Distinguish externally composed inputs from ordinary user sequences. Preserve true refusals. |
| Q10 · Illustrated 2K | Functional access, bridges, water, scoped imagery, warped roof, painted ground, scatter, fitted/local cameras | Exercise cross-system behavior, startup, save, replay, navigation, hit tests and memory. |
| Q12 · Continuous session | Open, edit access, move water, alter artwork, paint, cancel replacement, export, Undo/Redo and reopen in the other browser | No restart between editing steps. Verify accepted state, pending work, protection, restored content and final appearance. |

## Hand back the result

Record baseline and candidate SHA, HTML digest, browser versions, fixture, exact actions, expected and observed outcomes, refusal details and affected IDs where applicable. Attach the focused test command and result, retained regressions, remaining risks and applicable CI status. Do not count a skipped test as a pass. If a mandatory check fails, preserve the smallest failing case, isolate the change and leave the batch open. Never weaken an existing test to hide the failure.

[All batches](README.md) · Previous [RS-08](RS-08-benchmark-baseline.md) · Next [RS-10](RS-10-direct-movement.md)
