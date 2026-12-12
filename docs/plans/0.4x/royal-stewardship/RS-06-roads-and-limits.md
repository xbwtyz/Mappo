# RS-06 | Explain road overlaps and publish real limits

**II. The Honest Map** · [Approved 2026-12-11](../../../development/reports/royal-stewardship-rs06.md)
**Entry** — O5 confirmed. Existing road permissions remain unchanged.
**Findings** — G2, G4
**Qualification scenes** — Q07 Q11

Read the [shared contract and evidence rules](README.md) before work. This guide follows PR #165 at `f66633a8`. Recheck the live branch before relying on symbols or fixture results. All paths below start at the repository root.

## Where to look first

- [`src/native/engine/world-road-edit.js`](../../../../src/native/engine/world-road-edit.js) — nwRoadWidthPlan, nwBuildRoadWidth and nwVerifyRoadWidth. Compare the shared-junction path with ordinary widening.
- [`src/native/engine/world-geometry.js`](../../../../src/native/engine/world-geometry.js) — nwRoadCentreline, nwGeometrySegmentsNear and nwValidateRoadCorridorContact. Use [`src/native/preview-app.js`](../../../../src/native/preview-app.js) for Review and diagnostic presentation.
- [`src/native/engine/world-primitives.js`](../../../../src/native/engine/world-primitives.js), [`docs/api/0.71.0/manifest.json`](../../../../docs/api/0.71.0/manifest.json), [`docs/api/0.71.0/reference.md`](../../../../docs/api/0.71.0/reference.md), [`tests/native-public-api-roads.test.js`](../../../../tests/native-public-api-roads.test.js) and [`tests/native-world-structure.test.js`](../../../../tests/native-world-structure.test.js).

## Explain the distinction first

Road centerlines can remain separate while the painted road widths overlap. Width changes use additional corridor checks. The owner proposal preserves that existing distinction. Do not silently tighten movement rules to make these operations look consistent.

## Work in this order

1. Create two ordinary public straight roads with independent endpoint junctions at (0,0)–(100,0) and (0,10)–(100,10). Both widths are 4 m. Move the second by (0,−9) using a coordinated move with clearance and reconstruction disabled. Save and reopen. Widen it to 4.01 m. Record the affected IDs and refusal code.
2. For this simple case the half-width sum is 4 m and the centerlines are 1 m apart. Use the actual geometry helpers for curved or segmented roads. Exclude the same carrier and follow the existing shared-junction rules. Never apply this simple parallel-line formula to every crossing.
3. Show a non-blocking warning in Review for permitted overlap, naming both roads. Explain a rejected widening and how to resolve it. Clear the warning on cancel, selection change or a corrected preview. Keep warnings outside the saved project and effect consent list. Measure any new candidate search.
4. Check clear separation, exact contact and just inside/outside the existing tolerance. Add shared endpoints, split roads and genuine forbidden crossings. Compare old and new admission decisions, Undo and reopened project content. A visual warning must not authorize a previously forbidden operation.
5. Independently compare current API prose, manifest, in-app guidance and active limits. The audit saw 4,608 in older prose. Recheck the current version before editing. Derive live values from the authoritative constants or verify generated text against them. Keep archived versions unchanged.
6. Use dedicated valid fixtures for the entity and relationship ceilings separately. Verify each exact boundary passes structural admission and the first excess fails for the intended reason. Do not create duplicate relations that fail earlier for another reason. Report structural admission separately from full editor execution.

**Stop if** the requested outcome would require changing legal geometry, invalidating existing saves, increasing work limits or editing a frozen guide. Present the real contradictory case for a policy decision.

## Contract acceptance checklist

- Maintain current centerline admission and stricter width-change rules under O5. Show the difference before commitment with affected roads and a useful explanation. Derive public limits from active constants and verify current handbook examples without editing historical seals.
- **Exit test.** Move parallel 4 m roads from 10 m to 1 m separation, then attempt a 0.01 m widening. The overlap is visible and explained. The stricter refusal preserves the earlier city. Include clear, tangent and junction-sharing controls. Verify 9,216/9,217 entities and 10,240/10,241 relations with independent valid boundary fixtures. Distinguish visual and edit budgets in documentation.

## Required scene checks

| Scene | Action | Required observation |
|---|---|---|
| Q07 · Road policy | Overlap, widen, split, shared junction, genuine conflict | The warning, permitted action and refusal describe the same policy. |
| Q11 · Boundaries | Exact and over-limit records, history eviction, archive and artwork ceilings | Valid controls pass. Invalid inputs refuse without partial publication. |

## Hand back the result

Record baseline and candidate SHA, HTML digest, browser versions, fixture, exact actions, expected and observed outcomes, refusal details and affected IDs where applicable. Attach the focused test command and result, retained regressions, remaining risks and applicable CI status. Do not count a skipped test as a pass. If a mandatory check fails, preserve the smallest failing case, isolate the change and leave the batch open. Never weaken an existing test to hide the failure.

[All batches](README.md) · Previous [RS-05](RS-05-warped-artwork.md) · Next [RS-07](RS-07-qualification-parity.md)
