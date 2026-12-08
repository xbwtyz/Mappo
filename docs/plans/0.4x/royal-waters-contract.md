# Royal Waters — rivers, lakes, oceans and editable bridges

Status: revised contract; owner approved the seven reflection amendments on 2026-12-07 Pacific. This authorizes the contract update, not runtime implementation. Owner requested a water contract and explicitly chose **physical water and editable bridges together** for the first implementation. This is a product expansion of Natural Kingdom, not a claim that the minimal D09/D29/D32 demonstrations already deliver water or bridges.

Original draft baseline: af81b5a1ac89653d367d270d03b23a99c2992b75. Reflection checked against 9adba69b49297722638488f8f1f85600d526923f, feature/new-world-native-foundation, draft PR165; Schema12, application0.4.0-dev, API0.44.0, F maintained engine. Preserve every existing test, all existing limits, historical seals, independent validation, single accepted city and offline single-file distribution. No Schema11 or older migration, merge, release or deployment.

RW-01 implementation authorization: owner approved The Water Laws only. The staged record, geometry and format-admission foundation is described in [RW-01 implementation boundary](royal-waters-rw01.md). The owner subsequently approved RW-02; its authoring/admission work is recorded in [The River's Hand checkpoint](../../development/checkpoints/royal-waters-rw02.md). Bridge construction and broader carrier lifecycle integration remain subsequent gates. Local implementation evidence is separate from exact-head hosted qualification.

## 1. What the first implementation delivers

Draw a river route with a chosen width, then edit its generated banks. Draw and edit lake shores and ocean coastlines as real water. Make islands. Water blocks ordinary physical buildings, roads and access paths. Build explicitly reviewed, crossable bridges; adjust their ends and deck width, move them along eligible carriers, and edit the roads carrying them without silently losing crossings. Draw new bridged roads across existing water and add water beneath predeclared bridge spans through atomic combined review. Save, reopen, cancel, undo and redo the complete result offline.

The first accepted feature is integrated physical water plus editable bridges. A blue visual layer alone is not completion. Flow simulation, tides, erosion, flooding simulation, terrain elevation, navigation/boats, foundations/load calculations and full3D remain later work. Parametric curves are a separate D29 demonstration; polygon banks do not count as proof of native curves. Planar bridge crossing semantics are not proof of nonzero-XYZ/grade-separated road crossings under D32.

## 2. One authoritative water geometry

Proposed new entity kind: `waterBody`, using the existing entity ID/origin envelope and validated world-space area geometry (`z:0`, polygons with outer rings and holes). Payload identifies `waterKind:river|lake|ocean` and a bounded human-readable name. Final field-level grammar, API capabilities and required-domain admission must be approved before coding; these fields are proposed, not already supported.

| Water type | Initial authoring | Physical meaning |
| --- | --- | --- |
| River | Click a polyline route and choose a positive width to preview generated bank polygons; then edit either bank for bends and varying width. Direct bank-outline drawing remains available. | The validated filled polygons are wet. No minimum-flow or upstream/downstream simulation. |
| Lake | Draw a closed shoreline, including concave shores. | Filled area is wet; holes are islands. |
| Ocean | Draw a finite explicit marine extent and coastline, with land/island holes where needed. | Exactly the stored polygons are wet. Ocean is not an infinite or viewport-dependent outside fill. |

Use existing ring/vertex/part and coordinate bounds. Multipart water can keep one continuing identity. Route-plus-width river drawing is required in the first delivery. It is a bounded construction tool: derive and preview a validated bank polygon, then store that polygon as the sole authoritative water shape. The construction route must not become a second independently editable geometry competing with the banks. Define bounded joins and end caps before implementation; self-crossings, tight bends, invalid offsets or exhausted construction refuse truthfully rather than silently simplifying the route or increasing limits. Reuse existing polyline input conventions without claiming native parametric curves.

Water bodies may touch and overlap: a river can enter a lake or ocean without requiring automatic object merges. A point is wet if any water body covers it; a hole in one body does not erase overlapping water from another. Keep identities independent, give deterministic selection/rendering, and avoid requiring a general polygon-union solver solely to validate coverage. Selected-body outlines can show constituent objects; rendering must not imply that an overlap is a dry seam.

Settlement, region and parcel boundaries can span water. Geographic overlap does not create ownership, membership, permission or physical land. An island is genuinely dry only where it lies outside every water body's filled area.

## 3. Physical conflict rules

1. A building footprint cannot have positive-area overlap with water in this first scope, including decorative building stamps. Exact shoreline contact is distinct from overlap; do not invent an unapproved shoreline setback. Floating buildings, piers and water-compatible structures require later explicit types/rules.
2. Ordinary road and access-path physical corridors cannot cross wet area without valid bridge coverage. Check actual corridor width, not just centreline endpoints or bounding boxes. Wet road junctions, including degree-two road junctions, are outside the first delivery and must refuse. Require the existing junction footprint to remain dry; bridge declarations cannot waive this restriction. Crossings initially run between dry approaches. Underwater junctions and their deck joins require a later exact contract.
3. A valid bridge authorizes only its declared carrier intervals. An unrelated nearby deck is not permission for another road/path to cross water, and a bridge never invents access bindings or road connections.
4. Apply the rules in both directions: adding/editing water must inspect affected existing buildings, carriers, junctions and bridge anchors; building/road/access/bridge edits must inspect affected water. Full adoption/import and independent validation also check them.
5. Existing strict/permissive connectivity modes cannot waive physical water conflicts. A disconnected building still cannot sit underwater. Existing rights, access, authority and geometry laws continue to apply.
6. Default conflict handling is a truthful blocker report and atomic refusal. Do not silently demolish, relocate, regenerate, disconnect, reroute or invent bridges. Explicit supported combined proposals may resolve conflicts, with the complete resulting records/effects reviewed and consented together. Unresolved or exhausted proposals leave the accepted city and history exact.

## 4. Bridge identity, geometry and dependencies

Proposed new entity kind: `bridgeSpan`. It consumes the existing entity allowance and uses the existing world-wide allocator. Its authoritative geometry is an ordered list of carrier intervals; deck geometry is derived rather than independently duplicated.

Proposed interval contract: `{carrierId, fromDistance, toDistance}`, using metre stations measured from the carrier's canonical start, consistent with existing road-station attachment conventions. Carrier is an existing road or accessPath. Distances are finite, unequal and within the current validated carrier length; ordered endpoints may describe either direction. Reuse the existing bounded station/representability rules, documenting any access-path-specific adapter rather than introducing percentage anchors. Adjacent intervals must form an actually continuous route through valid existing endpoints/junctions or access connections, never an inferred spatial near-miss. Road junction transitions must remain dry in the first delivery. Bound interval inventory using existing path/structural/work allowances. No extra unmetered topology store.

For ordinary carrier translation or reshape with unchanged identity and direction, retain stored metre stations and rederive their world positions. These are carrier-relative anchors, not fixed world coordinates. A length change must not silently rescale, clamp, slide or extend them. Out-of-range stations, wet abutments, gaps or insufficient coverage refuse unless the reviewed compound proposal explicitly adjusts the span. Direction reversal, split and merge require explicit exact station remapping that preserves physical coverage where supported; ambiguous or unrepresentable remaps refuse.

Proposed payload: bounded name and explicit positive deck width under existing dimensional bounds. Width must cover every declared carrier's physical corridor over the span; users can widen the deck without silently widening the entire road. The bridge's rendered and validated footprint derives from the declared intervals and deck width using one documented bounded corridor contract. That contract must settle end caps, bends, full-width abutments and transitions between declared intervals before implementation; wet junction coverage is explicitly deferred. Broad-phase bounds are never final acceptance predicates.

### First-scope bridge rules

- Each accepted span has two valid dry abutments: both ends and their full-width end sections lie on dry land. No arbitrary new numerical setback is introduced. The interior may cross one or several water bodies, or intermediate dry islands.
- The deck must not overlap unrelated buildings or violate existing protected infrastructure. Overlapping conceptual territory boundaries remain independent.
- Store carrier references, not a mandatory water-body parent. Deleting water does not automatically delete its bridge; a valid dry span remains an explicit structure. Deleting a carrier cannot leave a dangling span.
- Bridge crossing does not require changing the existing road/path Z coordinates. First-scope passability is an explicit planar structural rule, with no claim of terrain height, vertical clearance or load simulation. Future nonzero-height/grade separation needs its own exact contract.
- Existing permissions apply to bridge creation/reshape/retirement and relevant carrier/water connection actions. Hard protections remain effective; creating a bridge is not permission to edit a locked carrier or shoreline.

## 5. Editable bridge workflows

| Action | Required behavior |
| --- | --- |
| Create on an existing carrier | Preview the explicit interval chain and deck; allow a dry span to be declared before water is added underneath. Allocate one new bridge identity only on the accepted transaction path. |
| Adjust an end | Drag an abutment along the eligible route or enter an exact station/extent; show resulting metre dimensions. Refuse wet anchors, discontinuities or insufficient coverage. |
| Move a span | Move its interval coverage along the same supported route through a reviewed edit, preserving bridge identity. Unsupported branch choices are explicit, not guessed. |
| Change deck width | Show actual derived footprint and affected records; preserve the carrier width unless a separate explicit carrier edit is requested. |
| Move/reshape carrier | Retain its canonical metre stations, rederive world positions and validate dry abutments, collisions and complete wet-carrier coverage. Show changed endpoint positions and dimensions. Out-of-range or invalid spans require an explicit reviewed adjustment; never normalize, clamp, slide or extend them automatically. |
| Split a road under a bridge | Remap the affected interval to the two continuing child roads, preserving the bridge ID and the same physical coverage when exactly representable. No hidden bridge duplication or gap. |
| Merge/weld eligible roads | Remap to the actual surviving carrier with explicit direction/length handling and original topology/authority checks. Unsupported or ambiguous remaps refuse atomically. |
| Retire a bridge | Refuse if this would leave a retained carrier unbridged in water. Permit an explicit valid combined carrier reroute/retirement or water change; never leave a falsely passable crossing. |
| Edit/delete water | Preserve unrelated bridges and authored records. Reject edits that drown an abutment or expose an unbridged wet corridor unless the same explicit combined proposal repairs it. |

Ordinary move/rotate/scale and grouped operations must either use this same dependency-aware validation or report a supported-scope refusal. Editing a settlement/region/parcel boundary does not move its water or bridges implicitly. Wet road junctions, general branching bridge decks, bridge-to-bridge joints with wet abutments, multi-level interchanges and arbitrary network-wide remapping are outside the first scope.

## 6. Combined construction and recovery

A plain road crossing water cannot be accepted temporarily while waiting for a bridge. Provide explicit compound review for:

- New road/path plus its declared bridge span(s), including required topology and access records.
- Water creation/reshape plus explicitly chosen new/adjusted bridge spans over affected existing carriers.
- Supported bridge retirement plus the explicit carrier/water edits needed to retain a valid world.

Construct the whole proposal detached, reserve identities through the same host, independently validate the actual final delta and every dependent record, then commit once with exact consent. One successful compound proposal is one Undo entry. Apply replays the reviewed plan without searching for a different crossing, allocating unreviewed IDs or resetting a work meter. Do not add a general-purpose speculative solver, automatically bridge every intersection, or treat a failed earlier stage as an accepted city.

Existing bounded access-recovery candidates must respect water/bridge coverage; this contract does not authorize a new pathfinding or automatic bridge-placement campaign. An inability to find a valid supported route is an honest refusal with implicated IDs.

## 7. Editor and API contract

Use existing map tools and interaction conventions: context Insert/Draw water choices, route-plus-width river drawing, polygon/ring authoring, live detached ghosts, Q movement where eligible, existing transform/vertex controls, E Review/Apply, Escape/Cancel and Undo/Redo. Water remains behind roads/bridges/buildings in ordinary picking priority, with explicit water selection/filtering and overlap cycling so large oceans do not make every click select water. Expose water type/name and bridge carrier/abutment/width information in the inspector.

New normalized command families are proposed for water create/reshape/retire, bridge create/reshape/retire, supported carrier remaps and explicit combined crossing review. Read-only queries expose accepted wet/dry/contact results and bridge coverage with revision and bounded work. Final method names and request/response schemas belong in a versioned public API/manifest/tutorial update before implementation. Mouse, numeric and API edits use one authoritative host path.

Live previews show the actual intended banks and decks, distinguish unvalidated/red conflict ghosts from accepted geometry, and do not run full recovery or independent validation on pointermove. Conflict recovery is part of feature acceptance: highlight affected geometry on the map and list implicated IDs with human-readable names/types where available. Distinguish water overlap, wet abutment, insufficient deck coverage, unsupported wet junction and protected-record conflicts. Offer applicable explicit choices such as declare/adjust a bridge, reshape the water, or review a supported carrier change/retirement; do not imply an unsupported fix can be applied. Return focus to the affected object while preserving the draft and accepted city. Reports remain bounded and disclose truncation or incomplete analysis when work is exhausted, never claim the first reported blocker is the complete set.

## 8. Persistence, budgets and compatibility

Water and bridge records travel with the city in one self-contained offline file, with exact IDs, geometry, carrier references, permissions and provenance. Use a shared portable format2/required-feature admission foundation coordinated with Royal Assets, rather than a separate water save format. This foundation may be delivered by Royal Waters first: decorative templates, stamping, asset-pack imports and Assets UI are not prerequisites. A format2 water-only document must be valid without any asset records. Define the supported required-domain matrix, retain existing format1 Schema12 admission unchanged and reject unsupported required domains before adoption. The shared format work does not authorize implementation of Assets or Imagery. Water/bridge data is required world semantics, never an unknown optional extension that an unsupported reader may silently ignore. A reader lacking the required domain must refuse before replacing the accepted project. The final supported-version/capability matrix and record grammar require explicit approval. No Schema11 or older migration or lossy downgrade.

Preserve Review2M, Apply/replay4M, shared preparation6M, existing search allowance/reserve, history32 entries/16MiB, archive20MiB, entities9216, relations10240, coordinate/geometry/path limits and every other existing cap. Water and bridge records count within these inventories; derived banks/decks, lookup, intersection, archive and replay work are metered. No hidden binary image resource, uncounted cache or per-water budget reset. Fail exhausted operations atomically.

First scope is manual authoring. Automatic rivers/coastline generation, terrain-driven flow and generation that preserves/rebuilds around authored water require a later generation contract. Existing explicit whole-world Generate/reset remains replacement behavior and must not be represented as preserving water.

## 9. Acceptance evidence required

1. Route-plus-width river drawing and direct bank authoring; lake and finite ocean creation; concave banks, bank edits for variable width, islands/holes, multipart water, distant coordinates, valid/invalid offsets, joins, caps and vertex edits. Independent cases must distinguish boundary-only contact from positive-area overlap and test full-width corridors, bends, islands and abutment sections before editor completion credit.
2. River entering lake/ocean, overlapping water, exact shoreline contact, and an island hole overlapped by another water body; compare exact wet/dry reference results.
3. Unbridged road/path and building overlap refused in both edit directions; corridor-edge cases where the centreline appears dry but its width is wet.
4. Valid road and pedestrian/access-path crossings, dry anchors, adequate deck width, exact connections and independent validation; wet road junctions refuse, including otherwise continuous degree-two cases. No invented access or nearby-deck loophole.
5. Bridge end/width/movement edits, retained metre-station behavior on carrier move/reshape/length change, explicit direction/split/merge/weld remaps, stable bridge identity and exact actual dependent effects. Test refusal of out-of-range stations and absence of automatic percentage scaling or clamping. Invalid/ambiguous cases preserve city/history.
6. Water edit that drowns an abutment, bridge deletion stranding a retained carrier, carrier deletion with a surviving span, and unrelated protected records all refuse or succeed only as a fully declared valid compound edit.
7. New bridged road across water and new water under an explicitly bridged existing road commit atomically; no temporary invalid accepted revision or unconsented allocation.
8. Preview, Cancel, stale review, exact consent, failed Apply, Undo/Redo, branch history and accepted-only Save/Open; permissions and hard locks cannot be bypassed by water/bridge operations.
9. Malformed polygons, carrier references, interval chains, deck dimensions and unsupported required domain/format data refuse before adoption. Every existing test, frozen control and limit remains.
10. Actual Chromium and Firefox water/bridge drawing and editing plus offline save/reopen join the maintained complete same-source/run/attempt gate. In each browser, require a cumulative admitted 2K-city session that draws water, creates a crossing, reshapes banks, edits the carrier, exercises conflict highlighting/recovery, performs Undo/Redo and saves/reopens the resulting city. Do not reset between player actions; count fixture setup separately. Include lake, ocean and island coverage in focused cases. Measure actual elapsed interaction times with sample counts and distinguish engine, presentation and harness overhead; no universal speed claim or new optimization campaign.

Register every new test and required receipt before pushing. Use the maintained qualification inventory and owner-approved scheduling from [Royal Browser Rebalance](../../development/checkpoints/royal-browser-rebalance.md): currently16 Node shards and13 browser workers with browser max-parallel13. Preserve all existing witnesses and timeouts; integrate new water receipts explicitly through reviewed producer/consumer changes instead of assuming an old fixed worker count. Ordinary incremental/documentation pushes use existing change-based routing without full-qualification markers or manual full requests. Completed implementation gates retain required full qualification, and sensitive changes retain automatic escalation.

## 10. Proposed implementation gates and owner decision

| Gate | Deliverable |
| --- | --- |
| W-01 | Finalize metre-station records, bank construction, corridor/abutment and shared required-format admission contracts; implement bounded validation and independent boundary/overlap/coverage cases before UI completion credit. |
| W-02 | Route-plus-width rivers, editable banks, lake/ocean polygons and islands, with highlighted conflicts and concrete recovery choices through the editor/API. |
| W-03 | Editable metre-station road/path bridge spans between dry approaches and atomic road+bridge / water+bridge construction; reject wet junctions. |
| W-04 | Supported carrier lifecycle remaps, bridge/water retirement recovery, authority and exact history/persistence. |
| W-05 | Integrated cumulative 2K water-editing sessions in both browsers, API documentation, complete maintained qualification gate and reviewable standalone. |

These are one integrated physical-water-plus-editable-bridges feature, not permission to declare W-02 alone complete. The seven owner-approved amendments require route-plus-width river authoring with authoritative bank polygons; metre-station bridge anchors with explicit edit behavior; deferred wet junctions; usable highlighted conflict recovery; a shared save foundation independent of Assets implementation; cumulative actual 2K browser acceptance; and maintained change-based CI scheduling. Finite-ocean semantics, road/access-path support, explicit combined construction and all existing budgets/safeguards remain. Drafting or accepting this document is not automatically implementation, merge or release authorization; obtain the explicit bounded implementation scope after contract ratification.
