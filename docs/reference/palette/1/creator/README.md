# MappoStudio — The Creator’s Handbook

Palette format 1 · Schema 12 · API 0.62.0 · RP-09

Create reusable ground, paving, water, shoreline and bridge styles in the offline single-file app. Open **Style Packs → The Creator’s Handbook** for bundled instructions and downloads. The public [format specification](../../../PALETTE_FORMAT.md) and [JSON Schema](../schema.json) describe the exact pack grammar. The runtime validator is authoritative; structural schema validation alone does not check every resource, capacity or canonical encoding rule.

## Start without writing code

1. Create a clean, top-down seamless image. Use PNG for transparency and exact pixels; JPEG/WebP also work. In the handbook, download the **surface template** (512 × 512 px), **edge template** (512 × 64 px), and a separate **labeled guide**. The checker artwork is deliberately simple diagnostic material, not a bundled fantasy art library. Templates and example pixels are original CC0-1.0 work.
2. In **Palette**, choose **Scope → City defaults**, **Surface**, and **Style → New style**. Name it, select **Repeating texture**, then upload the local image. Set repeat width/height in metres, offsets, rotation and opacity. Set edge width/side for edge recipes. **Review**, inspect the map, then **Apply** or **Cancel**.
3. Repeat for each desired surface. Each new style initially belongs to a local collection; multiple collections can travel together. Choose Region or a selected compatible object to override city defaults. A shared recipe edited in one scope is localized so other bindings retain their previous appearance. Use **Ground Paint** for decorative polygons, strokes and erasing with ground recipes.
4. Open **Style Packs**. Select the installed/local collection and optionally a recipe. **Export selected recipe** includes its image dependencies; **Export collection** includes effective recipes for that collection. **Export all collections** makes one multi-pack `.mappo-styles.json` file. Use **Selected export name and authorship** to set metadata for a selected pack; check **Export as a new pack family** when deriving from an example. Export all uses the installed metadata and exports every installed collection, including unbound ones: remove unwanted unbound collections first or export selected collections individually. City geography, target bindings and paint masks are excluded.
5. In another city, choose that file in **Style Packs**. A valid-file message enables **Preview import or update**. Preview checks the current city's remaining capacity. Use **Review import or update → Apply** to install; use Cancel to leave the city untouched. Installation creates available recipes but does not apply bindings. For the whole pack, select its installed collection and choose **Apply pack to city defaults**. Inspect the listed assignments, choose a recipe for any ambiguous surface, then **Review city defaults → Apply**. This is one undoable action, keeps defaults missing from the pack and preserves regional/object overrides and paint. Use Palette for individual assignments.
6. Save the styled city with **Save**. Packs carry materials; city saves carry geography, bindings and paint masks as well. Check **Undo/Redo** and reopen the actual downloaded save offline.

## Surface settings and example collection

Import [surface-examples.mappo-styles.json](surface-examples.mappo-styles.json) as separate collections. It contains sixteen independently authored packs, one per supported slot. Each has an original periodic 2 × 2 pixel checker, one image resource and one recipe. These small pixels make the format readable and scale easy to inspect. Their repeat metres match the table. The in-app starter download is a separate single-pack example covering the same sixteen slots.

| Surface slot | Default example repeat in metres | Image anchor | Example edge setting |
| --- | --- | --- | --- |
| `ground.fill` | 4 × 4 | world | null |
| `road.surface` | 4 × 4 | surface | null |
| `road.edge` | 4 × 0.5 | surface | width 0.5, outside |
| `path.surface` | 4 × 4 | surface | null |
| `path.edge` | 4 × 0.5 | surface | width 0.5, outside |
| `junction.surface` | 4 × 4 | world | null |
| `water.river.fill` | 4 × 4 | world | null |
| `water.lake.fill` | 4 × 4 | world | null |
| `water.ocean.fill` | 4 × 4 | world | null |
| `water.shore` | 4 × 0.5 | surface | width 0.5, land |
| `bridge.wood.deck` | 4 × 4 | surface | null |
| `bridge.wood.edge` | 4 × 0.5 | surface | width 0.5, outside |
| `bridge.stone.deck` | 4 × 4 | surface | null |
| `bridge.stone.edge` | 4 × 0.5 | surface | width 0.5, outside |
| `bridge.iron.deck` | 4 × 4 | surface | null |
| `bridge.iron.edge` | 4 × 0.5 | surface | width 0.5, outside |

