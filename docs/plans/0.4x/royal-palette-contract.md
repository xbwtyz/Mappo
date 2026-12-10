# Royal Palette — The Open Atlas

## Status and authority

Product decisions ratified by the owner on December 9, 2026 Pacific: “Yes to all your recommendations, homie. Write up the Royal Palette contract and break it into batches, with final qualification separate like we did with RI-05.” This authorizes the contract and batch plan. It does not start implementation or authorize every batch. Each implementation batch needs its own bounded approval, or an explicit approval naming a compatible group. RP-10 final qualification always has a separate approval boundary; implementation success never supplies its credit.

Continue in `xbwtyz/Mappo`, branch `feature/new-world-native-foundation`, draft PR165. Planning baseline: `d009bfffea6198bbe6bceabaa8c6d1be61a13b67`, Engine F, Schema12, API0.61.0, development version0.4.0-dev. A baseline identifies existing code, not Royal Imagery qualification or a release. Independently verify current head and evidence before implementation. No runtime, API, save grammar, CI or application limit changes are made by publishing this document. Proposed technical details below must become explicit reviewed contracts in RP-01 before code relies on them.

## Governing promise

MappoStudio ships with simple, legible graphics and an open, documented way for users to supply their own appearance. A user can describe a desired look or provide visual samples, ask an assistant or artist for a MappoStudio-compatible pack, inspect it, import it and use it offline. Neither an account, online marketplace, proprietary asset service nor custom code is required to use a pack.

Appearance and physical meaning remain separate. Styles never change roads, wet/dry coverage, buildings, entrances, access, connectivity, collision, ownership or protection. A grassy-looking patch does not create a park simulation; painted blue ground does not become water; a road texture does not create a road. Physical outlines and diagnostic views remain available when artwork obscures a boundary.

## Ratified product decisions

| Decision | Contract |
| --- | --- |
| Surfaces | Cover roads, ground/green space, water/shorelines and bridges in this campaign, delivered in separate batches. Retain and integrate existing illustrated buildings/stamps. |
| Style hierarchy | City defaults, regional overrides and individual-object overrides. Users can mix styles across districts and customize individual objects. |
| Ground authoring | Both brush painting and polygon fills. Ground paint is decorative and independent of physical water/building/road rules. |
| Editing | Import finished packs and create/edit styles with a simple built-in editor: colours, textures, scale, borders and opacity. No JSON editing required for ordinary use. |
| Roads | Automatically dress existing bends, ends and intersections from surface material and optional edge treatment. Separate artwork for every T/X junction is not required. |
| Updates | Offer both an explicit previewed update that preserves local customization and import as a separate collection. Never replace installed work automatically. |
| Shipping appearance | Small, neutral built-in fallbacks and minimal examples; a large finished fantasy art collection is not a release requirement. |
| Creator support | Publish an open format, templates, examples, validation and an AI-friendly asset specification. |

## 1. Named surfaces and style recipes

Use a versioned, declarative recipe vocabulary. Initial surface slots cover ground fills, road/path surfaces and edges, junction treatment, water fills and shorelines, and bridge decks/edges. Existing building artwork remains in Royal Imagery's physical-footprint/affine-image model. Palette can group compatible illustrated assets without replacing their grammar or functional placement laws.

Recipes support solid colour and raster image materials, transparency, material scale and orientation, and bounded border/edge settings where applicable. Simple styles work without any imported image. A surface texture can repeat at a declared size in world metres; its pixel resolution alone does not determine its physical size. Stretch/fitted artwork remains distinct from repeating materials. Expose only settings meaningful to the selected surface.

RP-01 must publish exact supported slot names, units, ranges, texture origin/orientation conventions, repeat behaviour, border semantics and deterministic fallbacks. Reject unsupported required capabilities rather than guessing. Do not silently promise parametric curves, shaders, animated materials or unrestricted compositing. No arbitrary JavaScript, CSS, executable SVG, expressions, plug-ins or network URLs enter the recipe language.

