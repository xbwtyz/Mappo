# Palette format 1 — public specification

Implemented foundation at API0.62.0, Schema12. [Product contract](../plans/0.4x/royal-palette-contract.md), [structural JSON Schema](palette/1/schema.json), [minimal valid style pack](palette/1/example.mappo-style.json).

**Historical RP-01 foundation.** The following foundation sections describe detached inspection contracts; accepted city editing, rendering and exchange are implemented in the RP-02–08 sections below. See the [Creator’s Handbook](palette/1/creator/README.md) for the complete authoring workflow, templates and public examples. These detached formats are not city envelopes, install instructions, saved accepted Palette entities or permission receipts. No Palette editor, city application, paint renderer, pack updater or final qualification is implemented by RP-01. Existing city and illustrated-asset formats are unchanged; city imports declaring unsupported Palette features refuse. The reference validator is `src/native/engine/world-palette.js`, using the existing archive scanner/writer through `world-archive.js`. The structural JSON Schema is an authoring precheck, not a substitute for full metered validation.

## Style pack

The exact root fields are `format:"mappo-style-pack"`, `formatVersion:1`, `requiredDomains`, `lineage`, `revision`, `name`, `metadata`, `recipes`, `resources`. Unknown fields refuse. Lineage is32 lowercase hexadecimal characters; revision is a positive safe integer. Names are nonblank and at most256 characters. Metadata has exactly `author`, `description`, `license`: plain strings at most1,024 characters, permitted to be empty. No external URL or script loading exists.

Logical entry/library/operation keys have at most128 characters, start with an ASCII letter/digit, and then contain only letters/digits/period/underscore/colon/hyphen. `__proto__`, `constructor`, `prototype` are prohibited keys. Entry display names do not identify installed objects. These keys must never become destination world addresses during later installation.

Resources have exactly `key` and `imagery`. Imagery uses existing canonical `rgba8` width/height/base64 chunks, not compressed source files or file paths. A resource must be referenced by an image recipe. Resource and recipe keys each have a separate unique namespace. A pack can contain multiple recipes for a slot; a binding chooses one explicitly.

Required domains are exactly `["mappo.palette/1"]` for solid-only packs, or `["mappo.palette/1","mappo.imagery/1","mappo.shared-imagery/1"]` when resources are present. Required list order is significant. Empty recipes refuse. Count one planned pack/library record plus every recipe and resource within the unchanged entity allowance.

## Recipes and surface slots

Each recipe has exactly `key`, `name`, `slot`, `material`, `opacity`, `edge`. Opacity is0..1. Colours use canonical lowercase `#rrggbbaa`; CSS colour expressions are not accepted. All numbers must be finite and cannot be negative zero. Coordinate/size magnitudes remain within100,000 metres. No coercion, rounding or unit guessing occurs.

| Slot | Compatible physical context | Edge settings |
| --- | --- | --- |
| `ground.fill` | City/region/decorative ground masks | null |
| `road.surface`, `road.edge` | Road | Edge only on `.edge` |
| `path.surface`, `path.edge` | Access path | Edge only on `.edge` |
| `junction.surface` | Actual junction | null |
| `water.river.fill`, `water.lake.fill`, `water.ocean.fill` | Matching water kind | null |
| `water.shore` | Any water body | Required |
| `bridge.wood.deck`, `bridge.wood.edge` | Wood bridge; omitted existing appearance means wood | Edge only on `.edge` |
| `bridge.stone.deck`, `bridge.stone.edge` | Stone bridge | Edge only on `.edge` |
| `bridge.iron.deck`, `bridge.iron.edge` | Iron bridge | Edge only on `.edge` |

Solid material: `{kind:"solid",color:"#rrggbbaa"}`. Image material: `{kind:"image",resourceKey,size:{x,y},offset:{x,y},rotationDegrees,anchor}`. Size is the positive repeated tile width/height in metres; offset is metres, rotation is-180..180 degrees, and each referenced pixel resource must exist. Ground/water fills use world anchoring; junctions allow world/object; roads/paths/edges/bridges allow world/surface. Surface means carrier-distance/cross-carrier coordinates, or ordered shoreline ring coordinates for shore treatments. Object anchoring uses the junction's existing point as origin. World anchoring uses world(0,0). Positive rotation is counterclockwise in world XY. Rendering/phase remapping under carrier edits is qualified in RP-06/RP-07, not claimed here.

