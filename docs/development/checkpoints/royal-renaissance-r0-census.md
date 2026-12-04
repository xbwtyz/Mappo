# Royal Renaissance R0 — capability census

Source baseline: `2eec578c9bb9a2b8dcfa134e2f5e48b90afb5739` / API 0.33.0 / Schema 12. Source inspection completed 2026-12-01 Pacific. [Approved revised plan](../../plans/0.4x/royal-renaissance.md).

## Scope and evidence

Bounded audit of native standalone markup, mounted orchestration, supporting interaction modules, public facade, API manifest/reference and existing mounted browser qualification. This is a source-level census with qualified baseline evidence, not a new hands-on usability trial. No Renaissance runtime change or measured user completion time is claimed.

Found **153 uniquely identified form/button controls**, **20 public methods**, **34 operation variants (33 unique operation names; policy has rule and lock variants)** and **46 advertised capabilities**. Controls include the six existing context-menu buttons. Counts describe the source inventory, not simultaneously visible or enabled controls. Non-control output regions are preserved through their workflow: hover, selection facts, tool hints, preview/effects, diagnostics, history, identity/revision, report and measurement results.

## Five priority workflows and source findings

| Priority workflow | Observed source condition | Renaissance response |
| --- | --- | --- |
| Generate a road test and start editing | Generation lives in a wrapping header; roads-only checkbox changes button text. Road/junction controls also compete for space. | Keep mode adjacent to Generate; move editing into tool/selection context. R2 must start with roads-only generation. |
| Select, move, review and move again | Working Q-drag, keyboard nudge, review refinement and history already exist. Move fields and review controls are separated by many unrelated sections. | Complete R2 workflow with nearby current tool, state, full effects and Apply/Cancel. Preserve repeated movement behavior. |
| Discover supported road/junction edits | Road operations mix coordinate fields, endpoint dropdowns, raw interior-point textarea and global header weld action. Availability is set across selection/render/input paths. | Contextual tools and inspector; shared command availability; numeric access remains. No new topology. |
| Understand a refusal and recover | Structured diagnostics and focus-involved-records already exist; technical status, cache facts and full effects compete with editing information. Failed translation refinement can restore a previous valid review. | Short visible reason and affected objects; expand detail; make restored review explicit so the failed destination cannot appear accepted. |
| Inspect/change a property without losing context | One fixed 310 px inspector contains transforms, replication, formation, vertices, frontage, roads, land, authority and diagnostics. Main orchestration is 1192 lines. | Contextual composition and bounded extraction. Preserve advanced access until each replacement is verified. |

Additional concrete findings: map CSS suppresses the canvas focus outline; restore a visible keyboard focus treatment. Existing context menu offers focus/copy/duplicate/related/clear/fit and derives availability from other buttons, then dispatches synthetic clicks; expand by reusing explicit command dispatch, not by maintaining another list of policies. Saved selection groups are session-local and clear on session change; do not promise archive persistence. Preferences save explicitly to local storage and exclude edit authority. API validation is synchronous; async validation infrastructure is not an admission requirement. The isolated API playground is approved but absent, so R8b is a new bounded implementation.

## Current interaction inventory

| Interaction | Current path | Preservation/acceptance |
| --- | --- | --- |
| Click/hover/overlap cycling | `selectAt`, `queueHover`, `selectionHits`; C default | Stable identity; current visible geometry; overlap cycling and filters retained. |
| Pan/zoom/focus | Canvas pointer/wheel; fit/zoom controls; administration focus | Navigation while reviewing; hidden-layer behavior and world coordinates retained. |
| Movement | Q+drag; configurable WASD/arrows; numeric dx/dy | Live unvalidated rendering; public review on release; repeat move from current accepted pose. |
| Multi-selection | Shift click and contained box; filter, select-all/invert/related | Preserve existing functionality during earlier shell work; consolidate at R7. |
| Rotate/scale | Area handles, numeric angle/factor, pivot and snap inputs | Existing supported target kinds only; arbitrary supported orientation, not universal success. |
| Vertices/frontage | Point/edge/insert modes, indexed controls, frontage pick | Fresh session/revision references; fixed path endpoints clearly distinguished from editable interior points. |
| Weld targeting | Arm selected source, click destination; Escape | Source/destination identity, exact retirement and rewire effects, E/Apply, surviving destination selected. |
| Context menu | Six map-local actions, pointer dismissal and Escape | Object-aware commands, keyboard reachability, focus return; keep native menu outside map. |
| Apply/cancel/history | Current review token and exact effects via facade | No silent application; stale tokens fail; no double-apply after committed presentation fault. |
| Survey/layers/groups | Dedicated existing helper modules | Survey non-mutating; hidden layers excluded from picking; groups retain session-local behavior. |
| Field focus/blur/capture loss | `editable` guard and blur/visibility/pointer handlers | No movement/apply theft during text entry; modifier released and unaccepted gesture canceled. |
| Archive/generation/recovery | Public generate/import/export; explicit replacement; local recovery slot | Accepted state only, new session invalidation, no old-schema migration or silent world loss. |