## 2. City, region and object precedence

Resolve each named surface slot through this hierarchy:

| Priority | Binding | Behaviour |
| --- | --- | --- |
| Highest | Explicit individual-object setting | Overrides the corresponding slot for that object; unrelated slots keep their inherited settings. |
| Middle | Regional override | Applies to the portion of a surface inside that region. Roads/water crossing a styled boundary can show different regional materials without splitting their physical records. |
| Base | City default | Supplies any slot not overridden above. |
| Fallback | Built-in neutral style | Keeps supported content legible when a slot is intentionally unassigned. Never hides a missing required asset or malformed reference. |

Overlapping regional style layers have an explicit user-visible order. The highest applicable layer defining a slot wins; otherwise resolution continues downward. Use stable stored ordering, never import timing, random iteration or inferred ownership. Users can inspect which level supplies a visible setting, override it, and clear their override to inherit again. Regional styling is a visual mask and grants no new authority over contained objects.

Keep geographic style masks separate from physical entity identity and relationships. No polygon-union rewrite, road split, water merge or regenerated city is permitted merely to render a style boundary. RP-01 must settle the exact ordering, boundary-contact and slot-resolution representation and independently test it before renderer integration.

## 3. Editor and preview workflow

Provide a Palette/Style workspace that fits the existing editor and Inspector. It offers a pack collection, surface/material previews, a visible target scope (city, region or selected object), simple controls, and reset-to-inherited behaviour. A user can start with plain colours, add their own images, adjust their scale and save the result as a reusable style.

Imports, sliders and live previews do not mutate accepted state. Use the existing Review/Apply and Cancel conventions; display affected scope before committing a city-wide or regional change. Undo/Redo must restore exact accepted styles, resources, bindings and geometry. Do not create a history entry per pointermove or slider tick.

Only one active gesture/tool mode may own input. Starting paint, a road tool, stamp placement or vertex editing must resolve the preceding draft through the established cancel/refusal behaviour. Escape, pointer cancellation, capture loss, blur and stale accepted revisions cannot publish a draft. Keep physical selection outlines, handles and diagnostics above appearance layers. Existing camera/gesture safeguards remain.

## 4. Decorative ground painting

### Polygon fills

Draw, preview, apply, select, reshape, move, restyle and remove decorative ground areas. Support valid concave outlines and holes using existing bounded geometry primitives. Paint areas may visually overlap physical entities; they do not enter physical collision, access or wetness calculations. Do not relax physical polygon laws for actual buildings, regions or water to achieve this.

### Brushes

Offer material selection and brush size in world metres, a live cursor/coverage preview, continuous strokes and visual-only erasing/removal. A completed stroke is one atomic history action following the ordinary review/commit convention. Paint/erase affects only the selected decorative paint layer and must not erase water, roads, buildings or their records. Preserve order and exact replay of overlapping strokes and polygon fills.

Accepted paint must be a portable bounded source representation, not a browser-only canvas or a world-sized raster. RP-01/RP-05 must qualify the stroke/mask representation, sampling, erasing and serialization against existing geometry/work/archive/history limits. Never silently discard samples, accept an unverified simplification or allocate an unbounded offscreen surface. Renderer caches are derived and disposable; they are not a second authoritative world.

## 5. Roads, paths, junctions and bridges

Render surface material through existing road/path corridors and their actual bends, endpoints and shared junctions. Support an optional edge treatment and scale texture consistently in world units. Ordinary creators supply a reusable material recipe, not a library of mandatory straight/corner/T/X sprites.

RP-06 must demonstrate texture alignment, repeated segments, sharp turns, dead ends and T/X junctions. Define deterministic mixed-material junction behaviour, with an inspectable explicit junction override where supported. Do not infer physical connection from touching artwork or a texture seam. Any proposed junction-style record/priority must be settled by the RP-01 contract.