Edge settings are `{width,side}` with positive visual metres. Road/path/bridge edges allow `inside`, `outside`, `center`; shores allow `land`, `water`, `center`. Width is the full treatment width, placed on the named side (or half each side for center). These extents are visual; physical picking, collision, access and water geometry stay authoritative. Geometry-dependent placement is later renderer work.

## Detached state and resolution

Exact root: `format:"mappo-palette-state"`, `formatVersion:1`, `requiredDomains`, `libraries`, `city`, `regions`, `objects`, `paintLayers`.

A library is `{key,pack}` with optional `overrides:[recipe,...]`. The pack is the retained installed base. Each full local recipe override must match an existing base key and slot; duplicate overrides and missing resources refuse. Resolution uses the local recipe while preserving the base bytes/revision for later three-way update comparison. Clearing that override restores the base. Each override consumes one additional planned record. An override may reference existing base resources; new image content can be authored as a separate local library. Actual update merging is RP-08 work, not an RP-01 command. Distinct library keys are separate planned installations even if their pack lineage/revision match; pixels count separately per library. A binding is `{slot,libraryKey,recipeKey}`; slot and referenced recipe slot must match. A binding list has at most one entry per slot.

- `city` is a binding list.
- `regions` is an ordered array of `{regionId,bindings}`, lowest priority first. The last matching region defining that slot wins. An actual region can occur only once. Its physical polygon is used unchanged; outer/hole boundaries count as boundary contact, and strictly inside a hole is outside that region.
- `objects` contains `{targetId,bindings}` with unique actual targets and applicable slots. Empty object bindings refuse; clearing an override means removing its row/binding. Explicit object values win over regional and city values.
- If no binding resolves, the result has `{source:{scope:"builtin"},binding:null,recipe:null}`. Null means retain the existing built-in renderer; it does not fabricate an implemented neutral style.

Resolution is per slot. Missing entries fall through; a defined slot never implicitly merges arbitrary fields with another recipe. A query provides `slot`, an explicit world `point`, and `targetId` or null. The physical point/object correspondence is an inspection input, not a placement or ownership proof. Region boundaries do not split/recreate physical records.

Junction resolution first tries an explicit resolved `junction.surface` (object/region/city). Otherwise it derives actual incident roads from the physical world's start/end IDs, sorts their full IDs lexicographically, and takes the first resolved explicit `road.surface`. Otherwise use built-in fallback. A caller cannot invent an incident-road list. Reordering the world entity registry cannot change the result.

## Paint source

A paint layer is `{key,name,operations}`. Layer order and operation order are retained. Each operation has `{key,mode,shape,binding}`. Operation keys are unique across the state. `mode:"paint"` requires a single `ground.fill` binding; `mode:"erase"` requires null binding. Erase is ordered subtraction from preceding paint in that same layer; later paint can add coverage again. No operation addresses or erases physical entities.

A shape is either `{kind:"polygon",polygons:[{outer:[{x,y}],holes:[...]}]}` or `{kind:"stroke",points:[{x,y}],radius}`. Reuse existing polygon/ring/vertex limits and exact intrinsic topology checks. Stroke points number1..128, radius is positive metres, consecutive duplicate points refuse, and the full circular stroke extent must remain inside the coordinate envelope. A one-point stroke denotes a round dab. Strokes denote the union of round-capped swept segments; their source is retained, not silently sampled into another accepted form. Polygon holes retain their role. RP-05 implements/qualifies construction, live brush previews, erase evaluation and rendering; this foundation validates source and order only.

State domains are `["mappo.palette/1"]`, followed by imagery/shared-imagery domains if any library contains images, followed by `"mappo.palette-paint/1"` if any paint layer exists. Unknown, missing, duplicate or misordered domains refuse.

## Capacity, authority and admission

The reference validator uses fresh indexed original-law validation for the supplied physical context within the same6M preparation meter. State rows refer only to actual compatible entities. It never authenticates the caller's project as an accepted host world or returns an Apply certificate.