## Source responsibility map

| Source | Responsibility / reuse |
| --- | --- |
| `scripts/development/native-standalone.mjs` | HTML/CSS and deterministic offline bundle; replace composition incrementally. |
| `src/native/preview-app.js` | Mounting, input routing, review orchestration and control synchronization; extract bounded presentation/input responsibilities. |
| `src/native/preview-renderer.js`, `preview-inspection.js` | Rendering/camera/picking/inspection; preserve canonical geometry and selection semantics. |
| `src/native/preview-handles.js`, `preview-live.js`, `preview-vertices.js`, `preview-frontage.js`, `preview-snap.js` | Existing handles, unvalidated feedback and geometry interaction. |
| `src/native/preview-administration.js`, `preview-survey.js`, `preview-preferences.js` | Existing groups/layers/selection, read-only measurement and settings. |
| `src/native/preview-diagnostics.js`, `preview-intelligence.js`, `preview-failure.js` | Structured overlays, reports/recovery and presentation-fault handling. |
| `src/native/public-api.js`, `preview-host.js` | Public contract and transaction host; preserve accepted-world boundary. |
| `scripts/development/native-browser-qa.mjs` | Existing actual mounted Chromium/Firefox interaction coverage; extend without removing behavioral assertions. |
| `tests/native-preview*.test.js`, `tests/native-public-api.test.js` | Existing detached/render/API regression; mounted coverage remains separately necessary. |

## Complete mounted control inventory

These are replacement destinations, not claims that replacement UI already exists. Existing advanced controls remain reachable until migrated. Batch assignments describe primary presentation work, not temporary feature removal.