Bridge styles follow the existing accepted deck and carrier geometry, including supported bends and multi-interval routes. Preserve current wood/stone/iron appearance choices and allow Palette recipes to dress them or override a selected deck. Style edits never widen a physical road/deck, move abutments, change length, grant crossing permission or retire/rebuild a carrier. Visual edge overhang remains physically inert.

## 6. Water and shorelines

Style river, lake and ocean fills and their actual shorelines/island boundaries. Support plain colour and imported repeating materials, scale/orientation and opacity. Shore treatment follows accepted water geometry, including holes and overlapping water bodies, without inventing dry seams or changing wetness.

Define the water/land-side convention and visual extent of a shore treatment in the creator specification. Opacity and decorative foam, bank or fringe artwork never change a physical boundary or authorize a water crossing. Existing water/bridge editing and automatic crossing behaviour remain authoritative. Static styling is the initial scope; animation, currents, erosion, elevation and hydrology are separate future work.

## 7. Layering and visual masks

The initial fixed order is base ground, regional ground appearance, ordered decorative ground paint, water and shoreline treatment, roads/paths and their edges, bridge decks, existing building artwork, then selection/gesture/diagnostic overlays. Surface-specific details must be explicitly resolved in RP-01 and remain deterministic. A general user-programmable layer/compositing engine is not part of this campaign.

Ground paint beneath water may show through translucent water but cannot make it dry. Materials are clipped or extended according to their declared visual slot, never interpreted as collision geometry. World-, surface- and object-relative texture origins must be explicit; camera pan/zoom must not make an anchored texture swim. Whole-object and physical edits retain the documented alignment policy and user choices.

## 8. Open packs, portability and resource ownership

Proposed delivery: a versioned `mappo-style-pack` data format, distinct from the existing `mappo-asset-pack` grammar. Prefer the existing portable JSON/resource machinery for a self-contained installable file. Human authoring inputs can be a manifest plus local raster files; the built-in editor or documented packaging tool converts them to the portable representation. A ZIP reader or new runtime dependency is not implicitly authorized. RP-01 must finalize the exact envelope, extension, schema and validation rules before implementation.

A pack identifies its namespace/lineage, revision and stable logical entry keys; declares required capabilities; includes its recipes and referenced image resources; and may contain bounded plain-text creator, description, attribution and licence notes. Metadata is descriptive, not executable and not proof of licensing rights. Display names are not identity. Pack-local keys are not destination entity IDs or permission grants.

Reuse the admitted static PNG/JPEG/WebP inspection and normalized shared RGBA resources where suitable. No external file dependency survives installation or city Save/Open. Reference repeated pixels once per shared accepted resource. Every owner—including recipes, paint, templates and buildings—must participate in reference accounting, budget checks and safe retirement. Unused resources require explicit removal; referenced resources cannot be silently deleted.

Cities save the exact accepted recipes, bindings, paint source and required pixels so another user can open the file offline without installing a matching external pack. Export a selected style/collection with its dependency closure; do not leak unrelated city content, identities, geography, access or permissions. Existing illustrated building packs remain supported unchanged. Any combined export needs an explicit versioned envelope, not a reinterpretation of old bytes.

## 9. Import, updates and customization

| User choice | Required outcome |
| --- | --- |
| Import as separate collection | Allocate fresh local identities. Existing packs, bindings, custom edits and city state remain unchanged, even when names match. |
| Update an installed pack | Require matching explicit lineage, preview additions/changes/removals and affected references, preserve local customization and commit atomically after consent. |
| Resolve an update conflict | Present the old base, local choice and incoming value clearly. Default to retaining the local customization; users can explicitly accept the incoming value. |
| Remove an entry still in use | Keep the referenced accepted entry or require an explicit reviewed replacement/removal. Never produce a dangling reference or silently fall back to another material. |
| Cancel, invalid input or stale file read | Preserve accepted resources, style bindings, world records, allocation and history. |

Track installed base revision separately from local overrides so update decisions do not depend on guessing whether a value “looks customized.” Reset-to-inherited and explicit pack replacement are deliberate operations. Never auto-update, fetch remote revisions, overwrite by filename/name, mutate every instance while editing one copy, or propagate an unreviewed pack edit across the city.

