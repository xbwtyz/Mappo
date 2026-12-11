# RCV-08C — Proposed catalogue1 contract

Review draft · December10,2026 Pacific. No runtime adoption implied.

## Decision

Keep canvas1 exactly as approved in08A/implemented in08B. Propose a separate optional city root `artwork`, required domain `mappo.canvas-artwork/1`, portable envelope5 and API0.65.0. Catalogue pixels stay in this city-local section, rather than creating physical imageResource entities merely to browse a catalogue. Explicit catalogue bindings are presentation metadata, so their assignment leaves the complete physical project unchanged. One ordinary portable city file contains everything; no catalogue export pack is introduced.

Catalogue1 stores resources, reusable entries and explicit building bindings only. There are no rules, seeds, weights, city/region art defaults, empty matching arrays, bulk-import settings or executable/remote references. A resource may be explicitly shared by several entries; definitions are not silently merged when names/pixels match. Existing physical imagery, Palette and scatter retain their own ownership.

## Closed saved state

Canonical root key order: format,formatVersion,requiredDomains,resources,entries,objects.

- format: exactly `mappo-artwork-catalogue`.
- formatVersion: exactly1.
- requiredDomains: exactly `["mappo.canvas-artwork/1"]`.
- resources:0..256 resource rows, sorted by case-sensitive ASCII key ascending.
- entries:0..256 entry rows, sorted by case-sensitive ASCII key ascending.
- objects:0..9216 binding rows, sorted by complete targetId ascending. The joint record budget, not this structural array bound, is authoritative.

Resource row canonical keys: key,imagery. Key is unique within resources,1..128 ASCII characters matching `[A-Za-z0-9:._-]+`. Imagery reuses the existing canonical `{format:"rgba8",width,height,rgba}` grammar: positive integer dimensions<=2048, at most1,048,576 pixels per image, canonical base64 chunks<=4092 characters/full3069 decoded bytes, exact width*height*4 decoded channels and existing padding/chunk rules. Do not accept a browser canvas, URL, compressed image or path in the saved state. PNG/JPEG/static WebP normalization is input tooling only.

Entry row canonical keys: key,name,resourceKey,nativeWidthMetres,nativeDepthMetres,anchor,quarterTurns,attribution.

| Field | Exact rule |
|---|---|
|key|Unique within entries; same key grammar as resources. Keys in different namespaces may coincide.|
|name|Plain well-formed Unicode text,1..256 existing string units, at least one non-whitespace character; no identity from name.|
|resourceKey|An existing resource key; no cross-domain resource lookup.|
|nativeWidthMetres / nativeDepthMetres|Finite positive numbers<=100000; negative zero refuses. No automatically inferred metres from pixel DPI.|
|anchor|Exactly `{u,v}`; finite numbers0..1. Explicit zero is positive zero.|
|quarterTurns|Nonempty array of unique integers from0,1,2,3, canonically ascending. These are manually permitted rotations, not an automatic matching rule.|
|attribution|Exactly `{author,license}`; plain well-formed Unicode strings,0..256 and0..512 units respectively. Render as text; do not execute or fetch them.|

Binding row canonical keys: targetId,entryKey,quarterTurn. TargetId is a real, unique, compatible building entity ID in the current accepted project. EntryKey must exist. QuarterTurn must be in that entry's quarterTurns. No unknown fields, optional opaque extension object, per-binding pixels, arbitrary affine matrix or physical selection reference is stored.

All-zero arrays form the valid detached empty candidate for Clear. Empty accepted artwork sections are omitted, with envelope/domain recomputed. A nonempty resource-only catalogue is valid: unused resources are visible/removable, not silently collected. Empty entries/bindings are never synthesized. Caller object order is not authoring priority. Duplicate JSON keys, unsafe names, accessors/non-data descriptors, sparse arrays, invalid UTF-8/Unicode, negative zero/nonfinite/out-of-range values and unknown domains/versions refuse before adoption. The companion schema is a precheck; contextual, decoded-pixel, metered and independent Apply admission remains mandatory.

## Derived placement and precedence

Let C be the center of the axis-aligned bounding box of all exterior vertices in the building's local geometry (all parts, holes excluded from bounds). Let entry native size be(w,d), anchor(a,b), and selected turn q. A normalized image point(u,v) maps into building-local coordinates by:

`P(u,v) = C + R(q*pi/2) * ((u-a)*w, (v-b)*d)`.

Apply the accepted building transform to reach world coordinates. Clip the image to the complete physical footprint with even-odd holes and multipart coverage. This is native-size, rotation-only placement; no contain/cover fit, independent axis scale, mirroring, warp or inferred front direction. Viewport/DPR/pan/zoom cannot alter the mapping. Reject nonfinite/unsupported derived results under existing coordinate/geometry guards. Image alpha remains exact.