| Control ID | Element | Replacement home | Batch |
| --- | --- | --- | --- |
| `nw-name` | input | Generation menu beside Generate; City / Roads-only | R2 |
| `nw-seed` | input | Generation menu beside Generate; City / Roads-only | R2 |
| `nw-preset` | select | Generation menu beside Generate; City / Roads-only | R2 |
| `nw-playground` | input | Generation menu beside Generate; City / Roads-only | R2 |
| `nw-generate` | button | Generation menu beside Generate; City / Roads-only | R2 |
| `nw-fit` | button | Canvas navigation | R2 |
| `nw-junction-weld` | button | Junction/topology context tools | R6 |
| `nw-zoom-out` | button | Canvas navigation | R2 |
| `nw-zoom-in` | button | Canvas navigation | R2 |
| `nw-undo` | button | Document/history bar | R2 |
| `nw-redo` | button | Document/history bar | R2 |
| `nw-save` | button | Document/history bar | R2 |
| `nw-open` | input | Document/history bar | R2 |
| `nw-context-focus` | button | Existing context menu, expanded from shared commands | R4 |
| `nw-context-copy` | button | Existing context menu, expanded from shared commands | R4 |
| `nw-context-duplicate` | button | Existing context menu, expanded from shared commands | R4 |
| `nw-context-related` | button | Existing context menu, expanded from shared commands | R4 |
| `nw-context-clear` | button | Existing context menu, expanded from shared commands | R4 |
| `nw-context-fit` | button | Existing context menu, expanded from shared commands | R4 |
| `nw-kind` | select | Selection/inspection; advanced filters fold away | R2 essentials; R7/R8 complete |
| `nw-entity` | select | Selection/inspection; advanced filters fold away | R2 essentials; R7/R8 complete |
| `nw-clear` | button | Selection/inspection; advanced filters fold away | R2 essentials; R7/R8 complete |
| `nw-origin-filter` | select | Selection/inspection; advanced filters fold away | R2 essentials; R7/R8 complete |
| `nw-select-all` | button | Selection/inspection; advanced filters fold away | R2 essentials; R7/R8 complete |
| `nw-select-invert` | button | Selection/inspection; advanced filters fold away | R2 essentials; R7/R8 complete |
| `nw-select-related` | button | Selection/inspection; advanced filters fold away | R2 essentials; R7/R8 complete |
| `nw-focus-selection` | button | Selection/inspection; advanced filters fold away | R2 essentials; R7/R8 complete |
| `nw-group-name` | input | Selection groups; session-scoped semantics preserved | R7 |
| `nw-group-save` | button | Selection groups; session-scoped semantics preserved | R7 |
| `nw-saved-groups` | select | Selection groups; session-scoped semantics preserved | R7 |
| `nw-group-recall` | button | Selection groups; session-scoped semantics preserved | R7 |
| `nw-group-delete` | button | Selection groups; session-scoped semantics preserved | R7 |
| `nw-layer-settlement` | input | Layers panel | R8a |
| `nw-layer-region` | input | Layers panel | R8a |
| `nw-layer-parcel` | input | Layers panel | R8a |
| `nw-layer-building` | input | Layers panel | R8a |
| `nw-layer-road` | input | Layers panel | R8a |
| `nw-layer-accessPath` | input | Layers panel | R8a |
| `nw-layer-junction` | input | Layers panel | R8a |
| `nw-layers-all` | button | Layers panel | R8a |
| `nw-survey-mode` | select | Measure tool and its contextual panel | R8a |
| `nw-survey-snap` | input | Measure tool and its contextual panel | R8a |
| `nw-survey-finish` | button | Measure tool and its contextual panel | R8a |
| `nw-survey-back` | button | Measure tool and its contextual panel | R8a |
| `nw-survey-clear` | button | Measure tool and its contextual panel | R8a |
| `nw-survey-selection` | button | Measure tool and its contextual panel | R8a |
| `nw-pref-move` | input | Preferences panel; existing saved bindings preserved throughout | R8a organization |
| `nw-pref-apply` | input | Preferences panel; existing saved bindings preserved throughout | R8a organization |
| `nw-pref-cycle` | input | Preferences panel; existing saved bindings preserved throughout | R8a organization |
| `nw-pref-axisX` | input | Preferences panel; existing saved bindings preserved throughout | R8a organization |
| `nw-pref-axisY` | input | Preferences panel; existing saved bindings preserved throughout | R8a organization |
| `nw-pref-up` | input | Preferences panel; existing saved bindings preserved throughout | R8a organization |
| `nw-pref-down` | input | Preferences panel; existing saved bindings preserved throughout | R8a organization |
| `nw-pref-left` | input | Preferences panel; existing saved bindings preserved throughout | R8a organization |
| `nw-pref-right` | input | Preferences panel; existing saved bindings preserved throughout | R8a organization |
| `nw-pref-save` | button | Preferences panel; existing saved bindings preserved throughout | R8a organization |
| `nw-pref-reset` | button | Preferences panel; existing saved bindings preserved throughout | R8a organization |
| `nw-nudge-step` | input | Move tool/context strip; snap details expandable | R2 essentials; R3 complete |
| `nw-drag-axis` | select | Move tool/context strip; snap details expandable | R2 essentials; R3 complete |
| `nw-live-snap` | input | Move tool/context strip; snap details expandable | R2 essentials; R3 complete |
| `nw-grid-step` | input | Move tool/context strip; snap details expandable | R2 essentials; R3 complete |
| `nw-geometry-snap` | select | Move tool/context strip; snap details expandable | R2 essentials; R3 complete |
| `nw-snap-radius` | input | Move tool/context strip; snap details expandable | R2 essentials; R3 complete |
| `nw-snap-pixel-cap` | input | Move tool/context strip; snap details expandable | R2 essentials; R3 complete |
| `nw-dx` | input | Move tool/context strip; snap details expandable | R2 essentials; R3 complete |
| `nw-dy` | input | Move tool/context strip; snap details expandable | R2 essentials; R3 complete |
| `nw-unified` | input | Move tool advanced recovery; explicit per-edit authority | R3 |
| `nw-adaptive` | input | Move tool advanced recovery; explicit per-edit authority | R3 |
| `nw-reconstruct` | input | Move tool advanced recovery; explicit per-edit authority | R3 |
| `nw-access-repair` | input | Move tool advanced recovery; explicit per-edit authority | R3 |
| `nw-preview` | button | Move tool/context strip; snap details expandable | R2 essentials; R3 complete |
| `nw-retire` | button | Selected object actions; reviewed deletion | R4 |
| `nw-angle-snap` | select | Rotate tool and advanced options | R3 |
| `nw-angle-step` | input | Rotate tool and advanced options | R3 |
| `nw-angle-tolerance` | input | Rotate tool and advanced options | R3 |
| `nw-angle` | input | Rotate tool and advanced options | R3 |
| `nw-rotation-clearance` | input | Rotate tool and advanced options | R3 |
| `nw-rotate` | button | Rotate tool and advanced options | R3 |
| `nw-transform-guides` | input | Transform tools; eligible areas and pivots | R3 |
| `nw-pivot-mode` | select | Transform tools; eligible areas and pivots | R3 |
| `nw-pivot-x` | input | Transform tools; eligible areas and pivots | R3 |
| `nw-pivot-y` | input | Transform tools; eligible areas and pivots | R3 |
| `nw-scale-factor` | input | Transform tools; eligible areas and pivots | R3 |
| `nw-resize` | button | Transform tools; eligible areas and pivots | R3 |
| `nw-group-scale` | button | Group transform contextual controls | R7 |
| `nw-spacing-scale` | button | Group transform contextual controls | R7 |
| `nw-copy-dx` | input | Object/group copy and mirror actions; preserve current limits | R4 access; R7 complete |
| `nw-copy-dy` | input | Object/group copy and mirror actions; preserve current limits | R4 access; R7 complete |
| `nw-copy-mode` | select | Object/group copy and mirror actions; preserve current limits | R4 access; R7 complete |
| `nw-copy` | button | Object/group copy and mirror actions; preserve current limits | R4 access; R7 complete |
| `nw-paste` | button | Object/group copy and mirror actions; preserve current limits | R4 access; R7 complete |
| `nw-duplicate` | button | Object/group copy and mirror actions; preserve current limits | R4 access; R7 complete |
| `nw-mirror-x` | button | Object/group copy and mirror actions; preserve current limits | R4 access; R7 complete |
| `nw-mirror-y` | button | Object/group copy and mirror actions; preserve current limits | R4 access; R7 complete |
| `nw-formation-mode` | select | Group arrange panel | R7 |
| `nw-formation-preview` | button | Group arrange panel | R7 |
| `nw-vertex-mode` | select | Vertices tool; indexed and pointer controls | R5 |
| `nw-vertex-index` | select | Vertices tool; indexed and pointer controls | R5 |
| `nw-vertex-dx` | input | Vertices tool; indexed and pointer controls | R5 |
| `nw-vertex-dy` | input | Vertices tool; indexed and pointer controls | R5 |
| `nw-vertex-fraction` | input | Vertices tool; indexed and pointer controls | R5 |
| `nw-vertex-replacement` | input | Vertices tool; indexed and pointer controls | R5 |
| `nw-vertex-move` | button | Vertices tool; indexed and pointer controls | R5 |
| `nw-vertex-insert` | button | Vertices tool; indexed and pointer controls | R5 |
| `nw-vertex-delete` | button | Vertices tool; indexed and pointer controls | R5 |
| `nw-frontage-pick` | input | Building inspector / choose entrance face tool | R8a parity; earlier if contextual integration permits |
| `nw-frontage-edge` | select | Building inspector / choose entrance face tool | R8a parity; earlier if contextual integration permits |
| `nw-frontage-preview` | button | Building inspector / choose entrance face tool | R8a parity; earlier if contextual integration permits |
| `nw-junction-x` | input | Road creation/geometry tools and selected-road inspector | R5 |
| `nw-junction-y` | input | Road creation/geometry tools and selected-road inspector | R5 |
| `nw-junction-create` | button | Road creation/geometry tools and selected-road inspector | R5 |
| `nw-junction-retire` | button | Junction/topology context tools | R6 |
| `nw-road-merge` | button | Junction/topology context tools | R6 |
| `nw-road-start` | select | Road creation/geometry tools and selected-road inspector | R5 |
| `nw-road-end` | select | Road creation/geometry tools and selected-road inspector | R5 |
| `nw-road-width` | input | Road creation/geometry tools and selected-road inspector | R5 |
| `nw-road-create` | button | Road creation/geometry tools and selected-road inspector | R5 |
| `nw-road-crossroads` | button | Junction/topology context tools | R6 |
| `nw-road-retire` | button | Road creation/geometry tools and selected-road inspector | R5 |
| `nw-road-split-distance` | input | Junction/topology context tools | R6 |
| `nw-road-split` | button | Junction/topology context tools | R6 |
| `nw-road-interior` | textarea | Road creation/geometry tools and selected-road inspector | R5 |
| `nw-road-reshape` | button | Road creation/geometry tools and selected-road inspector | R5 |
| `nw-road-edit-width` | input | Road creation/geometry tools and selected-road inspector | R5 |
| `nw-road-width-preview` | button | Road creation/geometry tools and selected-road inspector | R5 |
| `nw-land-operation` | select | Land creation and selected-parcel shape tools | R8a parity |
| `nw-land-load` | button | Land creation and selected-parcel shape tools | R8a parity |
| `nw-land-minx` | input | Land creation and selected-parcel shape tools | R8a parity |
| `nw-land-miny` | input | Land creation and selected-parcel shape tools | R8a parity |
| `nw-land-maxx` | input | Land creation and selected-parcel shape tools | R8a parity |
| `nw-land-maxy` | input | Land creation and selected-parcel shape tools | R8a parity |
| `nw-land-axis` | select | Land creation and selected-parcel shape tools | R8a parity |
| `nw-land-cut` | input | Land creation and selected-parcel shape tools | R8a parity |
| `nw-land-preview` | button | Land creation and selected-parcel shape tools | R8a parity |
| `nw-cancel` | button | Persistent edit review strip with effects disclosure | R2 |
| `nw-diagnostic-focus` | button | Refusal summary / focus affected records | R2 essentials |
| `nw-apply` | button | Persistent edit review strip with effects disclosure | R2 |
| `nw-policy-target` | select | Selected object/relationship protections panel | R8a parity |
| `nw-policy-actor` | select | Selected object/relationship protections panel | R8a parity |
| `nw-policy-action` | select | Selected object/relationship protections panel | R8a parity |
| `nw-policy-decision` | select | Selected object/relationship protections panel | R8a parity |
| `nw-policy-rule` | button | Selected object/relationship protections panel | R8a parity |
| `nw-policy-aspect` | select | Selected object/relationship protections panel | R8a parity |
| `nw-policy-enabled` | input | Selected object/relationship protections panel | R8a parity |
| `nw-policy-lock` | button | Selected object/relationship protections panel | R8a parity |
| `nw-journal-preview` | button | Diagnostics and local recovery workspace panels | R8a |
| `nw-journal-clear` | button | Diagnostics and local recovery workspace panels | R8a |
| `nw-report-world` | input | Diagnostics and local recovery workspace panels | R8a |
| `nw-report-download` | button | Diagnostics and local recovery workspace panels | R8a |
| `nw-recovery-enable` | input | Diagnostics and local recovery workspace panels | R8a |
| `nw-recovery-consent` | input | Diagnostics and local recovery workspace panels | R8a |
| `nw-recovery-restore` | button | Diagnostics and local recovery workspace panels | R8a |
| `nw-recovery-clear` | button | Diagnostics and local recovery workspace panels | R8a |

