# Royal Inspection III — owner QA checklist

Use a fresh disposable Schema 12 city and a separate copy of any important save. Record the exact artifact commit, browser, viewport, seed/archive, and settings. Baseline 61e56e739c3d00b592b8cae4d00b0a6b1cb8c3ad; owner inspection remains **pending**. This checklist is not a claim of successful manual QA.

## 1 — Workspace and selection
- [ ] Open the exact qualified HTML offline in Firefox; generate a city and roads-only playground.
- [ ] Select a building, parcel, road, junction, region and settlement individually; confirm immediate inspector/transform feedback.
- [ ] Shift-select and deselect multiple roots; cycle overlapping objects with C and contextual menu.
- [ ] Confirm primary actions are accessible and secondary commands appear in More commands; verify no controls become inaccessible.

## 2 — Royal Instruments and movement
- [ ] Q-drag a single decorative and a functional building; nudge with WASD/arrows; constrain X then Y; E applies and Escape cancels.
- [ ] Rotate a building through the full circle; move/reset pivot with P; verify width/depth remain correct.
- [ ] Expand and contract using each side/corner grip; opposite boundary stays fixed for supported grip geometry.
- [ ] **Royal Courtyard:** recreate the reported rotated functional building with a hole, drag a side and a diagonal corner. Hole scales proportionally on the relevant axes, entrance follows, access stays legal or refusal is explained. Retest the original archive and displacement if available.
- [ ] Confirm ordinary territory side/corner expansion preserves the existing hole; vertex edits remain independent.
- [ ] Verify live/review drafts never alter accepted state; auto-commit only for eligible routine changes.

## 3 — Placement and clipboard
- [ ] Right-click Insert for decorative/functional buildings, parcels, regions and settlements; set dimensions and building angle; review/apply/cancel.
- [ ] Copy one area, paste repeatedly at mouse positions, then use numeric paste and reflected copy.
- [ ] Copy a mixed eligible group; compare spacing, pose and holes. Copy related selected parent/child roots; copied links target copied parents, not unselected children.
- [ ] Copy an explicitly disconnected functional building; no implicit reconnection. Copy a connected building; review its actual access effects.
- [ ] Copy at least nine eligible areas, paste twice with different legal offsets (including more than 100 m), and undo/redo the whole batch as one transaction. Check originals and clipboard remain unchanged.
- [ ] Change/delete a copied source or companion; stale clipboard refuses. Open/generate clears clipboard.

## 4 — Royal Sculptor II
- [ ] V on a building, parcel, region, settlement and road; preserve current screen position and zoom entering/exiting. Click another selectable object on its solid footprint; vertex mode exits and the new object is selected without a camera shift. Empty-space clicks, right-click and C retain the current target; pending reviews and control hits take priority. Move points and supported edges; V exits without replacing accepted state.
- [ ] Shift-select adjacent polygon edges and drag one; shared vertex moves exactly once, unselected points stay fixed.
- [ ] Right-click several pixels off an eligible edge and Insert vertex here; insertion occurs at the projected non-midpoint location. Check diagonal edges, zoom changes, near endpoints and normal-mode absence.
- [ ] Add a hole and a separate polygon part through right-click; original rings and object ID remain intact.
- [ ] Attempt overlapping or outside holes and invalid multipart geometry; review refuses without changing the city.
- [ ] Delete a selected vertex, cancel, then apply a valid deletion; verify topology and undo/redo.

## 5 — Roads, Royal Passage and administration
- [ ] Draw an independent road, extend to existing junctions, weld junctions, reshape interior points and test eligible split/merge. Right-click straight and bent roads off their centerline and choose Split road here; verify projected junction, connected pieces, preserved vertices and access, cancel and undo/redo. Split directly at an interior vertex and verify exact promotion without a duplicate vertex. Ambiguous targets, endpoint cuts and protected geometry must refuse.
- [ ] Move a road/junction with nearby functional buildings; inspect access-path recovery and all topology effects.
- [ ] Set a building entrance explicitly, disconnect and reconnect; verify strict movement does not silently disconnect.
- [ ] Attach/detach/reassign eligible administrative links; count occupants separately from ownership.
- [ ] Delete a populated region or settlement individually; members survive, links retire as reviewed.
- [ ] Protect a record, attempt a prohibited edit, verify refusal and unchanged accepted archive.

## 6 — Royal Clarity, persistence and recovery
- [ ] Induce a building overlap or invalid access route; inspect code, guidance, involved IDs/types, per-cause evidence and focus.
- [ ] Capture Exact failed request before clearing the diagnostic; verify it describes the attempted edit rather than accepted geometry.
- [ ] Undo/redo successful transformations, ring edits, replication and topology edits.
- [ ] Save, reopen, verify identities, holes, rotations, roads, access state and administrative links.
- [ ] Cancel unfinished drafts, check that Save native exports accepted state only. Attempt older-schema import using a disposable city; it must refuse.
- [ ] Repeat representative cases in Chromium and at the intended ultrawide layout; record any obscured controls or inaccessible commands.

## Finding record

| Field | Value |
| --- | --- |
| Build commit / artifact | |
| Browser / viewport | |
| Archive / seed | |
| Tool / selected IDs | |
| Reproduction steps and expected result | |
| Actual result / diagnostic | |
| Failed request JSON / screenshot | |
| Accepted state unchanged after refusal? | |
| Result (pass / fail / not tested) | |

Automated Scout/Sentinel green is distinct from owner inspection. No release, merge, Law II resumption, or Inquisition dispatch is authorized by this checklist.