Move/rotate/resize follows accepted geometry and this mapping; there is no detached editable art transform. A definition edit can affect every binding to it only after Review names those buildings. Precedence: existing attached inline/shared art, explicit catalogue binding, then saved/default procedural roof. Existing Palette ownership/compositing remains. Physical hides all artwork; Hybrid shows physical outlines. Roof-detail-off keeps explicit artwork as it does existing manual imagery. Selection/collision/access/height use actual geometry only.

## Envelope and compatibility

Envelope5 requires a nonempty artwork section and its exact domain, paired in both directions. Canvas1 may be absent or valid/nonempty with its existing domain. Existing Palette/scatter/imagery capabilities retain their current relative domain order; append the new artwork capability last. Existing scatter/canvas admission explicitly supports5 with the same required sections/domains; do not generalize to unknown future versions.

Without artwork, do not write5: retain/recompute the existing envelope1/2/3/4 required by remaining accepted content. Removing the last catalogue resource/entry/binding is a reviewed clear, and leaves08B settings intact. Supported current-schema envelopes1–4 remain accepted with no invented catalogue. Frozen08B and earlier readers safely refuse5 without replacing their city. Schema12, Palette1, scatter1, canvas1 and existing asset/image-placement pack grammars stay unchanged. No legacy schema migration or silent loss.

## Accounting and transactions

For nonempty catalogue, planned catalogue records equal1 root + resources.length + entries.length + objects.length. Add those to physical entity, Palette, scatter and canvas counts inside the unchanged9216 combined allowance. Referencing a resource several times inside this catalogue counts its decoded pixels once. Sum catalogue decoded pixels with existing physical/Palette accepted pixel accounting, without cross-domain deduplication assumptions, inside4,194,304. Each image's1,048,576-pixel bound remains. No exemption for unassigned/unused resources.

Use the existing20MiB archive,4096-token/depth/value limits,32 history entries/16MiB history bytes,6M inspection/preparation,2M Review/4M Apply, relationship/geometry/authority and all existing safeguards. Metadata/pixel scans, canonical byte comparisons, allocation/copying, history ownership and reference resolution are metered. Sharing may save actual stored bytes only when the existing history codec proves it; do not assume free history or change limits to fit a specimen.

One draft → Review → independent Apply transaction publishes the catalogue. Catalogue-only effects are exactly[] for physical records. Expected revision is required; stale/repeated Apply, bad consent, malformed input, work/storage exhaustion and replacement sessions preserve all accepted sections, allocation and history. Inspection cannot displace pending Review. Physical transactions independently recompute binding cleanup/copies in Review and Apply and store both halves in one history entry. Full Undo/Redo and Save/Open restore pixels, references, keys and deliberate bindings exactly.

Copy/replication maps bindings to created building IDs. Retirement removes exact now-invalid bindings with disclosure. A merge that would silently choose between incompatible bindings refuses until resolved separately. No fake physical effects encode catalogue consequences; named catalogue changes and work/storage impact are separate Review metadata.

Entry deletion refuses live bindings. An explicit complete candidate may unassign all named bindings and remove the entry in one review, revealing actual fallback. Resource deletion refuses any remaining entry reference. Orphan resource cleanup is explicit and reversible; never delete a Palette/stamp/physical resource. Old stamp capture with a binding requires explicit omission acknowledgement and keeps source catalogue state; there is no automatic baking or new portable catalogue pack.

## Additive API proposal

API0.65.0 retains every existing method/capability and adds:

| Method | Exact request / result |
|---|---|
|world.getArtworkCatalogueContract()|No arguments; frozen read-only proposed grammar/bounds/precedence summary.|
|world.inspectArtworkCatalogue({text})|Exactly one JSON text field; validates against accepted project and other appearance sections under fresh6M; returns read-only revision, summary/resource usage and work; no pending-review mutation.|
|edit.previewArtworkCatalogue({text,expectedRevision})|Closed full-state candidate; normal2M Review, named changes,[] physical effects and canonical byte/storage estimates.|
|edit.preview({operation:"artwork-catalogue-edit",text,expectedRevision})|Same host/path and exact semantics as the dedicated preview.|

Existing edit.apply(reviewId,[]) and edit.cancel(reviewId) publish/cancel; existing events and history APIs remain authoritative. getSnapshot may include accepted `artwork` when present, alongside its existing project/canvas. No new mutation setter, direct delete endpoint, matcher or pack export is added.

## Approval boundary

This proposal is the separate catalogue format review required by08A; it does not reinterpret the earlier approval as covering new data fields. Recommended decision: approve the bounded08C Artwork Catalogue scope, catalogue1/root-artwork/envelope5/API0.65.0 contract, C01–C12 and proposed additive existing-lane placement. Preserve every test/limit/39 workers/historical seal, use focused local checks plus required hosted qualification, push only the authorized feature branch and do not wait for hosted completion. Keep08D/08E/RCV09+ deferred; no merge/release/deployment authority.