## Complete public method inventory

| Method | Presentation/integration home | Batch |
| --- | --- | --- |
| `world.generate` | Generation controls; reset exposed explicitly in API playground | R2/R8b |
| `world.reset` | Generation controls; reset exposed explicitly in API playground | R2/R8b |
| `world.exportArchive` | Document Save/Open; explicit replacement | R2 |
| `world.importArchive` | Document Save/Open; explicit replacement | R2 |
| `world.getSnapshot` | Inspector/selection reads and API playground; no individual button required | R2/R8b |
| `world.getVertexSnapshot` | Inspector/selection reads and API playground; no individual button required | R2/R8b |
| `world.getEntities` | Inspector/selection reads and API playground; no individual button required | R2/R8b |
| `world.getEntity` | Inspector/selection reads and API playground; no individual button required | R2/R8b |
| `edit.vertexReference` | Inspector/selection reads and API playground; no individual button required | R2/R8b |
| `edit.lastFault` | Refusal/diagnostic panel and API playground | R2 essentials/R8 |
| `edit.diagnosticJournal` | Refusal/diagnostic panel and API playground | R2 essentials/R8 |
| `edit.clearDiagnosticJournal` | Refusal/diagnostic panel and API playground | R2 essentials/R8 |
| `edit.preview` | Tool proposal and persistent review controls | R2 |
| `edit.apply` | Tool proposal and persistent review controls | R2 |
| `edit.cancel` | Tool proposal and persistent review controls | R2 |
| `edit.history` | History bar and status | R2 |
| `edit.lastAttempt` | Refusal/diagnostic panel and API playground | R2 essentials/R8 |
| `edit.undo` | History bar and status | R2 |
| `edit.redo` | History bar and status | R2 |
| `events.on` | Presentation notifications and playground examples; no event authority | R8b |

