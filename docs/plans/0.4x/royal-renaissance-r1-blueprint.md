# Royal Renaissance R1 — editor blueprint

Design specification, not a shipped interface. Prepared from the qualified API 0.33.0 / Schema 12 native editor and [R0 census](../../development/checkpoints/royal-renaissance-r0-census.md), under the [approved Renaissance plan](royal-renaissance.md). Owner directed “confirm that, and then begin R1” and explicitly authorized routine pushes to the correct development branch on 2026-12-01 Pacific. Live GitHub PR #165 confirms that branch is `feature/new-world-native-foundation`; PR remains draft/unmerged. Branch pushes do not authorize merging, publishing a release or deployment.

## Design deliverable

The editor exposes one active tool, the current selection and one proposed edit. Core controls remain near the working map; technical detail is available on demand. R2 implements the complete first road workflow, including essentials from the later inspector/feedback batches. Existing operations remain reachable while their primary interfaces are replaced.

- [Desktop layout](../../designs/royal-renaissance/desktop.svg) — 1440 × 900 illustrative layout.
- [Ultrawide layout](../../designs/royal-renaissance/ultrawide.svg) — 2560 × 720 illustrative 32:9 layout.

Both drawings show a proposed move review, not real geometry, engine output, observed usability or approved effects. Names and effect counts are illustrative. Geometry diagrams must never be used as transaction fixtures. Colors are provisional; layout, hierarchy and behavior are the deliverable for owner review.

## Layout dimensions and responsibilities

All sizes below are CSS pixels and starting design targets, not measured acceptance results.

| Region | Desktop placement and content | Ultrawide adaptation |
| --- | --- | --- |
| Document row | 48 px high: document name, Save/Open, Undo/Redo; Generate split control with adjacent City/Roads-only choice; Workspace menu. | Controls constrained to a centered rail up to 1920 px wide; row background may span viewport. |
| Tool strip | Compact, labeled Select, Move, Rotate, Scale, Vertices, Create and Measure tools; expandable operation subchoices. | Same rail and ordering; no stretching controls to physical screen edges. |
| Tool options | One row of relevant values: for Move, dx/dy, step, axis and Snap disclosure. Inputs have units and visible labels. | Stays directly above working map. Extra horizontal room does not reveal unrelated controls. |
| Map | Uses available viewport below top controls; pan/zoom, hover, selection and guides remain visible. | Full-width map with centered working controls; extra width remains useful map context. |
| Inspector | Right side of control rail, 320 px initial width; collapsible and resizable 280–420 px. Selected object's facts and relevant actions, one primary scroll area. | Anchored to the rail rather than the far screen edge. Pointer events outside panels pass to canvas. |
| Review strip | Bottom of working map: state, concise proposal/effect summary, Details, Cancel and Apply. Exact effects open immediately above it; show all effects, with scrolling if needed. | Aligned with working map and inspector rail; buttons remain near proposal summary. |
| Status | Compact active tool/selection/revision and relevant shortcuts; diagnostics entry. | Keep user-facing status in the same rail; no remote corner required to read a refusal. |
| Workspace panels | Preferences, layers, survey details, diagnostics/recovery, advanced operations and later isolated API playground. | One workspace drawer at a time; opening must not change accepted world. |

Layout behavior: at 1280 × 720 and 1440 × 900, preserve complete Apply/Cancel access and prevent horizontal page scroll. At 2560 × 720 and 3840 × 1080, use the same bounded control rail. At 125%/150% browser zoom, allow tool options to wrap while the map retains usable height; compact lower-priority document commands into a menu. These viewport cases are proposed tests, not evidence of current support.

The inspector and review drawer overlay the full-width map when needed. Fit/focus must account for the unobscured working rectangle inside the rail, not place the selected object under a panel. Reuse camera transformations; a screen-layout offset must never alter world coordinates. Pointer events on panels must not begin canvas gestures. Resize/collapse must preserve selected IDs, review identity and accepted revision; cancel only an active unaccepted pointer gesture, with visible notice. Panel persistence is session-local initially; do not change archive/workspace schema to remember layout in R2.

