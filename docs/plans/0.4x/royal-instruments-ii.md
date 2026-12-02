# Royal Instruments II — Universal Transform Gizmo

Status: owner authorized, immediate Royal Inspection priority; I1a candidate submitted, qualification pending.

## Intent and constraints

Reference: owner screenshot of a selected irregular object surrounded by corner resize, edge resize and outer rotation controls. Single roots and groups use a common selection gizmo. Preserve Q-drag, Shift multiselection, E exact-effect apply, Escape cancel, configurable snapping, keyboard/numeric controls, accepted-only archive, independent delta validation, deterministic replay, undo/redo and public API routing. Live geometry is unvalidated and must never become accepted until reviewed. No schema migration, no compute-budget increases, no merge/release/deploy. Prefer focused Scout + mounted Native Preview; no Grand tournament without explicit authorization. Do not wait for CI after pushing. Owner may retest each qualified playable.

## Immediate sequence

| Step | Scope | Admission / evidence |
| --- | --- | --- |
| I1a | Four proportional area resize corners and four outer rotation corners; retain legacy upper rotation, true bounds, existing visibility/modes | Deterministic CSS-pixel layout/hits, tiny selections, custom pivots, existing single/group rotate/scale path; actual corner gestures, review/cancel and primary scale commit/history. |
| I1b | Road and network-aware gizmo bounds and eligible rotation handles; junction movement controls; no unsupported resize claims | World pivot matches engine for road centreline and mixed roots, degenerate bounds, stationary and connected-road dependencies. |
| I1c | Translation arrows (X/Y) and configurable combined gizmo visibility; preserve tool-specific modes | Existing translation transaction, axis snap, Q and Shift unchanged; mixed groups, repeated grabs, pending review guard. |
| I2a | Nonuniform scale engine contract and independently verified planar geometry | Explicit axis factors, anchor/pivot semantics, no zero/negative scales, building footprint/port/frontage and parcel holes preserved, reject unsupported cases. Separate local/world axes decision; no pretend UI-only scaling. |
| I2b | Access recovery, authority, deterministic review/replay and public API/manifest for independent scaling | Retain IDs and relationships; verified nearest eligible routes, exact effects, locks and undo/redo/archive; bounded search, no new compute budget. |
| I2c | Four side handles and corner free-resize with proportional modifier | Live sample and reviewed request agree, independent edge width/height, opposite anchor and custom pivot semantics, no flips or invalid previews accepted. |
| I3a | Draggable pivot and double-click reset; transient presentation state | No persistent-world mutation from pivot changes; selected roots and pivot frozen during gestures. |
| I3b | Local/world axes, snapping, numeric feedback, modifier policy, group/spacing choices and dense-selection visibility | Deterministic input, no conflicts with Shift multiselection or Q translation; screen-pixel handle size, predictable cancellation. |
| I4 | Integrated owner inspection and cross-browser regression | Singles/groups, road/junction context, repeated movement/scale/rotation, exact effects, history, accepted archive, 32:9 and desktop; owner usability acceptance. |

After I4: resume connected-road width reconciliation CW-1–4, then movement-induced intersection contract/recovery. Existing Royal Renaissance automated milestones remain qualified; this is an authorized immediate expansion, not a blanket release approval.


## Consolidated qualification gates (owner approved)

I1a qualified at `40ddf0dc9e51fc6edf54a3606865f77877ad85e1` ([Scout](https://github.com/xbwtyz/Mappo/actions/runs/46976981935), [Native Preview](https://github.com/xbwtyz/Mappo/actions/runs/46976981924), [draft routing](https://github.com/xbwtyz/Mappo/actions/runs/46976994226)). I1b+c now submitted as one batch; I2a+b+c will qualify together, I3a+b together, then I4. Internal milestones remain acceptance criteria, not separate CI gates. Five total gates including I1a. I1b+c extends centreline/junction selection bounds and engine-matching pivots, suppresses ineligible road/junction scale handles, adds axis arrows using existing movement gestures and exact public reviews, preserves the current guide toggle and exposes it in compact controls. Root authority suppresses ineligible handles; dependency authority stays with the transaction. Unit network/mixed pivot and capability tests, mounted junction X-axis exact review and history; road rotation gesture uses existing live rotation path (full mounted road gesture evidence remains for I4). Qualification pending. No schema/API/budget change.

I1b+c first qualification: [isolated Scout 46978864557](https://github.com/xbwtyz/Mappo/actions/runs/46978864557) passed 18/18; [draft routing](https://github.com/xbwtyz/Mappo/actions/runs/46978875709) passed. [Native Preview 46978864274](https://github.com/xbwtyz/Mappo/actions/runs/46978864274) failed at the R2 repeated-road-drag cumulative displacement assertion, before new network gesture evidence. Suspected stale fixture camera: compact controls now occupy different screen space, and the old test reused the pre-tool-switch camera and rectangle for both drags. Refresh the actual saved camera and viewport before each drag, compare accumulated expected world displacement at the same strict 0.01 m tolerance, and include useful diagnostic values if still failing. Also sample the new axis-arrow fixture camera after its API preview/cancel. No runtime, solver or permission changes; requalification pending.