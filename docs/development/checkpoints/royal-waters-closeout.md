# Royal Waters — documentation, deletion decision and river gestures

Owner request, 2026-12-08 Pacific: reconcile the documentation, decide water-deletion behavior and assess common river-editing gestures. This pass changes documentation only. No runtime, tests, limits, schema, save data, CI scheduling, historical checkpoint or frozen seal changes. No merge, release or deployment.

## Verified baseline and scope

Open draft PR165 on `feature/new-world-native-foundation`, exact head `70d7a99e85cabaced92b40ed7febc425e9a0dcfb`, independently fetched before edits. [Native Qualification48159951438](https://github.com/xbwtyz/Mappo/actions/runs/48159951438), [Fast Checks48159951433](https://github.com/xbwtyz/Mappo/actions/runs/48159951433) and [Security Sentinel48159951444](https://github.com/xbwtyz/Mappo/actions/runs/48159951444) now report success. Preview48159951544 is skipped and is not qualification evidence. The qualification job response also reports successful executed jobs. Historical RW-05 checkpoint/seals retain their then-pending status; this document records the later observation.

The contract now describes implemented water/bridge records, three appearance presets, actual portable required domains, supported wet shared junctions and delivered gates. Earlier proposed grammar, dry-only exclusions and future-tense implementation requirements no longer contradict those features. Source remains Schema12, API0.48.0, app0.4.0-dev, F maintained engine. Qualified standalone SHA256 is `ce17712330aa6b3f9605eb3d044568a862e42dd8abb7ab355dc03d0fcff90a49`.

## Water deletion: selected target and current behavior

Decision: **deleting water should use the same previously-wet/finally-dry crossing retirement rule as moving or reshaping it away**. This is a documented target; the runtime has not been changed in this pass.

| Situation | Current runtime | Selected target for deletion |
| --- | --- | --- |
| A formerly wet crossing becomes completely dry | Water movement/reshape retires it; water deletion can retain the dry bridge | Retire the affected bridge in the water-deletion Review, returning its retained road/path to ordinary rendering |
| Another water body still requires the crossing | Retain valid coverage | Retain the required bridge; deleting one overlapping body does not make another body's water dry |
| An unrelated authored bridge was already dry | Preserve it | Preserve it |
| Affected bridge has customized appearance/dimensions | Deletion retains it; movement/reshape can explicitly retire it | Show its retirement before Apply; exact Undo restores its identity and customization |
| Protection or unresolved policy/association prevents retirement | Existing authority/reconciliation restrictions apply | Refuse the complete deletion atomically with the implicated companion; preserve city/history and allow Cancel |
| A multi-carrier span still has a wet carrier/deck portion | Preserve valid coverage | Do not partially dismantle it or infer a new route; retire only when every complete carrier and deck is dry |

The rule deliberately uses actual before/after geometry, not an invented automatic/authored classification. Existing automatic and explicit bridge records share the same authored-origin vocabulary; appearance, name and allocation order are not reliable provenance. No new metadata or schema is necessary for this bounded consistency rule. No Keep as bridge control exists today. An explicit keep option is a possible separate UX addition; this decision does not promise one or silently add a serialized flag.

Implementation acceptance, before completion credit:

- Review all actual affected retirements with original guards and explicit consent; one atomic Apply/Undo entry; no road/path/relationship/allocation changes incidental to bridge retirement.
- Verify road and pedestrian crossings, customized spans, multiple/overlapping water bodies, unrelated dry authored bridges and partially wet multi-carrier spans.
- Preserve hard locks, manual and automated authority, policy/association reconciliation, stale/forged proposal refusal and exhausted-work atomicity.
- Keep every existing test. Existing unrelated-dry-deck preservation remains required; add a formerly-wet deletion case rather than weakening preservation assertions.
- Verify actual Delete, Cancel, Apply, exact Undo/Redo and offline Save/Open in Chromium and Firefox, plus independent actual-final-world admission under unchanged limits.

## Common river gestures: assessed implementation

This is a source/workflow assessment with a rerun of the existing actual mounted Waters journey, not a new user study or proof of unexercised gestures. Source anchors: `src/native/preview-app.js` (`startLandDraft`, `landDraftRing`, `vertexIntent`, automatic request routing and Water panel); `src/native/preview-vertices.js` (ring-aware guides, boundary intents and picking); `src/native/engine/world-water.js` (bank construction and bridge completion). F is authoritative; the separate early RW-01 water-admission helper is historical foundation, not the active engine's final grammar.

| Player intent | Available interaction | Assessment / limitation |
| --- | --- | --- |
| Draw a river | Water → River width → Draw river route; click route points; E Review, E Apply | Available. Bank polygons are previewed and then stored; the route is construction input, not a retained editable spline. Tight/invalid bends refuse rather than silently simplifying. |
| Move the whole river | Select water; Q-drag, keyboard nudges or numeric displacement | Available with dependent bridge effects. Use Water selection filtering when roads/decks obscure it; includes island holes and multipart geometry. |
| Bend an existing river | Select bank vertices/edges and move them through ordinary vertex/boundary editing | Available through polygon editing. There is no persistent centerline to grab and bend. Several vertices may be needed for a natural-looking bend. This is a usability cost, not evidence of an invalid accepted city. |
| Widen one stretch | Move one bank edge or a selected set of bank vertices | Available manually. No dedicated local-width brush or paired-bank width handle. Moving one bank does not promise symmetric widening. |
| Change the whole accepted river's width numerically | The visible River width field supplies the next new route draft | Not an existing-river resize control. It must not be described as one. Global offsets would need their own exact behavior around islands, bends and parts. |
| Add detail / simplify a bank | Point/edge mode, vertex insertion and deletion; ring-aware addresses | Implemented polygon operations route through complete water reshape and automatic bridge validation. Removing enough points to invalidate a ring refuses. This pass does not add new browser acceptance for these individual gestures. |
| Replace a shoreline | Redraw selected shoreline | Currently replaces polygon0's outer ring, retaining its holes and other polygon parts. It cannot select an arbitrary island ring or another part for redraw. Retained holes outside the new exterior produce a valid refusal, not automatic hole deletion. |
| Add or reshape an island | Add island to selected water; edit its ring through vertex controls | Available. Other overlapping water can still cover the hole. A hole in one object is not permission to erase another water body's physical coverage. |
| Extend a river / join a lake | Extend banks through polygon editing, or draw another overlapping water body | Supported water overlap needs no merge. There is no retained route-end extension handle or water-union tool; separate objects retain separate identities. |
| Recover from a blocked bank edit | Review diagnostics, affected-record highlighting; adjust the draft or Cancel | Existing recovery foundation. Full bridge/building/protection laws still apply; a candidate or work-limit refusal is not permission to accept partial water changes. |

## Recommended bounded follow-up

First implement deletion consistency against the acceptance above. For river interaction, start with truthful creation-width labeling/help and explicit redraw scope. Next consider selected-ring redraw and a clearly named bank-edit entry point using existing vertex/edge tools. Assess those on an accepted winding river with an island, a neighboring water body, a crossing and a nearby building; perform local widening, a bend, detail insertion/deletion, Cancel, Undo/Redo and Save/Open without resetting between edits. Use fresh browser-delivered coordinates at multiple zoom levels in both engines.

Do not add a second authoritative river route, automatic smoothing, bank offsets, a width brush or water merge merely to address labels/discoverability. Any later helper must produce the same authoritative polygons and show bridge changes in the complete detached proposal. Generation around authored water belongs to a later generation contract; Generate/reset remains replacement behavior. Assets and Imagery remain separate feature tracks.

The current 2K latency limitation remains: median Review420.5ms Chromium/511ms Firefox and Apply772.4ms/820ms, with11 heterogeneous observations each. These measurements and the near-budget heaviest Apply do not establish arbitrary 2K editing capacity or authorize a new optimization campaign.

## Verification for this documentation pass

The retained Waters browser journey was rerun on the unchanged qualified standalone in Firefox and Chromium. It exercises five cumulative accepted edits: lake, island, shoreline redraw, route-width river and ocean; also Cancel, Undo/Redo, offline Save/Open and an independently checked atomic building-overlap refusal. This does not substitute for the separate qualified 2K journey or prove every gesture in the assessment table. Local document links, diff whitespace and documentation-only scope are checked before push. Ordinary change-based CI routing applies; no completed-batch marker, manual full qualification or CI wait.