## 10. Asset creator and AI handoff kit

Publish human-readable documentation and machine-readable validation for the finalized format. Include small valid examples and intentionally invalid examples with useful diagnostics. Supply surface-specific templates describing:

- Supported image format, dimensions/resolution limits, alpha handling and the physical size represented in metres.
- Seamless repeat directions, orientation, texture origin, border/shore conventions and preview examples.
- Pack identity/revision/entry keys, required slots/features, metadata and dependency references.
- Exact packaging steps, validation instructions and a checklist for import, scale, seams, transparency and readability.

A user should be able to ask, for example, “make a mossy cobblestone road material for this MappoStudio specification” and receive inputs that can be validated and packaged. The kit must also work for ordinary artists and manually authored assets. No particular AI provider, generated art style or online API is required; no claim guarantees that an assistant's first output is valid. Example imagery is intentionally small and original or appropriately licensed.

## 11. Preservation, limits and format gates

Preserve Engine F as the sole maintained graph, Schema12, the offline single-HTML distribution, every previous test, frozen build and supported existing file grammar. Do not migrate Schema11 or older saves, alter main/archive, merge, release or deploy.

No application allowance increases are authorized: entities9,216; relationships10,240; Review2M; Apply/replay4M; independent preparation/admission6M; current search/verification reserves; history32 entries/16MiB; archive20MiB and existing scanner/geometry bounds. Current raster limits remain source2MiB, maximum dimension2,048, per-image1,048,576 decoded pixels and accepted city total4,194,304 decoded pixels. Palette and existing imagery share those allowances; Palette does not receive a second image budget. Canonical chunking and exact decoded-byte validation remain.

Count style/paint records and resource dependencies honestly within applicable existing ceilings. Preflight and refusals must be understandable and atomic. A small pack fitting an empty city does not guarantee that it fits a crowded city. If the agreed representation cannot meet the limits, surface measured evidence and a bounded proposal before changing a restriction; do not quietly raise a cap or delete coverage.

RP-01 must specify exact closed records, allocator/reference ownership, permission/lock treatment, independent actual-delta verification, API/version changes and required portable feature domains. Keep existing plain saves unchanged where no Palette feature is used. Unsupported required Palette features must refuse safely before adoption; do not silently lose styling. Any further schema, permission, dependency or limit decision needs explicit review rather than inferred approval from this product contract.

## 12. Bounded implementation batches

Each row delivers a reviewable capability with focused positive/negative checks, real mounted controls where relevant, exact history/offline recovery and a recorded checkpoint. These are implementation checks, not RP-10 campaign acceptance. Preserve every earlier witness.