Planned records count: pack/library + recipe + resource records, one city binding record if nonempty, each regional binding row, object binding row, paint layer and paint operation. Existing physical/resource entity count plus planned records cannot exceed9,216. Existing inline/image-resource pixels plus each library's resource pixels cannot exceed4,194,304; shared building/stamp owners do not duplicate their one resource's pixels. Per-image bounds and all archive scanner/writer bounds remain. Resource/record preflight is conservative and is not proof that a later combined city archive or history action will fit; actual candidate archive/history checks remain mandatory when installation is implemented.

Read-only inspection requires no edit consent and grants none. No accepted binding/resource owner exists merely because an inspection succeeded. Later installation must allocate fresh entities, list exact effects, bind session/revision, respect original manual create/reshape/retire authority and applicable locks, independently validate actual deltas/resource ownership, and commit atomically. Pack metadata, region containment and inspection results never supply physical authority. No new permission category or lock bypass is introduced here. Exact accepted-world record layouts and Apply integration remain gated to the approved RP-02/later work.

## Public API and failure semantics

API0.62.0 exposes:

- `world.getPaletteContract()` — deeply frozen version/slots/order/authority metadata.
- `world.inspectStylePack({text})` — metered summary,2M work, no installation.
- `world.inspectPaletteState({text})` — contextual metered summary,6M preparation.
- `world.resolvePaletteStyle({text,slot,point,targetId})` — detached resolved recipe/source,6M preparation.
- `world.resolvePaletteJunction({text,junctionId})` — actual junction fallback,6M preparation.

Requests are closed; results are deeply frozen. Inspection/resolution report `inspectionOnly:true`. They do not clear a review, allocate accepted IDs, edit accepted pixels/geometry, alter history or publish worldChanged. Diagnostic observations are allowed. Malformed data uses existing diagnostics; unsupported format/domain/material capabilities refuse, and exhausted meters/capacity refuse with `RESOURCE_EXHAUSTED`. No partial installation can occur because no install/edit path exists.

Pure engine helpers provide validated canonical pack/state encoding and decoding. Duplicate/escaped/unsafe JSON keys, invalid UTF-8/surrogates, accessors, sparse arrays and unsupported fields refuse. JSON Schema cannot express every graph/topology/canonical-byte invariant; the full metered validator remains mandatory.

## RP-02 city defaults and portable saves

Open **Palette** in the document toolbar. Select a surface and an existing
style or **New style**, name the recipe, choose a solid color or a local
PNG/JPEG/WebP texture, and adjust opacity. Texture scale is specified in
metres. Border width and side apply to the relevant border recipes.
Ground fill previews on the map when reviewed. The other surfaces have
material previews in the Desk, and their map rendering belongs to RP-06
and RP-07. **Review reset to built-in** clears the city binding while
keeping the style available in the collection.

The native version-2 city envelope adds an optional `palette` property
paired with the required `mappo.palette-city/1` domain. The two must occur
together. The embedded records use the Palette state vocabulary above, with
a nonempty style collection and empty regional, object and paint arrays.
Unstyled saves omit both the property and domain. The palette includes the
normalized pixels for offline recovery, with shared image and entity budgets
checked against the physical project. API 0.62.0 Palette methods remain
detached inspection methods.

City styles are manually reviewed document appearance edits. They affect no
physical entity or permission target. Review binds the canonical palette
to the current accepted revision and session. Apply re-parses and validates
the complete portable document before publication and uses the same
chronological, bounded Undo/Redo log as physical edits. Cancel leaves both
the accepted document and history untouched. Earlier builds refuse the
required city Palette domain.

## RP-03 district and object overrides

Choose **Region** in the Palette Desk or select a styleable map object
before opening Palette. Pick a surface and a recipe, then review the
override. **Review clear override** removes just that slot from the
target. **Inspect inheritance at a map point** shows the accepted recipe
and its source at the given world coordinates.

The Region panel shows active regions from lowest to highest priority.
A higher region wins only for slots it defines. Use the priority buttons
to review a one-position reorder. Empty override rows are removed.
Object styles take precedence for their compatible slots. Editing a
shared recipe in one scope creates a local style so other bindings keep
their existing recipe.