## Tool and input contract

Every tool has a visible label, active state and short input hint. Tools remain visible when relevant but unavailable, with an accessible reason; do not make disabled HTML buttons the only way to discover that reason. Do not introduce new keybindings that conflict with saved preferences. Existing Q/E/C/X/Y and directional preferences remain authoritative.

| Tool/context | Primary behavior | Scope/limits |
| --- | --- | --- |
| Select | Click selects; empty click clears when idle; ordinary drag pans. Shift click toggles; Shift drag adds contained objects. Q+drag on current selection temporarily moves. | Preserve overlap cycling, kind/origin filters and layer picking. Selection is not an edit. |
| Move | Explicit tool permits left drag on current selection; Q+drag remains available from Select. Click a different object selects without moving it in that click. Empty drag pans. | This is the deliberate discoverability improvement over modifier-only movement. Same movement request, authority and review pipeline. |
| Rotate | Numeric angle and existing eligible area handles; units degrees. | Numeric supported road/network rotation remains accessible. Current handle helper supports parcel/building areas only; do not promise road handles in R2/R3 without a separately bounded presentation task. |
| Scale | Numeric factor and existing eligible area handles; pivot control. | Parcel/building resize, group scale and spacing only as currently supported. Road scaling disabled with reason. |
| Vertices | Points, edges and insert submodes; pointer and indexed controls, insert/delete where eligible. | Keep fixed path endpoints distinguishable; fresh geometry reference. Shift in point mode selects points, not whole objects. |
| Create | Choose road, junction or land; contextual map/numeric inputs. | Use only current creation operations; keep numeric route until each map interaction has qualified. |
| Topology | Selected road/junction context actions: split, merge, crossing, weld. Weld explicitly chooses source then destination. | No automatic intersection on movement, no implicit weld and no broader topology admission. |
| Measure | Existing distance/path/angle/area survey with finish/back/clear. | Non-mutating; visibly separate survey points from editable vertices. |

Q is a temporary tool override only from Select/Move, not an override during vertex, frontage, weld or creation targeting. Middle drag always pans. Wheel zoom stays pointer anchored. Releasing Q, losing focus or pointer capture cannot leave movement armed. E applies a reviewed edit; it does not finish road creation or measurement. Shift remains multi-selection rather than the movement modifier. Existing supported group commands remain reachable during R2–R6 through advanced controls.

## Edit state model

Tool state and edit state are separate. UI state stores IDs/references and presentation data, never a second authoritative world. At most one current public review per accepted world.

| State | Visible indication | Apply | Allowed next steps |
| --- | --- | --- | --- |
| Accepted / idle | Accepted geometry; active tool and selection | Disabled | Select, choose tool, navigate, begin gesture or edit numeric values. |
| Entering values | “Values changed — preview required”; accepted geometry | Disabled | Preview, restore/reset fields, or switch tool without an accepted-world change. |
| Live gesture | Dashed amber proposal and explicit “Unvalidated”; accepted position shown only as a subtle origin marker where helpful | Disabled | Continue gesture, release to request review, Escape/blur/capture loss to cancel. |
| Reviewing | Existing synchronous API is executing; no claim of progress percentage or responsiveness while main thread is blocked | Disabled | Completion yields current review or refusal. Do not add async infrastructure to animate this state. |
| Valid review | Solid teal proposal plus “Ready to apply”; exact effects and pending marker | Enabled for current review | Apply, Cancel, navigate, inspect diagnostics; refine same translation as below. |
| Refused | Plain-language reason and affected records; accepted geometry remains authoritative | Disabled unless an explicitly identified earlier review is freshly restored | Adjust supported inputs, focus affected objects, inspect details, or cancel. |
| Applying | Current exact effects submitted to existing facade | Disabled | Receipt determines accepted revision or refusal. No UI-only acceptance. |
| Applied / canceled | Actual outcome with revision; transient proposal removed | Disabled | Continue editing from current accepted geometry with retained valid selection. |