| Batch | Delivery and boundary | Minimum acceptance | Dependencies |
| --- | --- | --- | --- |
| **RP-01 — The Palette Foundation** | Finalize machine-readable style/pack/paint contracts, slot names, units, hierarchy/order, resource ownership, domains and authority. Implement the approved bounded foundation and validators. | Exact valid round trips; malformed/unsupported/orphaned inputs refuse atomically; inherited-slot reference results; no physical world changes; limits accounted. Resolve technical representation decisions before dependent implementation. | Owner approval; current-head evidence review. |
| **RP-02 — The Artist's Desk** | Palette collection and no-code recipe editor; simple city defaults, colour/material previews, scale/border/opacity controls, Review/Apply and reset. | Actual visible controls; preview/Cancel preserve accepted city; commit/history/save exact; plain styles need no images; invalid settings refuse. | RP-01. |
| **RP-03 — The District Tapestry** | Regional and object overrides, explicit overlapping-region order, inheritance inspection and clear-to-inherit. | City/region/object precedence; roads/water spanning boundaries; overlapping/empty slots; reorder/reset; local customization stays local; unchanged geometry/access. | RP-01–02. |
| **RP-04 — The Painted Ground** | Decorative polygon fills with selection, holes, reshape/move/restyle/remove and ordered paint layers. | Concave/multipart cases within approved grammar; physical overlap is visually supported without altering physical laws; invalid masks refuse; exact Cancel/history/offline restore. | RP-01–03. |
| **RP-05 — The Living Brush** | Continuous material brushes, world-metre size, live footprint preview and visual-only erase/removal on the selected paint layer. | One completed stroke per atomic history action; bounded sampling/masks; cancellation/stale input; overlapping stroke/polygon order; no physical erasure; no world-sized canvas. | RP-04 and approved stroke/erase representation. |
| **RP-06 — The Dressed Highways** | Road/path surfaces, edges, automatic bends/ends/junctions, mixed-material rules and bridge materials. | Real dead ends, bends, T/X joins and bridge chains; texture anchoring under camera/physical edits; unchanged widths, stations, junction identities, connectivity and crossing rights. | RP-01–03. |
| **RP-07 — The Painted Waters** | River/lake/ocean materials, shoreline/island treatments, opacity and regional appearance. | Holes, overlaps, shore-side conventions, water/road/bridge layering and bank edits; no false dry seams or altered wetness/access; exact recovery. | RP-01–03 and RP-06 interaction checks. |
| **RP-08 — Across Styled Kingdoms** | Complete portable pack/collection export and install; separate-copy import; previewed updates, conflict handling and customization preservation. | Fresh identities; dependency closure; repeated/name-collision imports; referenced removal; old-base/local/new conflicts; missing/oversized/stale files; cross-city history and offline Save/Open. | RP-01–07, sharing existing resource machinery. |
| **RP-09 — The Creator's Handbook** | Public specification, templates, pack validator/packaging guidance, original minimal examples and AI handoff instructions; focused integrated corrections. | An independently assembled example for each surface validates/imports at documented scale and repeat; actionable bad-pack diagnostics; complete no-code authoring/export/import path. No final campaign credit. | RP-08. |
| **RP-10 — The Open Atlas Qualification** | **Separately approved final campaign**, cumulative integrated editor/pack/resource/recovery qualification, performance measurements, charts and closeout. | The explicit campaign below, exact evidence provenance and mandatory aggregate. Implementation checks and mixed-run results cannot substitute. | RP-01–09 implemented; separate owner approval. |

Dependencies do not imply authority to start a row. The owner may approve named compatible batches together; retain individual acceptance and rollback records. RP-10 is never bundled implicitly into RP-09 or implementation approval.

## 13. RP-10 final qualification contract

Prepare and review the exact scene/action matrix when the implementation exists, before requesting RP-10 approval. It must include both Firefox and Chromium, representative small scenes and actual2,048-building connected, sparse and irregular/courtyard cities. Use admitted source fixtures with documented image, recipe, paint and region loads; distinguish ordinary-load and near-limit cases instead of implying every maximum can be combined.

Each cumulative mounted session loads once and then exercises the relevant city/region/object hierarchy, reordered overlapping regional styles, polygon and brush/erase edits, roads/junctions/bridges, overlapping water/islands/shores, independent object customization, portable exchange, separate import, conflict-preserving update, Cancel/refusal and complete history/offline restore. Source setup, camera navigation and harness inspection are not player edits. Count actual accepted transactions, not fixtures or API calls pretending to be gestures. Save/Open recovery within a journey is explicit and does not reset it to an earlier fixture.

Independently check candidate geometry, original physical entities/relationships, resource closure, exact pixels/recipes/bindings, retained customizations and portable re-admission. Include forged/missing/stale/foreign receipts, unsafe referenced deletion, failed updates, locked/protected targets, exhausted work/resources and cache/texture anchoring cases. A safe refusal is reported separately from an expected-positive success; never reclassify an uncompleted journey as qualified.

Measure and chart actual outcomes, stage work/headroom, resource/archive use, relevant edit/paint response and repeatable camera rendering behaviour. Label environments, loads, sample sizes and measurement scopes. Separate engine execution, input-to-canvas, frame opportunity and automation overhead; no unmeasured FPS, compositor or before/after speedup claim. If timing acceptance targets are needed, agree them before the campaign rather than inventing them after seeing results. Record the first failures and actual corrections.