## Complete operation variant inventory

All edit requests use `edit.preview`, current review, explicit effects and `edit.apply` or `edit.cancel`. Public contract limitations remain in [API reference](../../api/0.33.0/reference.md).

| Operation variant | Canonical required fields | Replacement entry point | Batch |
| --- | --- | --- | --- |
| `translate` | operation, targetId, dx, dy | Move tool; advanced movement modes remain explicit | R2/R3 |
| `translate-direct` | operation, targetId, dx, dy | Move tool; advanced movement modes remain explicit | R2/R3 |
| `translate-access` | operation, targetId, dx, dy | Move tool; advanced movement modes remain explicit | R2/R3 |
| `translate-adaptive` | operation, targetId, dx, dy | Move tool; advanced movement modes remain explicit | R2/R3 |
| `group-translate` | operation, targetIds, dx, dy | Selection/group commands; existing kind/count limits | R7; R4 context access |
| `rotate` | operation, targetIds, angleDegrees | Rotate/scale contextual controls; kinds and modes limited by contract | R3/R7 |
| `scale` | operation, mode, targetIds, factor | Rotate/scale contextual controls; kinds and modes limited by contract | R3/R7 |
| `formation` | operation, mode, targetIds | Selection/group commands; existing kind/count limits | R7; R4 context access |
| `replicate` | operation, mode, targetIds, dx, dy | Selection/group commands; existing kind/count limits | R7; R4 context access |
| `frontage` | operation, targetId, polygonIndex, edgeIndex + current geometry reference | Building entrance-side tool | R8a |
| `land-create` | operation, minX, minY, maxX, maxY | Land/object commands; retirement always reviewed | R8a/R4 |
| `land-reshape` | operation, targetId, minX, minY, maxX, maxY | Land/object commands; retirement always reviewed | R8a/R4 |
| `land-split` | operation, targetId, axis, cut | Land/object commands; retirement always reviewed | R8a/R4 |
| `retire` | operation, targetId | Land/object commands; retirement always reviewed | R8a/R4 |
| `junction-create` | operation, x, y | Road tools | R5 |
| `junction-retire` | operation, targetId | Junction/topology tools; qualified subset only | R6 |
| `road-create` | operation, startId, endId, width | Road tools | R5 |
| `road-retire` | operation, targetId | Road tools | R5 |
| `road-split` | operation, targetId, distance | Junction/topology tools; qualified subset only | R6 |
| `policy (rule)` | operation, targetId, kind, actor, action, decision | Object/relationship protection editor | R8a |
| `policy (lock)` | operation, targetId, kind, aspect, enabled | Object/relationship protection editor | R8a |
| `vertex-move` | operation, vertices, dx, dy + current geometry reference | Vertices tool; fresh reference, supported polygon/path controls | R5 |
| `vertex-delete` | operation, vertices + current geometry reference | Vertices tool; fresh reference, supported polygon/path controls | R5 |
| `vertex-insert` | operation, edge, fraction + current geometry reference | Vertices tool; fresh reference, supported polygon/path controls | R5 |
| `edge-move` | operation, edge, dx, dy + current geometry reference | Vertices tool; fresh reference, supported polygon/path controls | R5 |
| `vertex-frontage` | operation, edit + current geometry reference | Vertices tool; fresh reference, supported polygon/path controls | R5 |
| `path-point-move` | operation, targetId, pointIndices, dx, dy + current geometry reference | Vertices tool; fresh reference, supported polygon/path controls | R5 |
| `path-point-delete` | operation, targetId, pointIndices + current geometry reference | Vertices tool; fresh reference, supported polygon/path controls | R5 |
| `path-point-insert` | operation, targetId, segmentIndex, fraction + current geometry reference | Vertices tool; fresh reference, supported polygon/path controls | R5 |
| `road-create-crossroads` | operation, startId, endId, width, targetId | Junction/topology tools; qualified subset only | R6 |
| `road-merge` | operation, targetId | Junction/topology tools; qualified subset only | R6 |
| `road-reshape` | operation, targetId, interior | Road tools | R5 |
| `road-width` | operation, targetId, width | Road tools | R5 |
| `junction-weld` | operation, sourceId, targetId | Junction/topology tools; qualified subset only | R6 |

