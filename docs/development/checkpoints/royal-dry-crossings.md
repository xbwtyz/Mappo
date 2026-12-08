# Royal Waters — ordinary roads and island junctions

Owner requested two concrete behaviors: moving water away should return a bridge to an ordinary road, and a road should attach to a bridge carrier at a dry island as in the supplied image. These requests authorize this bounded correction; wet junctions remain deferred.

Baseline: `a39ccb4c354ff8aa646ac18c3b45fcfacb8c8c27`, draft PR165 on `feature/new-world-native-foundation`. Its Fast Checks48000533369 and Security Sentinel48000532713 were independently verified successful; Qualification48000533435 was still running when work began. No full qualification credit is assumed. Baseline standalone is 1,260,737 bytes, SHA256 `c1c6ba81b33bd9e62f2f5aeb83d374e0c3732199dea9029c4be4ea17f15e5eeb`.

## Water moves away

Whole-water translation and automatic shoreline reshaping now retire a previously wet bridge when every complete carrier corridor and its deck become dry against all retained water bodies. Retirement is an explicit effect in the same Review/Apply transaction. Roads, paths, relationships and allocation remain unchanged. Cancel preserves the accepted city. Undo restores exact bridge geometry and appearance. An already-dry unrelated authored deck is preserved, and overlapping water still requires coverage. This supersedes the earlier movement checkpoint's dry-bridge retention behavior for this precise water-edit case; it does not implement water deletion or broader carrier retirement.

The existing bridge retirement builder enforces carrier and bridge protection, manual authority and policy reconciliation. Automated retirement authority is also required. Complete final validation and independent reconstruction compare the actual project, reservation and effects. No renderer-only disappearance, unreported deletion or access-loss permission is introduced.

## Road joins on a dry island

The existing road-draw crossroads solver can split a bridge's actual road carrier at the new shared junction. It remaps each directed metre interval onto the continuing fragments, preserving the bridge ID and payload. Final independent validation proves complete wet coverage, dry deck joins and original road-corridor contact. Dry branches use actual shared junction identity and the original widened-carrier contact proof. Nearby unrelated roads and wet junctions receive no exemption. Hard locks and automated reshape denials still refuse atomically.

Road drawing also reuses the existing optional geometry snapping to target visible road points/edges, with a visible `connect road` cue. It uses the exact target point rather than a rounded movement displacement. Existing geometry snap modes, radius, pixel cap and inventory ceiling remain unchanged. This fixes a demonstrated Firefox click landing fractionally beside the intended centreline. When geometry snap is disabled, raw-coordinate input remains raw. Sampling does not run topology or acceptance validation.

This is road-draw joining through the existing crossroads path, not completion of general bridge-aware manual split/merge/weld, wet branch construction, every coordinated carrier lifecycle, or final cumulative2K water acceptance. Those broader RW04/RW05 gates remain open.

## Focused evidence

- 42 waters tests passed, retaining all 37 prior tests and adding five tests covering dry retirement of roads/paths, overlapping water, shoreline reshape, unrelated authored decks, protections/policies, exact consent, exhaustion, forged complete deltas, directed island splits, cancellation, recovery and persistence.
- 67 crossroads/road-edit/scheduling regressions passed, including existing actual2K lifecycle controls. 142 editor/public-API/handle regressions passed. Two exact-build/aggregate controls passed. Total: 253 local Node tests, no failures or skips.
- Both Chromium and Firefox passed the extended movement producer and retained automatic-bridge producer on the final standalone: four actual offline browser journeys. The movement producer retains its six cumulative edits and now requires the dry retirement proof plus a seventh accepted road-draw edit in a separate deterministic island fixture. It asserts the shared junction's three incident roads, retained bridge customization, remapped intervals, exact Cancel/Undo/Redo and downloaded Save/Open. It does not represent fixture import as a player action or claim cumulative2K water qualification.
- The required movement receipt now binds both fixture inputs and requires seven metered Apply proofs, dry retirement and island-connection flags. Missing flags or effects, foreign source/run/attempt/build/input, invalid meters or absent proofs refuse. Existing receipts and CI coverage remain mandatory.
- Diagnostic failures corrected during development: new test fixtures initially omitted required bridge domains; one browser selector used an absent option; Firefox exposed the genuine near-miss targeting issue above. No assertion or tolerance was relaxed to turn these green.
- Candidate: 1,264,808 bytes, SHA256 `261b61a49f400b25b1786309f8fa565a1c55b855d0a57205ed0b935da6ee3aba`. See `../metrics/royal-dry-bridge-seal.json`. The preceding movement seal is unchanged and independently rebuilt from frozen Git history.

Schema12, API0.48.0 grammar, F ownership, every runtime cap, every existing test, all CI timeouts/shards/workers and historical evidence remain. Ordinary push without campaign markers or manual full dispatch; preserve automatic sensitive-change escalation and do not wait for hosted CI. No merge, release, deployment, old-save migration, main/archive write or history rewrite. Rollback is a forward revert preserving the baseline and evidence.
