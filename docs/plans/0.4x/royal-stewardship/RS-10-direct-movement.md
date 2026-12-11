# RS-10 | Make direct movement practical at city scale

**IV. The Living City** · Implementation proposal, no authority to start
**Entry** — RS-08 baseline. Recheck the RS-09 water cases when integrated.
**Findings** — M1
**Qualification scenes** — Q08 Q09 Q11 Q12

Read the [shared contract and evidence rules](README.md) before work. This guide follows PR #165 at `f66633a8`. Recheck the live branch before relying on symbols or fixture results. All paths below start at the repository root.

## Where to look first

- [`src/native/public-api.js`](../../../../src/native/public-api.js) and [`src/native/preview-app.js`](../../../../src/native/preview-app.js) — find translate-direct, translate-access, translate-adaptive and coordinated dispatch.
- [`src/native/engine/preview-host.js`](../../../../src/native/engine/preview-host.js) — nwHostQualifiedScope, prepare, prepareJurisdiction, previewMove, previewCoordinated, applyMove and attemptWork.
- [`src/native/engine/world-geometry.js`](../../../../src/native/engine/world-geometry.js), [`src/native/engine/world-coordinator.js`](../../../../src/native/engine/world-coordinator.js) and [`scripts/development/royal-connected-fixture.mjs`](../../../../scripts/development/royal-connected-fixture.mjs). Use [`tests/native-public-api-history-capacity.test.js`](../../../../tests/native-public-api-history-capacity.test.js) for replay context.

## What must stay different

Direct movement asks for a displacement with narrower authority. Coordinated movement has its own strategy selection. Sharing read-only spatial facts may help both. Substituting coordinated behavior, switching on clearance or retrying with reconstruction would change the request.

## Rebuild the comparison

Use buildUnitedCityDocument with 16, 64 and 256 tiles and capacityAudit true. On a fresh editor host for each mode load the same bytes. Select the first building in world.entities and check that it is served. Send previewMove only targetId, dx 0 and dy 1. For previewCoordinated use the same target and displacement with allowClearance and allowReconstruction false. Record the actual request, selected IDs, effects and indexReview presence from attemptWork. Do not use the 0.1 m eastward water probe as this test.

At 128 buildings both reviews reported effects on the same two records. Direct charged 1,731,342 versus 69,563 coordinated. At 512 and 2,048 direct exhausted Review while coordinated succeeded. These are historical work counts. The exact cause and current numbers must be measured.

## Work in this order

1. Trace the same request from UI and API. Confirm it reaches the intended method. Record normalization, preparation, candidate discovery, exact checks, encoding and Apply separately. Write down which path receives an index and why.
2. Establish a small-world direct oracle. Retain legal single moves, provider-preserving cases, illegal collisions and cases only repair can solve. Inspect access path geometry and endpoints, not only the building's final transform.
3. Extend only proven eligibility for read-only preparation. Retain the direct intent, authority resolver, effect verification and work meter. A fallback must respect existing remaining work. No hidden second attempt. Instrument cache ownership and reject stale world or revision matches.
4. On both browsers compare cold first Review, repeat after cancellation, accepted Apply, Undo, Redo and reopened state. Test intervening edits, another world's identical local IDs and a rejected operation before a legal one. Exercise stale consent and changed effect ID order.
5. Require valid direct moves on all three sizes within the original budgets. Preserve independent refusals for blocked roads or unauthorized access changes. Restore the RS-09 controls and run a cumulative sequence. Record p95 against RS-08 separately from correctness.

**Stop if** direct success requires different side effects or an implicit policy upgrade. Report that exact request as unsupported. An explicit user choice to switch mode may be proposed separately but cannot close this failure.

## Contract acceptance checklist

- Share read-only spatial preparation where direct semantics permit. Retain narrower permissions. Offer an explicit alternative if necessary. An escalation to coordinated mode cannot be counted as direct success.
- **Exit test.** Repeat the first served building's +1 m Y movement at 128, 512 and 2,048 buildings. Direct and coordinated routes must pass their intended legal controls under existing budgets. Check effect IDs, provider, transforms, exact consent, stale refusal, conflict, Undo/Redo and reopened state. Add an illegal movement that must remain refused and rerun the water controls.

## Required scene checks

| Scene | Action | Required observation |
|---|---|---|
| Q08 · Sparse 2K | Long connectors, move, copy, split, rotate, restore | Report success by operation, effects, budget use and latency. |
| Q09 · Connected 2K | Direct and coordinated move, zero/three/four/five distant lakes, 11 waterfront actions | Distinguish externally composed inputs from ordinary user sequences. Preserve true refusals. |
| Q11 · Boundaries | Exact and over-limit records, history eviction, archive and artwork ceilings | Valid controls pass. Invalid inputs refuse without partial publication. |
| Q12 · Continuous session | Open, edit access, move water, alter artwork, paint, cancel replacement, export, Undo/Redo and reopen in the other browser | No restart between editing steps. Verify accepted state, pending work, protection, restored content and final appearance. |

## Hand back the result

Record baseline and candidate SHA, HTML digest, browser versions, fixture, exact actions, expected and observed outcomes, refusal details and affected IDs where applicable. Attach the focused test command and result, retained regressions, remaining risks and applicable CI status. Do not count a skipped test as a pass. If a mandatory check fails, preserve the smallest failing case, isolate the change and leave the batch open. Never weaken an existing test to hide the failure.

[All batches](README.md) · Previous [RS-09](RS-09-water-and-access.md) · Next [RS-11](RS-11-navigation-and-memory.md)
