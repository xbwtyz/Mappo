# Royal Coronation — owner trial checklist

This is a **separate experimental 2K trial**, not the default playable and not an unrestricted 2K certification. The candidate HTML is the exact byte-qualified build from source `249aa422689ce4b0d330321b487c2dfdb14945be`. The current playable remains untouched. Use synthetic maps first and keep independent backups of anything important.

**Known blockers:** the sparse sample exhausts the unchanged Review/Apply work budgets on all six measured workflows. The extended mixed session accepts18 edits and safely refuses road widening at step 19;steps 20–40 were not attempted. Default activation is **ON HOLD**. A refusal can demonstrate safe preservation;it does not count as completing the requested edit.

## Open the trial

1. Extract the ZIP fully. Open the file named `MappoStudio-2K-Trial-249aa422.html` in Firefox or Chromium.
2. It initially generates a small city. Use **Open native** to open one of the included map JSON files,then **Fit city**.
3. Begin with Compact or Complex. Stretched and Sparse are deliberately different spatial workloads. Each sample starts with2,048 buildings;the Complex sample has a chamfered footprint with a hole,a rotated parcel and a bent road.
4. Test at ordinary desktop width and a wide viewport. Record browser/version,display size,map name,action and exact error text. Every box below starts **unverified by owner**.

## Manual checks

- [ ] **Opening and navigation:** all buildings load;selection,pan,zoom and Fit work. No unexplained disappearance or accepted-world change while navigating.
- [ ] **Building movement:** select a building;hold **Q** and drag,then review and use **E** to Apply. Also try a small numeric move. Review/Cancel must preserve the accepted position.
- [ ] **Copy→move:** copy a functional building and select the newly created copy by identity. Move it,Undo and Redo. Verify its original stays unchanged and access remains valid.
- [ ] **Groups:** try 2, 8 and 32 selected roots. Inspect the entire effect list,Cancel once,then Apply and replay. An unsupported or budget-blocked action is a recorded gap.
- [ ] **Rotation:** exercise 90°,180°,270° and a small non-right angle. Check entrance/frontage and dependent access. A complete turn should preserve pose or clearly report no actual change.
- [ ] **Shape controls:** use side/corner resize,vertex editing and the Complex sample's nonrectangular outline and hole. No mutation before Apply;no unrelated object movement.
- [ ] **Roads and junctions:** bend a road,change width,split between vertices,and try relevant junction controls. Inspect dependent access changes and replay each accepted edit. Record exact refusals.
- [ ] **Containers:** move and transform eligible parcels,regions and settlements. Confirm the reviewed effect list matches what commits;unrelated records remain intact.
- [ ] **Longer session:** mix movement,copying,shape,road and container edits. The automated18-edit/step 19road-width blocker is known;do not count it as a successful road edit. Stop and save useful evidence for a new blocker.
- [ ] **History:** verify every retained Undo/Redo entry restores the exact accepted state. At2K,the unchanged16 MiB budget can retain only one entry;32 is an entry ceiling,not a guaranteed depth. Save frequently.
- [ ] **Refusal recovery:** Cancel a review,try an unconsented or blocked edit,and verify the city and history are preserved. A subsequent valid edit should still work.
- [ ] **Save/reopen:** save a native archive,open it in a fresh trial tab,and compare the city. Reopening resets edit history. Do not import schema 11 or older saves.

## Record a result

For each action mark **accepted**,**safely refused**,or **unexpected failure**. Include the exact action and target,the displayed diagnostic,and whether the accepted city/history changed. Use the editor's local diagnostic report if useful. Do not call the whole trial passed because a refusal was safe.

The included response-time CSV contains actual measurements from the sealed qualified CI run. Each operation/viewport is a single sample;these are not FPS measurements or latency guarantees. New Coronation browser checks are pending on the submitted branch head. Your manual checklist remains pending until you perform it.

## Decision

**HOLD default activation.** The existing compact 2K qualification remains valid for its tested scenarios. Wider spatial workloads and a longer mixed road-width history have unresolved budget blockers. The next implementation proposal should target those exact witnesses under the current budgets,without changing this trial's engine,old references or rectangle contender.

[Open the response-time chart](response-times.png) · [Raw measurements](response-times.csv)