World-state colors are supplemented by text and line styles. Teal means a reviewed proposal, not an accepted commit. A refusal overlay must label accepted locations versus attempted geometry correctly. Rendered guidance cannot itself authorize Apply.

### Review transitions and refinement

1. During a valid review, another object selection, another edit tool, deletion, generation/import and history command do not silently discard the proposal. Keep the review and show “Apply or cancel this edit first.” No confirmation dialog is needed for ordinary movement. Allow navigation, diagnostic focus, effects expansion and Save of the accepted world.
2. Same-selection translation refinement remains available through drag, numeric displacement and nudges. Displacements are cumulative relative to the accepted revision, matching existing behavior; they are not repeatedly added to a speculative world.
3. Starting refinement disables Apply. Request a fresh review on release/Preview, invalidating the earlier token. A successful new review replaces proposal and exact effect list. Canceling an unaccepted refinement returns to accepted state rather than leaving an old hidden review.
4. Preserve the existing failed-refinement behavior: when qualified code freshly reviews and restores the previous valid intent, label “Latest adjustment refused; previous preview restored.” The restored effects and geometry must match that fresh review. Apply now approves the visibly restored proposal, never the refused destination. If restoration fails, leave Apply disabled and show accepted state/refusal.
5. Same-target numeric changes invalidate a current review immediately and require Preview; show accepted geometry until reviewed. Do not keep enabled Apply associated with changed values. Translation nudges request a replacement review directly. A cumulative zero displacement cancels translation preview and returns to accepted state with a visible message.
6. Repeated accepted movement always starts from current accepted geometry. Review Apply must use the retained opaque review ID and exact ordered effects, never fabricate or silently renew consent tokens.
7. Trusted same-page API calls retain their documented behavior, including replacing an earlier review. Presentation must synchronize with their actual result. UI transition guards do not silently impose a breaking public API rule. Revision/session events invalidate UI targeting/references and outdated deferred painting.

### Escape, focus and keyboard

| Context | Escape result |
| --- | --- |
| Context menu open | Close only menu and return focus to invoking canvas/control; preserve review. |
| Live gesture/refinement | Cancel unaccepted gesture and proposal; retain accepted world, selection and active tool. |
| Valid review or refusal | Cancel review/clear refusal through current lifecycle; retain selection and active tool. |
| Weld/frontage/create targeting | Exit targeting without world change; retain source selection where it still exists. |
| Vertex/measurement mode, no proposal | Exit that mode to Select; clear transient guides per existing behavior. |
| Idle Select, multiple objects | Clear selection, matching existing multi-selection Escape behavior. |
| Editable field, no proposal | Restore that field's value from current tool draft baseline; do not blur/focus the map automatically. |

When text input/contenteditable owns focus, WASD, arrow keys, Delete, E and ordinary undo belong to editing text. Escape can cancel a live/reviewed map proposal according to the explicit priority above, then returns focus to its originating control or map. Check reserved accelerators before introducing any new shortcut. Tab order follows document controls → tools/options → canvas → inspector → review actions; panel hide/collapse moves focus to its invoker. Canvas has a visible focus ring; status/refusal uses polite announcements without speaking pointer coordinates every frame.

Context menu behavior: right-click selected object retains group; right-click unselected object selects it only while idle; empty-map menu has navigation/create actions and no invented object target. During review, no target replacement; only navigation/review-safe commands. Clamp menu to visible viewport, dismiss outside/ Escape, preserve browser menu outside canvas. Arrow/Home/End and Enter/Space navigation must be supported when menu roles are used. Pointer location can seed a creation proposal, never a committed edit. Refusal/availability explanations must remain keyboard accessible.

## Shared commands and contextual inspector

A small shared presentation descriptor supplies command ID, label, applicable selection/tool context, unavailable reason, review-state compatibility and execution callback. Begin with the R2 move/review/history commands and grow it at R4; do not build a speculative plugin registry. Existing public API capability inventory is the source for operation support; native validation remains authoritative. Basic selection/type checks can hide irrelevant controls, but do not predict geometry success by running a competing validator.