Scoped city saves require `mappo.palette-city/1` followed by
`mappo.palette-scopes/1`. City-only saves continue to use the RP-02
envelope. Scoped saves admit compatible region and object bindings and
keep paint arrays empty. Clear a binding before removing its physical
target. Invalid references refuse atomically.

The map uses existing polygons as visual masks. A road or lake can show
different fills on either side of a district boundary without a change
to its geometry, identity, access or wetness. Borders, shoreline
treatments, incident-road junction materials and surface-relative texture
coordinates remain in the later renderer batches.

## RP-04 decorative ground fills

Use **Ground Paint** to choose a paint layer and a ground recipe or
a new solid color. Choose **Draw new fill**, click the map to trace
the outline, and press **E** to review. Use **Start hole** or **Start
separate part** while drawing to add rings before review. The workspace
also lists accepted fills for redraw, additional holes or parts, move
in world metres, restyle and removal. Layers are shown bottom to top
and can be reordered through Review/Apply.

Saved polygon operations and their order use the existing palette state
grammar. An archive containing paint declares `mappo.palette-paint/1`
after its city and optional scope domains. The same paint domain appears
in the embedded state's required domains. RP-04 admits paint operations
with polygon shapes and ground-fill materials. Stroke and erase records
remain reserved for RP-05. Removing the last fill removes its empty
layer. The style collection retains its reusable recipes.

Decorative fills draw above ordinary ground and below water, roads and
buildings. Fills and their holes affect appearance only. They can cross
physical boundaries and have no bearing on wetness, access, picking or
collision. Undo and Redo restore exact layer ordering, masks and styles.

## RP-05 brush and eraser

Choose a ground material, paint layer and brush diameter in metres in
**Ground Paint**. Select **Brush** and drag on the map. A click makes a
round dab. Release to review the complete stroke, then Apply or Cancel.
**Eraser** uses the same footprint and clears earlier paint on the
selected layer. This can reveal lower layers. Later paint in the same
layer can cover the erased area again. Escape, pointer capture loss and
window blur discard an active gesture.

Accepted strokes retain the bounded world-coordinate path and radius.
Identical points and forward points on the same horizontal or vertical
segment can be coalesced without changing coverage. The existing
128-point ceiling refuses a longer stroke before Apply. The renderer
uses a reusable viewport-sized buffer for layers containing erasures.
Save files retain the ordered source operations and require
`mappo.palette-brush/1` for stroke or erase records, along with the
existing paint and Palette domains. Eraser records have a null binding
and do not alter physical entities or lower paint layers.

## RP-06 road and bridge materials

Choose **World grid** to anchor paving to fixed map coordinates or
**Follow road / carrier** to orient it along each straight segment.
The tile width is its repeat distance along the road. Tile height is
its repeat distance across the road. Offsets, opacity, rotation and
scale remain editable in Palette.

Road-relative mapping begins at the first point and accumulates distance
through each segment. Round caps and joins cover dead ends and bends.
At sharp bends the outgoing segment covers the overlap, which can
produce a visible directional seam in strongly ordered paving. It retains
tile scale instead of stretching stones around a corner. Changing the
physical path recomputes distance from its current first point. Panning
and zooming keep both anchoring modes fixed in world metres.

An explicit junction material wins first. Otherwise the junction uses
the first incident road with a resolved road surface, ordered by road ID.
Mixed materials follow that stable rule, and a junction override can
replace the result. Regional material masks continue across roads.

Road, path and bridge edge recipes now draw their declared inside,
outside or centered visual treatment around the corridor, including
rounded ends. The full width is the declared treatment width. These
visual extents carry no collision or access meaning. Bridge deck recipes
follow the accepted interval order, with cumulative phase across an
individual bridge's interval chain. Wood, stone and iron retain their
built-in appearance when no material is assigned.

The rendering behavior uses the existing recipe and archive grammar.
Shoreline edges remain in RP-07.

## RP-07 water fills and shores

River, lake and ocean fills retain independent recipes. Their opacity
reveals the accepted ground and decorative paint beneath the water.
Regional fills and explicit object overrides retain the existing
precedence. Styled water bodies use fill masks from their physical
polygons, including islands and separate parts.

