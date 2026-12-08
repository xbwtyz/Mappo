# Royal Imagery — owner-requested future image-file support

Status: explicit roadmap direction, not implemented and not authorization for an image importer or save-format change. Owner request: eventually import image files and use them in the editor; add native asset import/export to the Royal Assets contract now. Recorded after Royal Law II, on the Schema12 development branch.

## Relationship to the existing roadmap

Open Kingdom OK-5 already proposes custom assets/style packs with declarative, bounded, validated portable data and offline packaging. Constitution D40/D41/D94 require reusable definitions, independent customization and portable assets; they do not specify a raster-image importer, and D94 does not require an arbitrary binary resource system. Royal Imagery makes image-file use an explicit future feature track instead of treating that broad wording as an implemented or scheduled importer. [Royal Assets](royal-assets-contract.md) remains the immediate native geometry-asset contract.

## Proposed feature progression

| Stage | User-facing result | Boundary |
| --- | --- | --- |
| RI-IMG01 — Reference images | Import a local image as an editor reference/underlay; position, rotate, scale, adjust opacity, show/hide and lock it for tracing. Calibrate image scale against metres. | Pixels are a visual reference; they do not automatically create valid roads, buildings or physical boundaries. Decide whether a reference is workspace-only or travels with the project before implementation. |
| RI-IMG02 — Image stamps | Register a local image as a reusable visual asset and place independently transformed copies, including transparency. | Shared image resource, independent instance IDs/poses; visual appearance is separate from any explicitly authored collision/access footprint. No automatic geometry inference. |
| RI-IMG03 — Textures and styles | Use imported imagery in approved surface/appearance roles through portable style packs. | Geometry, authority and functional relationships remain authoritative. Each supported mapping/rendering role needs a bounded contract. |

These stages are a proposed order for the requested product direction, not approved implementation batches. First candidate file types are PNG, JPEG and WebP. Other formats, animated imagery, SVG and 3D models need explicit separate handling decisions; no executable image/markup loader is implied.

## Resource and persistence contract required before coding

- Define supported formats and decoding behavior, dimensions/pixel-memory bounds, total retained bytes, resource identity, duplicate handling and provenance.
- Retain the existing project/archive/history/entity/work limits unless the owner explicitly approves a separate change. Image bytes and derived resources cannot become an unmetered side store.
- Define whether resources are embedded in the portable project/asset pack or explicitly referenced locally. Target self-contained offline save/export; no runtime network dependency or broken external resource links hidden behind successful loading.
- Define the exact relationship between reference layers, reusable image definitions, placed visual instances and optional physical footprints. Do not treat opaque/transparent pixels as building geometry or access authority.
- Define required/optional resource semantics, unsupported/missing/corrupt resource refusal, preview/cancel/commit/history behavior, and safe format-version compatibility before altering persistent data.
- Qualify actual file import, transformations, selection, transparency/opacity, deletion, shared-resource preservation, Undo/Redo and portable Save/Open in Chromium and Firefox, alongside all retained tests. Measure rendering and decoded memory instead of promising performance.

## Owner decision at the implementation boundary

Bring a bounded image-resource contract and the first chosen workflow (reference underlay or visual stamp) for review after the native Assets foundation. No image decoder, resource persistence, new numeric cap, runtime feature, executable extension, merge, release or deployment is authorized by recording this roadmap entry.