These are suggested authoring scales, not fixed requirements. At 128 pixels/metre, a 4 × 4 m repeat uses 512 × 512 px artwork, and a 4 × 0.5 m strip uses 512 × 64 px. Setting an edge width separately controls its total visible treatment width. A texture repeat height does not change physical road width or edge width.

For roads, paths and bridge decks, horizontal U runs along the carrier; vertical V runs across it. In **Follow road / carrier**, phase accumulates from the carrier's first point. At tight bends, the outgoing segment overlaps the previous segment; strongly directional paving can show seams. The system keeps tile scale rather than bending each stone. Test a straight, tight bend, dead end, T/X-junction and mixed-material connection. Explicit junction styles take precedence; otherwise a stable incident-road rule chooses one. Junction recipes support world or object anchoring, not carrier anchoring.

Ground and water fills use **World grid**, fixed at map origin. A shore can follow each stored ring from its first vertex; phase resets for each island/part. Ring order determines orientation. **Land** extends onto dry land (including islands), **water** into the wet side, **center** splits its total width. Overlapping water masks hide internal shores. These visual treatments never change access, wetness, collisions or picking.

Keep curbs, verges and shore artwork out of the main surface tile. Tile horizontally and vertically; view a 2 × 2 repeat to find seams. Export artwork without labels, arrows, borders, grids, perspective or baked-in global illumination. Use alpha intentionally and inspect opacity against both dark and light backgrounds.

## Validation and useful failures

File selection in Style Packs uses the bounded duplicate-key-aware JSON scanner and full pack/collection validator before enabling Preview. A **Valid style file** message means standalone parsing passed; it does not prove the pack fits the current city. Preview and Apply validate contextual capacity and the full candidate document. No file content executes and no remote images are fetched.

| Diagnostic | Corrective action |
| --- | --- |
| Missing image/resource, unused resource or invalid pixel encoding | Keep all referenced resources and remove unused pack resources. Re-upload original PNG/JPEG/WebP in Palette and export again. A PNG file's base64 bytes are not `rgba8` bytes. |
| Unsupported/mismatched domains | Use the right format/version and exact domain order below; use a compatible build. Never strip required domains to force a city save into an older reader. |
| Invalid fields, duplicate JSON keys, executable/URL fields | Start with an exported file or the example. Keep the closed fields; use local pixels, not URLs/scripts. Duplicate or escaped duplicate keys refuse. |
| Invalid slot, anchor, edge, color or number | Use the table and Palette controls. Positive repeat metres; opacity 0–1 in files (0–100% in UI); rotation −180–180; lowercase `#rrggbbaa`; no negative zero, NaN or Infinity. |
| RESOURCE_EXHAUSTED | Reduce dimensions, collection count or records. The current city, existing images, history and validation work affect usable headroom. A standalone-valid pack can still be too large to install. |
| Update lineage/revision or slot conflict | Update the same lineage with a strictly higher revision. Keep logical recipe keys/slots stable; use a separate import for a different family or incompatible slot. |
| Referenced recipe/collection removal | Clear or replace all city/region/object/paint bindings first. Updates keep removed referenced recipes locally; accepting unsafe deletion refuses. |
| City or review changed during file reading | Reopen Style Packs and select the file again. Stale reads cannot commit into the replacement city. |

## Exact portable packaging

A pack root has exactly `format`, `formatVersion`, `requiredDomains`, `lineage`, `revision`, `name`, `metadata`, `recipes`, `resources`. Names do not identify installations. Use a new random 32-character lowercase hexadecimal lineage for a new authored pack family; preserve it and increase the positive integer revision for later updates. Do not publish a customized example under its demonstration lineage. Logical keys are stable identifiers within a pack and must follow the specification's restricted grammar. Metadata contains exactly author, description and license; set them to your own authorship and the actual rights you can grant. In **Style Packs → Selected export name and authorship**, set the pack name, author, description and license. Check **Export as a new pack family** once to generate a fresh lineage when deriving your own family from a starter or another pack. Export, then reimport that file as your working family; later exports preserve its lineage when the checkbox is off. These export fields affect selected collection/recipe downloads, not the accepted city or Export all collections. For later revisions, set a higher export revision and keep the family identity. The complete creation, metadata, packaging and installation workflow needs no JSON editing.

