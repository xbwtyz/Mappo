# RA-02 — Independent Creation

Owner approved batch2 after reporting green. Independently verified PR165 draft head494e196773075ca9ee27150d52c2fe366c115d8b: Native Qualification48199260551, Fast48199259805 and Sentinel48199259856 successful; Preview48199259781 skipped, not acceptance evidence. Existing owner authorization covers implementation/push without waiting for CI; no merge/release/deployment. Functional stamps remain a separately scoped contract follow-up; asset packs remain RA-03.

## What the player receives

- Select a linked stamped building and click **Detach to edit** in the Inspector or right-click commands. The one explicit action uses the normal reviewed/consented/independently verified Apply. Only the definition reference is removed: ID, pose, geometry, height, origin, policies and relationships are preserved.
- Edit the independent footprint with existing resize/vertex tools. **Height (m) → Review height** changes only the selected independent decorative building height; use the ordinary main Apply/Cancel controls. The original definition and sibling copies remain exact.
- Collection cards show linked-copy counts. **Remove stamp** is disabled while any copy references the definition, with an explanation to detach/delete those copies first. Removing an unused stamp is reviewed in the main editor and preserves all buildings. Protected/policy-bearing definitions refuse without implicit reconciliation or garbage collection.

## Implementation and scope

The three strict API0.50.0 requests are `asset-detach`, `building-height` and `asset-retire-definition`. They use the existing land transaction, original authority, allocation, work meters, exact consent, replay, history and archive gates. Independent verification reconstructs the intended record change and checks the complete actual delta, preserving every unrelated record and metadata field. Lifecycle operations reserve no new IDs and require the original allocation to remain exact. Definitions remain immutable; shape/height edits while linked still refuse. No functional/access-required stamp creation or standalone pack import/export is introduced.

Public API manifest/reference/tutorials are versioned alongside all previous documents. Existing test scenarios remain; live API version/path assertions advance to0.50 and the exact canonical request inventory adds all three operations. Historical runtime/rollback/rectangle evidence and seals remain untouched, with an additional frozen baseline linking the previous UI candidate to this runtime. F remains44 maintained modules; Schema12, format/domain vocabulary and offline single-file distribution are unchanged.

## Evidence and reproduced defect

Eighteen Collection tests cover original capture/placement, same-ID detach, resize and height customization, linked/unused retirement, Cancel/stale/consent, locks, malformed inputs, exhausted work, forged actual deltas, capacity accounting, browser false-green refusal and independent archive admission. The admitted large-city case uses2,048 existing buildings plus one decorative source and accumulates capture, placement, detach and height edits with exact complete Undo/Redo under unchanged2M Review/4M Apply/6M admission. The retained275-test focused API/editor/roads/territory/Waters group also passed.

Chromium and Firefox actual mounted journeys each accumulate14 accepted actions: the retained five captures, three placements and two ordinary rotations, then detach, independent resize, independent height and unused-definition removal. Both prove source/sibling/definition preservation, linked-removal disablement, capture/placement cancellation coverage, exact history in each segment around Save/Open, and actual downloaded offline Save/Open of the customized result. Fixture setup is not a player action; no city reset is used to obtain passing edits. The existing engine-level capture Cancel test remains. All previous browser producers remain, and the same-run consumer requires all new lifecycle steps and recovery flags. [Measured evidence](../metrics/royal-assets-ra02-results.json) reports whole-harness duration, not input latency.

Actual browser testing reproduced a detach failure after Save/Open: the verifier compared a newly constructed zero-reservation allocation with the saved canonical object's property order, rather than requiring unchanged allocation. Creation legitimately adopts its reserved allocation; detach/height/retirement now require the original allocation exactly. A new canonical Save/Open regression covers all three lifecycle operations. No tolerance, schema rewrite or weakened comparison is used.

The restarted environment lacked browser binaries. Official pinned Playwright Chromium headless shell1194 and Firefox1495 were restored from the supported Microsoft mirror; archive CRCs and revision-specific installation paths were checked. No sandbox weakening or browser version substitution.

## Qualification boundary

Completed RA-02 uses the existing `[native-batch]` complete gate, retaining every prior test/producer, shard/worker, parallelism and timeout. New hosted results remain pending until independently observed; no CI wait. No Grand, main/archive change or history rewrite. Review2M, Apply/replay4M, preparation6M, search1.4M plus600k verification reserve, history32/16MiB, archive20MiB, entities9,216, relations10,240 and all geometric limits remain unchanged.
