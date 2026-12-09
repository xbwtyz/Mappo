# Royal Imagery — The Painted Kingdom

Owner approved the four-batch contract and RI-01 after RFS-03. This supersedes the earlier reference-underlay-first proposal. Preserve every existing test and limit, Schema12, F and the offline single-file distribution. No merge, release, deployment, older-save migration or main/archive/history changes.

## Governing promise

The polygon controls world interaction; the image controls appearance. They never have to match. A castle facade can cover a rectangular footprint, and a broad canopy can cover a small physical shape. Collision, water interaction, access/frontage and picking use only physical geometry. Alpha pixels and artwork overhangs grant no physical rights. Selection exposes the actual footprint. Full imagery is visible by default, including across footprint holes; optional clipping is a later explicit appearance setting.

| Batch | Player result | Qualification |
| --- | --- | --- |
| RI-01 — The Painted Footprint (approved) | Import a static PNG/JPEG/WebP, review attachment to an existing decorative/functional building or draw a new decorative polygon footprint with the image. Remove/replace artwork. Portable city Save/Open is included now. | Real decoded files, rendered overhang, physical-only picking, transparency, canceled/invalid/stale inputs, original-law refusals, exact history/persistence in Chromium and Firefox. |
| RI-02 — The Artist's Hand | Independently offset, rotate and size artwork, change opacity, optionally clip it; edit physical footprint separately. Whole-object transforms carry both. | Irregular/courtyard geometry, independent visual/physical edits, visible controls and exact history. |
| RI-03 — The Illustrated Collection | Image-bearing decorative/functional stamps preserve artwork alignment and building settings, using existing frontage/access workflow. Shared resource storage and independent copies. | No silent image loss, independent copies, verified destination access, safe customization and resource ownership/deletion. |
| RI-04 — Across Painted Kingdoms | Portable image-bearing stamp packs and completed campaign qualification. | Cross-city/adversarial exchange, offline restoration and cumulative actual2K editing in both browsers, retaining every previous witness. |

Only RI-01 implementation is currently authorized. Later batches retain their separate implementation boundaries.

## RI-01 representation and bounds

Source files are inspected before browser decoding. Support static PNG, JPEG and WebP only; refuse SVG, executable markup, animated PNG/WebP, unsupported headers, oversized/truncated files and decoding failure. Source files are bounded to2MiB, each dimension to2048 pixels and each image to1,048,576 pixels. These are new conservative image allowances, not increases to any existing limit. Header dimensions are checked against the decoded result (including permitted JPEG orientation swaps).

Normalize decoded artwork to portable RGBA8 pixels. Persist no browser Blob URL, network URL, compressed file metadata, executable content or external resource reference. Accepted imagery is a closed building payload field `imagery:{format:'rgba8',width,height,rgba:[...]}`. Canonical base64 chunks contain at most4092 characters so quoted tokens remain inside the unchanged4096-token archive bound. Every chunk, padding bit and total pixel byte count is validated. Normalization records the browser-decoded visible pixels and alpha; original compressed file bytes and ancillary metadata are not retained.

Initially pixels belong directly to the building; RI-03 introduces shared image resources. Total accepted decoded pixels, counting every materialized building copy, cannot exceed4,194,304 pixels (16MiB RGBA). The current renderer prunes obsolete decoded canvases and retains at most that accepted total. One pending imported image/thumbnail is separately bounded to the per-image allowance. Source decoding and temporary buffers are bounded; this is not a claim about total browser heap. All bytes still count within the existing20MiB archive and32-entry/16MiB history budgets, and every operation retains its ordinary work allowance. Maximum image dimensions do not guarantee that every maximum-size edit fits every city's remaining allowance.

Schema12 city format2 requires `mappo.imagery/1` whenever a building carries artwork. Missing/unknown required features refuse safely in older readers. Plain saves retain their grammar. Save/Open and history preserve exact accepted pixel chunks. Delete/remove drops the building's live image ownership; retained Undo records continue to count within ordinary history storage. No unmetered persistence side store exists.

## RI-01 workflow and authority

The Collection offers Import image, a decoded thumbnail and dimensions, Review attachment to selected building, Draw new physical footprint, Review image removal and Discard imported image. Importing/decoding alone never changes the city. Drawing records actual visible canvas vertices; E opens one ordinary Review, and Apply commits the building and pixels atomically. Escape cancels drawing. New polygons initially create decorative buildings; use an existing functional building to retain its established access and geometry. RI-03 adds illustrated functional-stamp construction.

Attach/remove use the existing original manual reshape authority and full independent actual-delta verification. New polygon creation uses existing creation scope and geometry/relationship laws. No permission is inferred from pixels or a template. Attached imagery may be a per-copy appearance on a linked building without changing template footprint/function/entrance rules. Existing moves, rotations, resize and duplication preserve materialized pixels; full-scene admission still enforces total resource bounds.

RI-01 fits the full artwork, preserving its aspect ratio and covering the physical footprint's local bounding box. It can overhang arbitrarily and is not clipped to outer rings or courtyard holes. Local placement follows the building pose; ordinary resize refits the artwork to its changed local bounds. RI-02 replaces that initial fit policy with explicit independent alignment controls. Visible image pixels never expand picking, camera/physics bounds, access or collision geometry. Transparent pixels reveal the world rather than the physical building fill. Selected physical outlines/handles render above the artwork.

Image-bearing stamp capture refuses clearly until RI-03, avoiding a stamp that silently drops artwork. Ordinary pre-existing image-free capture/export/import remains intact. Named source files are displayed as text, never interpreted as markup. Delayed reads bind to the accepted view; replacement, cancellation or a changed accepted revision makes the pending completion stale. Failure never partially attaches pixels, allocates a building or consumes accepted history.

## Acceptance and CI

Retain every earlier Collection, functional2K, law, water and bridge witness. Add exact source/build/run/attempt-bound RI-01 receipts to the existing law browser lanes and same-run aggregate. No lanes, shard counts, parallelism, work/search/inventory/history/archive/geometry limits or ten-minute browser timeouts change. Keep all prior API directories and frozen build hashes. API0.58.0 adds three closed requests and imagery capability labels. Launch the completed-batch qualification once and do not wait for hosted CI; local success is distinct from hosted qualification.