Solid-only packs require `["mappo.palette/1"]`. Image packs require `["mappo.palette/1","mappo.imagery/1","mappo.shared-imagery/1"]`. A multi-pack collection has exactly:

```json
{"format":"mappo-style-collection","formatVersion":1,"requiredDomains":["mappo.style-collection/1"],"packs":[{"format":"mappo-style-pack","formatVersion":1,"requiredDomains":["mappo.palette/1"],"lineage":"11111111111111111111111111111111","revision":1,"name":"Minimal ground","metadata":{"author":"","description":"","license":""},"recipes":[{"key":"ground","name":"Ground","slot":"ground.fill","material":{"kind":"solid","color":"#d8decfff"},"opacity":1,"edge":null}],"resources":[]}]}
```

The complete color-only example above is importable; the downloadable public collection also includes image resources for all sixteen surfaces. Resources use canonical `{format:"rgba8",width,height,rgba:[...]}` raw RGBA byte chunks. Do not put compressed PNG/JPEG/WebP bytes in `rgba`. The app normalizes source images and writes the correct chunks; export only the resources used by the exported recipes. The `installed`, `overrides`, `retained` and local `resources` library fields belong to city Palette state, not pack roots.

Limits remain: source image 2 MiB; each side 1–2048 px; at most 1,048,576 decoded pixels/image; all city imagery shares 4,194,304 pixels; at most 9,216 combined physical/Palette records; at most 20 MiB per archive/collection. A 2048 × 2048 image exceeds the pixel allowance despite its permitted side lengths. Record accounting includes a pack/library, each recipe and resource, style-binding rows and paint sources. Other scanner, work and history limits also apply. Limits are ceilings, not a promise that all maxima fit simultaneously.

Updates preview previous base, local and incoming recipes/pixels. Keep local is the default for customized entries; accepting incoming is explicit. A referenced removed recipe remains local. Installation and updates are normal reversible Review/Apply transactions. Earlier readers refuse required unsupported city feature domains, including `mappo.palette-updates/1`; no old-save migration is provided.

## AI handoff — copy and customize

```text
Create artwork for MappoStudio Palette format 1.
Surface slot: road.surface (make road.edge separately if requested).
View: exact overhead / top-down; no perspective.
Style/reference: [describe style and attach references you have rights to use].
Dimensions: 512 × 512 px. Repeat: 4 × 4 metres (128 px/metre).
Coordinates: U/horizontal along road, V/vertical across road.
Palette: [colors]. Alpha: [opaque or transparent requirements].
Create a seamless repeat horizontally AND vertically.
No baked-in curb, verge, labels, arrows, border, grid, cast shadows or fixed lighting.
Optional edge: separate 512 × 64 px strip repeating over 4 × 0.5 m.
Deliver clean PNG artwork; show a 2 × 2 seam preview separately.
I will upload the clean artwork in Palette, set the repeat metres, then export a style pack.
For follow-carrier materials, tight bends can show segment overlap seams;
prefer a pattern that remains attractive under those overlaps.
```

For ground and water fills replace the slot and use world anchoring. For a shore specify land/water/center, visual width and ring-direction behavior. For a bridge specify wood/stone/iron and deck/edge separately. Generated artwork still needs human seam/scale/rights review; a pretty preview alone is not a validated Mappo pack.

## Acceptance and limits

RP-09 checks each independently assembled surface example by validating, importing and binding it through the actual UI at the documented repeat size. It also checks template downloads, a no-code image upload/export/import journey, actionable invalid-file refusal and offline Save/Open in Firefox and Chromium. Existing physical/rendering witnesses remain required. These creator checks do not claim the separately approved RP-10 large-city integrated campaign, nor authorize publishing/merging MappoStudio.