## Capability coverage

Capabilities are advertised contracts, not guarantees that arbitrary requests succeed. Preserve exact names and contract tests; all 46 are assigned below.

| Capability | Destination |
| --- | --- |
| `world.read` | Generation/archive/inspection and isolated API playground |
| `world.generate` | Generation/archive/inspection and isolated API playground |
| `world.reset` | Generation/archive/inspection and isolated API playground |
| `world.archiveExport` | Generation/archive/inspection and isolated API playground |
| `world.archiveImport` | Generation/archive/inspection and isolated API playground |
| `world.archiveWorkspace` | Generation/archive/inspection and isolated API playground |
| `world.initialGenerate` | Generation/archive/inspection and isolated API playground |
| `edit.land` | Existing object/group transform, land and replication commands; public request contract unchanged |
| `edit.retire` | Existing object/group transform, land and replication commands; public request contract unchanged |
| `edit.policy` | Object/relationship protections |
| `edit.translationModes` | Existing object/group transform, land and replication commands; public request contract unchanged |
| `edit.requestReview` | Persistent review strip and history controls |
| `edit.roadLifecycle` | Road/junction tool contexts; existing qualified subset |
| `edit.junctionLifecycle` | Road/junction tool contexts; existing qualified subset |
| `edit.roadSplit` | Road/junction tool contexts; existing qualified subset |
| `edit.roadCrossroads` | Road/junction tool contexts; existing qualified subset |
| `edit.roadMerge` | Road/junction tool contexts; existing qualified subset |
| `edit.junctionWeld` | Road/junction tool contexts; existing qualified subset |
| `edit.roadReshape` | Road/junction tool contexts; existing qualified subset |
| `edit.roadWidth` | Road/junction tool contexts; existing qualified subset |
| `edit.groupTranslate` | Existing object/group transform, land and replication commands; public request contract unchanged |
| `edit.formation` | Existing object/group transform, land and replication commands; public request contract unchanged |
| `edit.replication` | Existing object/group transform, land and replication commands; public request contract unchanged |
| `edit.groupDirectOnly` | Existing object/group transform, land and replication commands; public request contract unchanged |
| `edit.attemptEvidence` | Refusal summary, diagnostics and isolated API response inspection |
| `edit.structuredDiagnostics` | Refusal summary, diagnostics and isolated API response inspection |
| `edit.rotate` | Existing object/group transform, land and replication commands; public request contract unchanged |
| `edit.rotationClearance` | Existing object/group transform, land and replication commands; public request contract unchanged |
| `edit.scale` | Existing object/group transform, land and replication commands; public request contract unchanged |
| `edit.resize` | Existing object/group transform, land and replication commands; public request contract unchanged |
| `edit.groupScale` | Existing object/group transform, land and replication commands; public request contract unchanged |
| `edit.spacingScale` | Existing object/group transform, land and replication commands; public request contract unchanged |
| `edit.customPivot` | Existing object/group transform, land and replication commands; public request contract unchanged |
| `edit.frontage` | Vertices/frontage tools and indexed geometry references |
| `edit.vertices` | Vertices/frontage tools and indexed geometry references |
| `edit.vertexTopology` | Vertices/frontage tools and indexed geometry references |
| `edit.vertexFrontage` | Vertices/frontage tools and indexed geometry references |
| `edit.pathPoints` | Vertices/frontage tools and indexed geometry references |
| `edit.revisionBoundReferences` | Vertices/frontage tools and indexed geometry references |
| `edit.presentationFaults` | Refusal summary, diagnostics and isolated API response inspection |
| `edit.diagnosticJournal` | Refusal summary, diagnostics and isolated API response inspection |
| `edit.preciseDiagnosticRefs` | Refusal summary, diagnostics and isolated API response inspection |
| `edit.applyReviewed` | Persistent review strip and history controls |
| `edit.cancelReview` | Persistent review strip and history controls |
| `edit.history` | Persistent review strip and history controls |
| `events.worldChanged` | Existing world-change presentation notifications and isolated API examples |