Choose **Water shore** in Palette and set width in metres and side.
**Land** extends the full treatment width onto dry land. At an island it
extends into the island. **Water** extends into the wet side.
**Center** splits its declared width equally across the physical boundary.
Shore materials draw after water fills and before roads, bridges and
buildings. With no shore override, the neutral shore uses a one-pixel
outline.

The renderer clips against the union of accepted water polygons. Water
overlapping another body's shore hides that internal boundary. A hole
covered by another water body remains wet in this union. Individual
body styles never modify physical water, islands or crossing permission.

**Follow shoreline** repeats image materials along each stored ring,
starting at its first vertex. Distance resets at each outer or island
ring, and across separate polygon parts. Source ring order determines
orientation. Changing the bank recomputes that ring's texture distance.
World-grid materials keep their map origin. Patterned shores share the
documented sharp-corner overlap convention for road materials.

Opacity, regional shore masks, pixels, exact recipes and geometry remain
portable through the existing Palette save grammar. No new format or
feature domain is introduced by this renderer batch.

## RP-08 exchange, local customization and updates

Open **Style Packs** in the document toolbar. Import a portable
`mappo-style-pack` file or a collection of packs, preview the action,
then Review and Apply. Separate imports always receive fresh local
collection keys. Imported names and lineage never replace existing
collections automatically. An imported collection has `installed:true`
in the accepted library record.

Export the selected collection, one selected recipe, or all collections.
The selected export revision can be set explicitly to prepare a newer
pack revision. Export includes effective local recipes and the complete
image dependency closure. City geography, target bindings, paint masks,
physical identities and unrelated images are omitted.

A portable collection has exactly `format:"mappo-style-collection"`,
`formatVersion:1`, `requiredDomains:["mappo.style-collection/1"]` and
`packs:[pack,...]`. Each pack follows the existing closed format.
The collection shares the existing total record, decoded-pixel and
20 MiB archive allowances. Individual pack/collection imports have no
authority to apply city bindings.

Choose **Update selected installed collection** for a matching lineage
and a strictly newer revision. The preview shows the previous base,
local version, incoming version and affected binding count for each key.
Local customization is retained by default. The user can explicitly
accept the incoming value. Accepting deletion of a referenced entry
refuses until its bindings are cleared or replaced. Entry slot changes
require importing separately. A referenced removed entry is kept as a
local recipe under the same logical key.

Imported libraries keep the exact incoming `pack` as the installed
base. `overrides` contains recipes customized from existing base entries.
Optional `retained` contains local recipes whose keys are absent from
the current base. Optional `resources` contains local image resources,
using keys distinct from all base resources. Local overrides can use
the base or local resources. Updates remap retained local image keys
when incoming resources change. Base recipes and resources retain their
original key space. Local resources remain owned and counted until
explicit collection removal, including unused local resources.

These installed/extended library records require the native city
domain `mappo.palette-updates/1`, appended after the existing Palette
domains. Earlier readers refuse that domain. The detached Palette state
keeps the existing required-domain list and admits the closed optional
library fields. The structural authoring schema includes these fields.

**Review reset local customization** returns the chosen recipe to its
installed base. Collection removal is available only after every
city, regional, object and paint binding has been cleared or replaced.
Both actions use normal Review/Apply, bounded history and offline
Save/Open. Local author-created collections from earlier versions
remain supported. Updating such a collection treats its current recipes
as local choices by default.


## Apply a pack to city defaults

In **Style Packs**, select an installed collection and choose **Apply pack to city defaults**. The panel lists each available surface with its current default and the incoming recipe. Single-recipe surfaces are preselected; a surface with several choices requires an explicit selection unless its current recipe already belongs to this collection. **Keep current default** skips that surface. Missing pack surfaces are left alone.

**Review city defaults** previews all selected assignments together. Normal **Apply** accepts them as one history action; Cancel and stale reviews preserve the accepted state. One Undo/Redo restores/reapplies the entire assignment batch. Existing library recipes, local customization, regional and object overrides, and paint sources remain byte-for-byte equivalent. The action selects effective recipes, including retained entries/local overrides, rather than resetting a collection to its installed base.

This is an editor convenience using the existing Palette grammar and appearance transaction. It introduces no save domain, public API method, physical edit or increased allowance. The existing full candidate validation and bounded history can refuse oversized updates.