Hosted acceptance requires the existing exact-source/build/input/run/attempt identity and mandatory same-run aggregate, alongside all retained earlier tests. Local or mixed-source charts are useful evidence but never a full hosted qualification substitute. Launch CI, report its actual current state and move on without waiting. Later green must be independently verified before recording final acceptance. RP-10 approval grants no merge/release/deployment authority.

## 14. CI cadence, exclusions and rollback

Routine pushes use existing change-relevant routing and Security Sentinel. Finished approved implementation batches use the established completed-batch gate; that gate does not earn RP-10's separate integrated campaign credit. Preserve16 Node shards,13 browser workers and browser max-parallel13. Owner-approved routine native browser deadline is15 minutes; Grand stays30 and opt-in. Do not wait for CI. Do not add routine jobs, change coverage or alter timeouts under this contract without a further explicit decision.

Excluded: a large bundled art library, marketplace/accounts/cloud dependencies, executable styles, animated/procedural user shaders, new physical terrain types, hydrology/elevation, free-form compositor/layer engine, automatic remote pack updates, older-schema migration, arbitrary unlimited painting, increased allowances, main/archive changes and publishing. Region styling does not authorize moving/regenerating physical objects. Existing illustrated stamps remain supported.

Every batch documents affected producers/consumers, its exact grammar/permission consequences, focused evidence, unresolved coverage, source/build identity and a reviewable revert. Previews and failures retain accepted state. A code revert must never silently reinterpret or strip a saved Palette feature; feature-domain refusal and supported-file recovery need explicit coverage. Preserve all frozen baselines and historical evidence.


## RP-01 implementation checkpoint — December 9, 2026 Pacific

Owner explicitly approved RP-01 with “All green, approved for RP-01! Carry on homie, and don't wait for CI.” The implemented foundation is [Palette format1](../../reference/PALETTE_FORMAT.md), its structural schema/example and API0.62.0. It supplies detached packs/states, retained base recipes with explicit local overrides, bounded paint source, deterministic inheritance/junction resolution and metered read-only inspection. Engine F gains one maintained module (45 total). It does not yet install/apply/render accepted city styles, expose the editor, perform updates, or earn RP-10 credit. These remain their named later batches. Full future accepted-city record integration remains an explicit RP-02/later contract; the detached v1 model is not silently admitted into city files. See [RP-01 checkpoint](../../development/checkpoints/royal-palette-rp01.json).

## RP-02 implementation checkpoint — December 9, 2026 Pacific

Owner approved The Artist’s Desk after exact RP-01 verification. The
toolbar Palette opens a city-default recipe editor and collection, with
solid and repeating materials, opacity, metre-scale tiles and border
settings. Ground fill renders in Review and after Apply. Remaining
surface materials are visible in the material preview and persist for
later surface renderer batches. Cancel, resetting a binding to built-in,
chronological Undo/Redo and offline Save/Open use accepted document state.
The accepted envelope uses the versioned city Palette domain described
in the [format reference](../../reference/PALETTE_FORMAT.md). The
[checkpoint](../../development/checkpoints/royal-palette-rp02.json)
records scope and qualification evidence.

## RP-03 implementation checkpoint — December 9, 2026 Pacific

The District Tapestry adds region and selected-object controls, explicit
regional priority, point-based inheritance inspection, scope-local
customization and clearing to inherit. Styled fills use visual masks
over accepted geometry. Scoped bindings and priority round-trip through
offline archives and chronological Undo/Redo. Detailed evidence is in
the [RP-03 checkpoint](../../development/checkpoints/royal-palette-rp03.json).

## RP-04 implementation checkpoint — December 9, 2026 Pacific