## Fixed acceptance scenarios

Use deterministic small seed-42 roads-only and city worlds; use the existing bounded weld fixture for a known supported weld. Do not hard-code generated IDs. Record selected targets and initial archive/geometry; scenarios are prospective, not newly executed here.

| ID | Scenario | Objective evidence |
| --- | --- | --- |
| U01 | Generate roads-only, find/select a road, inspect identity and properties. | No building/parcel/access-path entities; selected road matches map and inspector. |
| U02 | Q-drag 1 m, review, E; repeat from the new position, then undo/redo. | Accepted geometry unchanged before each Apply; two successive positions and history match requests. |
| U03 | Set nudge step, type in a numeric field, then use keyboard movement after returning focus to map. | Typing does not move/apply; current configured step is used once per press. |
| U04 | Rotate a supported road, review/cancel, then review/apply. | Unvalidated/live and valid review distinguishable; cancel preserves accepted archive; rotation uses same API request. |
| U05 | Insert/move/remove eligible interior road point; adjust width on supported road. | Current reference; exact reviewed effects; accepted change/history; unsupported endpoint action explained. |
| U06 | Create supported junction/road, split or merge; weld existing known eligible fixture. | Source/destination clear; exact effects and retained identity; refusal never silently repairs topology. |
| U07 | Attempt known protected or unsupported edit; focus the implicated objects; cancel. | Concise reason plus diagnostic category; accepted archive/revision unchanged. |
| U08 | Start review; try selection/tool switch and Escape; inspect restored state. | R1 chosen transition rule followed; no silent application/discard; correct focus and selection. |
| U09 | Shift-select eligible objects and attempt supported group operation; then mixed unsupported selection. | Atomic accepted change; correct disabled explanation; no partial commit. |
| U10 | Save/reopen accepted world, change workspace panels; use API playground when built. | Canonical accepted archive round-trip; offline behavior; disposable playground changes never affect user city/history/permissions. |

For each relevant batch, record browser, viewport, scenario IDs, automated outcome, owner unaided completion, dead ends/hidden-control dependence and observed interaction time if actually measured. Owner fields remain pending until the owner tests. Conventional desktop and 32:9 tests must cover short vertical space, visible focus, menu bounds and panel resizing/collapse. Existing baseline tests establish engine/browser behavior, not Renaissance usability acceptance.

## R0 completion and next action

The source census covers every identified mounted control and manifest method/operation/capability; each has a replacement home. No existing feature is authorized for removal. Initial priority findings and fixed acceptance scenarios are recorded. Remaining work is R1 layout/state specification followed by R2 implementation and mounted usability evidence. R0 does not claim a finished redesign, complete R1 design review, user acceptance or new production qualification.