| Selection | Inspector essentials | Related actions |
| --- | --- | --- |
| None | Short instruction and generation mode; no empty transformation forms | Generate, create, fit, workspace. |
| Road | Readable identity, width, endpoints, interior-point count, protections; full ID in details | Move/Rotate; width/vertices; split/retire; supported crossing commands. |
| Junction | Position, incident roads and protections | Move; explicit weld; compatible merge/retire attempts. |
| Building | Position/orientation, footprint, functional entrance and access status | Move/Rotate/Scale, vertices, choose frontage, copy/mirror, protections/retire. |
| Parcel | Bounds/footprint, authored status, relations/protections | Move/Rotate/Scale, vertices, land shape/split, copy/mirror, retire. |
| Multiple | Count by kind; common eligible fields and group availability reasons | Existing group movement/rotation, area scale/spacing, formation, copies subject to current limits. |
| Region/settlement/access path | Read-only facts and supported related/protection/vertex actions only | Never imply unsupported root transforms. |

Review inspector adds a concise companion-change summary and the complete exact effect list with role/action/kind/ID. Long IDs may truncate visually with an accessible full value. No new entity names or labels are persisted merely for presentation. Destructive recovery options remain explicit and do not persist as ordinary preferences; choosing Move is not permission to clear buildings.

## R2 implementation boundary

| Work item | Concrete responsibility | Verification |
| --- | --- | --- |
| Shell/template | Replace permanent-control wall with document/tools/options/inspector/review regions; preserve all control IDs during first migration where practical. | DOM reachability, panel resize/collapse, offline deterministic bundle. |
| Presentation module | Proposed `src/native/preview-workbench.js`: compose/update shell and panels from current selection/review state; no world mutation. | Mount with current host; stale/hidden control and focus cases. |
| Tool state | Proposed `src/native/preview-tools.js`: current tool, minimal command availability and UI transition guard. Existing gesture/validation code remains authoritative. | Select/Move, review guard, Escape and field focus; no generic framework. |
| Mount integration | Wire existing `preview-app.js` paths to new presentation. Reuse live renderer, picking, preferences, facade and host. | Real pointer/keyboard move/repeat/refusal/cancel/Apply/Undo; compare accepted state through facade. |
| Advanced reachability | Named advanced panel retains unconverted controls; do not duplicate DOM IDs or listeners. | Inventory reconciliation confirms no missing operations. |
| Camera/focus | Fit into unobscured map region and keep visible selection/focus. | Desktop/32:9 coordinates, fit after panel change, no world-coordinate change. |

This R1 pass does not create these runtime modules. R2 may refine boundaries while preserving behavior; do not replace current engine, renderer, host or public contract. Render-only dependencies must remain compatible with the standalone bundler's isolated native import rules.

## Acceptance and review status

R1 deliverables: concrete desktop/ultrawide drawings; active tool taxonomy and kind limits; current/preview/refused distinction; specified review/refinement/Escape/text-focus rules; shared command and inspector responsibilities; bounded R2 implementation and verification scope. Document links, SVG validity and source-boundary consistency can be checked now. Actual mounted implementation, runtime usability and owner visual/hands-on acceptance remain pending.

R2 must execute U01/U02/U03/U07/U08 plus accepted archive export and layout/focus checks from R0 in Firefox and Chromium. Extend existing Native Preview assertions; preserve previous engine/API tests and exact consent/history coverage. Documentation-only R1 uses existing docs CI; no full tournament or new playable behavior is claimed. Keep the qualified A3 artifact available until R2 supplies its qualified replacement.

For owner review, the two deliberate UX choices are explicit Move-tool dragging alongside Q, and preserving a pending proposal until Apply/Cancel before switching edit target/tool. These choices are visible here rather than hidden in implementation. The specification is ready for review; owner acceptance is not claimed. Next implementation milestone is R2 under the approved campaign after that design review.


## Provisional owner acceptance

Owner accepted this layout as usable for now and expects later upgrades. This satisfies design review for beginning R2; it does not freeze visual styling or claim implementation/hands-on acceptance. Keep presentation modules replaceable and existing authority/contracts intact.