The Painted Ground adds a Ground Paint workspace for visual polygon
fills. It uses the existing map drawing gestures and bounded geometry
validation, with explicit style and layer choices, holes and separate
parts, removal, restyle, redraw, metre-based move and reviewed layer
reordering. Polygon paint saves with its required portable domain and
the existing bounded history. Brush and eraser interactions belong to
RP-05. See the [RP-04 checkpoint](../../development/checkpoints/royal-palette-rp04.json).

## RP-05 implementation checkpoint — December 9, 2026 Pacific

The Living Brush adds live world-metre brush and eraser gestures.
Each released gesture produces one reviewed transaction. Bounded
portable strokes interleave with existing polygon paints, and an eraser
clears only earlier paint in its selected layer. Exact cancellation,
crossing appearance, Undo/Redo and offline recovery are recorded in
the [RP-05 checkpoint](../../development/checkpoints/royal-palette-rp05.json).

## RP-06 implementation checkpoint — December 9, 2026 Pacific

The Dressed Highways adds world and road-relative texture controls,
cumulative polyline distance, visual corridor edges, explicit junction
materials and stable mixed-road fallback. Bridge materials follow deck
interval order. Directional tiles retain scale through bends and use
outgoing-segment overlap at sharp corners. See the
[RP-06 checkpoint](../../development/checkpoints/royal-palette-rp06.json)
for qualification evidence and the recorded corner convention.

## RP-07 implementation checkpoint — December 9, 2026 Pacific

The Painted Waters completes the fill opacity and shoreline renderer,
with land/water/center placement, island and multipart rings, cumulative
ring-distance textures, regional priority and union clipping for
overlapping water. Bank edits refresh the derived shore geometry.
See the [RP-07 checkpoint](../../development/checkpoints/royal-palette-rp07.json)
for source identity, test evidence and qualification status.

## RP-08 implementation checkpoint — December 9, 2026 Pacific

Across Styled Kingdoms adds a Style Packs dialog for selected and
collection exports, fresh-identity imports, previewed lineage/revision
updates and explicit local/incoming conflict choices. Installed base
packs, local overrides, retained removed entries and local image
resources are separately recorded. Referenced deletion refuses, and
resource closure is retained through history and offline exchange.
See the [RP-08 checkpoint](../../development/checkpoints/royal-palette-rp08.json).


## RP-09 implementation checkpoint — December 9, 2026 Pacific

The Creator’s Handbook provides public and offline bundled authoring instructions, clean diagnostic tile/edge PNG templates, a separate labeled SVG guide, a sixteen-surface starter pack, independently authored public collection examples, AI handoff text and actionable validator diagnostics. Selected pack exports can set name/authorship/license and explicitly create a fresh family identity without changing the accepted city. Existing Review/Apply, resource, physical, save and history contracts remain unchanged.

RP-08's first full run [48444083081](https://github.com/xbwtyz/Mappo/actions/runs/48444083081) failed one retained routing assertion in Node shard13; all thirteen browser lanes passed. The dependency scanner counted a semicolon followed by the word import in an RP-08 diagnostic literal as a static import. RP-09 rewords that diagnostic rather than relaxing the scanner or assertion. This failed first submission remains recorded. See the [RP-09 checkpoint](../../development/checkpoints/royal-palette-rp09.json) and [public handbook](../../reference/palette/1/creator/README.md). Local/implementation qualification does not earn RP-10 final campaign credit; its exact matrix and approval remain separate.


## Whole-pack application convenience — December 9, 2026 Pacific

Owner explicitly approved and requested pushing **Apply pack to city defaults** after the RP-09 walkthrough. The selected installed collection presents matching surfaces and explicit ambiguous-recipe choices, then uses one existing reviewed appearance transaction. Missing surfaces, regional/object bindings, paint and effective local recipes are preserved. Node and both-browser tests cover one history action, Cancel, no-op, stale city, scoped preservation and offline recovery; the actual Mossvale asset pack is also exercised locally. No grammar, engine, public API or allowance changes. See the [checkpoint](../../development/checkpoints/royal-palette-pack-defaults.json). This convenience batch does not authorize or earn RP-10 final campaign credit.
