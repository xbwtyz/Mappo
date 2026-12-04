# Royal Renovations — Age of Refinement

Owner authorized RR-01 Royal Inspection after qualified Third Inquisition. Royal Law II RW-1B remains suspended until explicit owner authorization. Schema 12, API 0.43.0, Treasury 2M Review / 4M Apply, public API, exact consent and independent world verification unchanged. No legacy migration, hierarchy tree, optimization campaign, full CI or Inquisition dispatch.

## RR-01 baseline

Exact source dc1284a21d212bd0d7b0b6b7becb6f3dd61dd8fd; [Scout](https://github.com/xbwtyz/Mappo/actions/runs/47260193906) and [Sentinel](https://github.com/xbwtyz/Mappo/actions/runs/47260193960) passed. [Playable Scout artifact](https://github.com/xbwtyz/Mappo/actions/runs/47260193906/artifacts/15806695418) contains standalone HTML, SHA-256 5a7e925511b79693a146526fb1269b4792c79f487a36e28d71765b9ef9543c4c, 971910 bytes, manifest source verified. Both Chromium and Firefox report offline generation, render, API, review, history, archive, invalid-state preservation and representative rotation. Third Inquisition passed at runtime-equivalent e0221bd; not exhaustive. No manual owner acceptance claimed.

## Capability inventory and acceptance checklist

Use fresh small city seed 42, medium city seed 42, roads-only playground, and a saved copy for destructive experiments. Start with default bindings/preferences, then repeat relevant cases with snapping and custom keys. Record browser, viewport, source, seed or archive, selected IDs, steps, expected/observed, diagnostic and screenshot. Clean refusals of invalid edits are passes; unsupported documented functionality is a gap, not corruption. Every accepted edit must preserve unrelated records, match reviewed effects, undo/redo and survive archive reopen. No production edits in RR-01.

| ID | Manual action | Expected |
| --- | --- | --- |
| I01 | Generate small/medium/large and roads-only; fit, pan, zoom | Render and pick align; roads-only has no buildings; no frozen UI |
| I02 | Single-click each entity kind, Shift-click, Shift-drag marquee | Exact selected objects; no accidental movement |
| I03 | Overlapping building/parcel/region/settlement; cycle C, right-click overlap/select/add | Selected lower layer or group preserved; cycle picks next eligible hit |
| I04 | Hide layers, pick, marquee and snap; explicitly select hidden object | Hidden layers excluded from picking/snap; explicit selection reveals layer |
| I05 | Q-drag, release, E; repeat; refine pending drag then E | Requested destination; no snapback or premature accepted mutation |
| I06 | WASD/arrows; change nudge increment; Escape during live drag | Correct world displacement; cancellation restores accepted pose |
| I07 | Move parcel, region, settlement and mixed selection | Only selected roots move; geographic occupancy not administrative ownership |
| I08 | Rotate building twice 90 degrees then oblique; mixed group and custom pivot | Correct arbitrary rotation; valid access repaired or clean refusal |
| I09 | Uniform corner and independent edge resizing; rotated building local axes | Correct dimensions and pivot; no unintended shear or lost entrance |
| I10 | Scale group geometry and spacing separately; align formation | Correct selected-root geometry/spacing and no unrelated changes |
| I11 | Right-click Insert decorative/functional building, parcel, region, settlement | Appropriate reviewed creation; no automatic ownership; functional access or valid explicit refusal |
| I12 | Copy/duplicate 1 and mixed 2–8 parcels/buildings; mirror | New IDs for copies, original unchanged; mirror preserves identities; valid access/relationships |
| I13 | Try copy then unrelated accepted edit then paste; try disconnected building and territory copying | Record current limits; clipboard invalidation and unsupported replication are not silent corruption |
| I14 | Right-click open map, start road; click new nodes then existing junction; separate road | Explicit reviewed network, correct endpoints, isolated roads allowed |
| I15 | Drag junction toward junction, weld, create crossing, split/merge road | Valid topology, no dangling invalid edges or unintended retirement |
| I16 | Bend road, move shared junction, rotate road, widen/narrow served road | Geometry valid, reviewed access repair or clear refusal |
| I17 | Select functional frontage on map; move toward closer road and across serving road | Legal entrance, reasonable route length, eligible provider and explicit reviewed changes |
| I18 | Disconnect/reconnect/regenerate access; edit path vertices | Explicit connectivity state; no silent loss, valid terminal and entrance |
| I19 | Draw polygon land, hole and multipart; drag vertex, insert/delete vertex, shared-edge reshape | Requested valid boundaries; invalid self-intersection refuses; unrelated contents preserved |
| I20 | Building vertex/edge reshape, including frontage-adjacent edge | Valid geometry and entrance; otherwise precise refusal |
| I21 | Delete single/group building/parcel/road/junction; retire region/settlement via Land | Exact reviewed retirements; surviving contents and permitted relationships preserved |
| I22 | Land census before/after movement; explicit admin attach/detach | Geography and ownership separate; correct accepted snapshot |
| I23 | Lock geometry or pose, attempt prohibited action, cancel, wrong/stale consent via API playground | Clean refusal, unchanged accepted world; no UI bypass |
| I24 | Undo/redo mixed creation/movement/deletion; export/reopen archive; reset cancel | History restores expected semantics, IDs never reused, explicit replacement |
| I25 | Inspector, context commands, keyboard focus, tool changes, diagnostics, recovery at desktop/ultrawide | Visible applicable controls; clear disabled reasons; no trapped focus |
| I26 | Save preferences/reload; custom shortcuts, geometry/grid/angle snap | Correct settings retained, no saved edit authority |
| I27 | Repeat difficult historical movement/rotation/access cases from actual owner saves | Reproducible outcomes; preserve exact archive and intent for regression |

## Persistent defect and capability-gap register

Statuses: source-confirmed gap, reported/unreproduced, reproduced, fixing, qualified, owner-accepted, deferred. Severity: P0 corruption/data loss or authority bypass; P1 core workflow blocked; P2 usability/capability; P3 polish. Source inspection is not a manual reproduction. Promote to defect only when intended behavior and actual failure are established.

| ID | Classification | Evidence | Proposed disposition |
| --- | --- | --- | --- |
| RR-G01 | P2 source-confirmed UI gap | preview-app.js context retire permits only parcel/building/road/junction; Royal Lands supports single container retirement via Land | RR-02/09 expose consistent eligible single-container action; group retirement separate |
| RR-G02 | P2 source-confirmed limitation | preview-app.js clipboard bound to accepted view; paste unavailable after accepted edit | RR-05 design explicit stable copy snapshot semantics before changing |
| RR-G03 | P2 source-confirmed capability limitation | world-replication.js supports 1–8 parcel/building roots, requires exclusive connected route for functional building; no territory/road topology replication | RR-05 review desired scope; preserve authority and explicit relations |
| RR-G04 | P2 open usability risk | insertion is existing default rectangle and immediate reviewed creation; richer pointer placement/dimensions not established | RR-04 inspect and design |
| RR-G05 | P2 open verification gap | previous historical bug patterns tested synthetically; exact owner saves not all replayed | collect owner evidence and add minimal ordinary regressions when reproduced |

No confirmed new production defect from RR-01 static audit alone. Manual checklist pending owner execution. Existing limits do not constitute authorization to relax safety.

## Proposed next operations

RR-02 Royal Hand: select/drag/overlap/snap/cancel consistency. RR-03 Royal Transformer: resize, rotate, pivot, repeated and mixed transforms. RR-04 Royal Foundry: contextual insertion and placement. RR-05 Royal Replicator: bounded copy workflow and approved capability gaps. RR-06 Royal Roadworks: road editing and topology. RR-07 Royal Passage: access quality/frontage and explicit service. RR-08 Royal Sculptor II: vertices/edges/boundary editing. RR-09 Royal Housekeeping: practical inspector, controls and diagnostics. RR-10 Royal Grand Opening: consolidated build, feature/API documentation and owner acceptance.

Proposed batches RR-02/03, RR-04/05, RR-06/07, RR-08/09, RR-10; actual defect evidence may change priority. RR-01 authorized; subsequent features scoped before implementation. Ordinary Scout for qualification, no additional exploratory dispatch without specific permission.

## RR-B01 — Phantom Entrance (owner inspection I09)

Owner reported world-axis left-edge expansion refused by all three preservation strategies: scaled entrance loses its local boundary. Save Dec 3: large seed 42 (47 of 48 generated poses match), building 144 (8x7 local, 1.5870453421309638 rad), path 48, connection 192 to road 372, no locks. Screenshot aspect ratio suggests this rotated building rather than authored square building 373; exact pointer factors not saved. Numerical analysis reproduces nonzero represented collinearity determinant at representative X stretches. Root: scale staging requires exact point-location boundary although existing relationship validation accepts a uniquely witnessed oblique named face within bounded binary64 roundoff. Correction retains exact polygon topology and collision checks, uses existing entrance-only predicate on same indexed source/transformed face, requires unique matching face for nonexact boundary result, no port relocation or tolerance change. Detached regression exercises six factors and repeated scaling; full generated city reconstruction includes edited building/path/station and added authored building/access, tests representative 1.2 and 1.53 left-edge expansion, exact reviewed replay, unchanged unrelated records and original provider. No schema/API/Treasury changes, no Inquisition. Candidate pending Scout and preview; owner retest required. RR-01 ordinary Scout 47260657811 and Sentinel 47260657814 passed.

## Owner-approved RR-02/03 interaction refinements (Dec 3)

| ID | Classification | Owner feedback and acceptance |
| --- | --- | --- |
| RR-G06 | P2 usability — Freedom of Interaction | Pending review must not block selection, navigation or tool switching. Starting a different edit discards the previous uncommitted proposal without publishing it; E accepts the current review, Escape discards it. Routine valid edits may commit at the normal explicit gesture completion without extra confirmation when existing authority permits; consequential collateral edits (including demolition, access loss and any other effects requiring consent) retain explicit non-modal review. Preserve exact effect consent, stale-review rejection, independent verification, atomic publication and undo/redo. Test supersession, cancellation, focus/tool transitions and consequential consent. |
| RR-G07 | P2 usability — Clear transformation gizmos | Owner finds the blue rotation-handle/pivot guide confusing. Add hover explanations for rotation handle, pivot and connecting guide, enlarge the pivot marker and its usable hit area, and expose a convenient reset-to-center pivot action. Keep pivot repositioning distinct from moving geometry. Test custom pivot rotation/scaling and reset, including zoom and selection changes. |
| RR-G08 | P2 usability — One rotation affordance | Remove three of the four corner rotation symbols, retaining only the top-right rotation symbol. Remove the corresponding obsolete corner rotation hit targets, not just their visuals; preserve corner resize handles, existing rotation/pivot semantics, arbitrary-angle rotation and applicable snapping. Test top-right rotation and all resize corners, including mixed selection and rotated objects. |

Batch these owner-approved refinements with RR-02 Royal Hand / RR-03 Royal Transformer after current manual QA findings are collected. This entry records requirements only; no runtime change or owner acceptance is claimed.

## RR-B02 — Stubborn Highways (owner inspection I15/I16)

Owner reported road-network movement refused by direct (MOVE_STATION_CONFLICT: access station remapping needs straight axis-aligned road), road-access (MOVE_ALTERNATE_CONFLICT: entrance cannot reach original road side), road-reassign (CANDIDATE_UNAVAILABLE: no eligible alternate road station), and dynamic-crossroads (no crossing site). Screenshot highlights the left U-shaped road group; exact root selection, gesture displacement and failed request are not persisted. Owner archive `new-world.mappo(2)(1).json` (Dec 3, world c28dfe12dc82d8837836811c584ef8d3, namespace 929662e99d7d0eeb1ed977e9cb9c8014, 94 entities / 102 relations, no locks). Roads 183 and 185 already oblique (junctions 98/99 at y=.568, junctions 97/100 at y=0); spine 182 serves authored building 193 through four-point path 196, road 186 serves authored building 189 through path 192. All seven roads have access connections (26 total). Source-confirmed obsolete capability constraint: world-transformation.js nwMoveStation rejects any noncardinal straight segment, called from single and group translation, while nwMoveBentStation already uses a unique interior station witness over a complete centerline. Investigate replacing restricted direct remapping with existing general witness, and unify bounded single/group road-dependent access recovery with existing geometric repair; test same-side/alternate candidates and precise failures, retain joint independent validation and authority. Do not assume all attempted destinations are geometrically feasible or force access loss, demolition or crossroads. Exact saved world and representative translations/gesture should become regression evidence; actual failed pointer delta unknown. Priority P1 if legal road movement is blocked, currently owner-reported with source-confirmed restriction, not yet reproduced or fixed. Address before proceeding with broader RR-06/07; batch with related owner-reported road issues if appropriate. Ordinary Scout only.

## RR-B03 — Silent Side Grips (owner inspection I09)

Owner reports left/right expansion handles do not work; screenshot shows a rectangular area selection with visible east/west midpoint grips and separate horizontal/vertical translation arrows. Exact entity kind, pointer displacement, editor mode, pending review state and whether live feedback or a refusal occurred were not supplied; do not infer them from the screenshot. Source inspection: preview-handles.js creates e/w scale grips with axisX only, default opposite-edge anchor, and nwSampleAxisScale; preview-app.js pointerdown 852–883 blocks all new handle gestures during pending review (RR-G06), otherwise picks scale grips and starts independent gesture; pointerup 993–1003 dispatches factorX/factorY through public review. This establishes a possible shared blocker but not a reproduced cause. Existing native-preview-handles.test.js checks all four grips mathematically and local frame projection; coverage does not by itself establish actual physical pointer success for every area kind. RR-02/03 batch: reproduce physical east/west drags on building, parcel, region and settlement, single/mixed groups, at default and custom pivot, world/local building axes, zoom levels, fresh selection and after a pending review; distinguish hit/pointer/preview/commit failure. Test outward and inward movement, opposite edge anchored by default, Y extent unchanged, correct exact reviewed effects and undo/redo; verify north/south and corners remain functional and separate translation arrows remain translation. Capture error-only evidence if ordinary tests fail; no Inquisition dispatch. Status owner-reported/unreproduced, no runtime correction yet.

### RR-B03 follow-up — resize semantics

Owner confirms north/south midpoint grips respond, but describes the result as squishing/expanding the shape rather than changing its size. Current midpoint gesture applies an independent-axis affine scale (north/south factorY, factorX=1), not uniform proportional scaling or a localized boundary/edge reshape. Clarify desired semantics with owner before implementation: proportional resize preserving aspect ratio versus moving only the grabbed boundary while preserving other local features, versus another intended behavior. Do not assume the owner has approved a particular replacement. Test nonrectangular and rotated shapes in addition to rectangles, and distinguish gesture response from geometry semantics. Include in RR-02/03; no runtime change yet.

**Owner decision — approved:** Midpoint side grips perform boundary expansion/contraction, not affine stretching of the whole polygon. Corner grips retain proportional scaling; vertex tools retain explicit local geometry editing. A rectangular object's grabbed side moves along its normal, with the opposite side fixed and perpendicular extent unchanged. For complex/rotated polygons, define a deterministic eligible boundary and preserve unaffected features, holes, entrance attachments and valid topology; do not silently substitute whole-polygon scaling when the side is ambiguous. Scope group-boundary semantics before implementation. Test all four sides, concave and rotated shapes, access repair, locks, exact reviewed effects, cancellation and history through the public API. Reuse existing boundary/edge editing where appropriate. Schedule in RR-02/03; no engine change or qualification claimed yet.

## RR-G09 — Vertex mode shortcut (owner-approved)

RR-02 Royal Hand: add a customizable V binding (default) in Royal Decree / Editor Preferences to toggle normal transformation controls and vertex point editing for an eligible selected object. Preserve object selection in both directions, restore the normal controls on exit, and retain Escape cancellation/exit behavior. Follow RR-G06 pending-review supersession semantics without implicitly accepting an edit; respect active gestures, unsupported selections, permissions, text-input focus, key conflicts and existing preference persistence. Test physical key toggles in both directions, custom binding persistence, selection retention and cancellation; no engine or schema changes required for the shortcut itself. Owner-approved backlog item, not implemented yet.
