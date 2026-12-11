## Owner approval recorded December 10, 2026 Pacific

Approved focused RCV09A, artwork-pack1, G01–G12 and existing-lane placement; all tests/limits retained, later batches deferred, focused local checks and launch CI without waiting. Exact08E baseline6ab9b3dc independently passed41/41 jobs in48720095755 before implementation. The original review snapshot below is historical context.

# Royal Canvas RCV-09 — The Royal Gallery

Status: proposed for owner review; no implementation authorized. Prepared December 10, 2026 Pacific. This is a deliberately split campaign. The first implementation proposal is 09A only: portable building-art packs. Later slices are a roadmap, not authority to implement the whole Gallery.

## Verified starting point

Repository xbwtyz/Mappo, branch feature/new-world-native-foundation, draft PR165. Local and remote head:6ab9b3dc21305edfe53206ef3c25bd1375b25d1f (08E). Qualification48720095755 most recently showed40 successful jobs,1 unfinished, no observed failures among41 jobs; final aggregate outstanding. This is not qualified. Recheck exact head and all required jobs before dependent implementation/publication; fix any08E fire first. Preparing this proposal does not require waiting.

Read governing AGENTS.md, detailed development rules, Royal Canvas contract, current Palette specification and artwork/matching implementation. Preserve Engine F physical authority, one portable city save and dependency-free offline HTML. No commits, push, CI dispatch or runtime edits for this review document.

## Why split the Gallery

Surface packs already exist: Palette1 imports/exports individual packs or collections, preserves dependency closure, supports local customization and reviewed newer-revision updates, and applies selected surface defaults. Rebuilding that system would duplicate working functionality.

What is missing is exchange for newer building artwork, procedural settings, matching and scatter presets, followed by coherent theme/update/creator workflows. Those have different reference and persistence problems. Reusable art can ship before combined-theme transactions and update tracking.

|Slice|Bounded user outcome|Separate gate|
|---|---|---|
|09A — Portable Artwork|Export selected catalogue entries with their required pixels; import them into another city as unassigned entries|The focused scope, new detached artwork-pack1 grammar below, G01–G12 and lane placement|
|09B — Theme Presets|Combine existing Palette materials with reviewed procedural defaults, matching-rule templates and scatter presets; partial/combined theme selection|Separate exact format, dependency and application contract; no source-city regions, painted strokes, suppressions, physical stamps or automatic placement transferred|
|09C — Safe Theme Updates|Persist pack ownership/base/local/incoming identity; review conflicts while retaining local edits|Separate saved-state/API/envelope proposal if needed; reuse Palette update behavior, do not silently generalize its ownership model to catalogue data|
|09D — Creator Desk and Demonstrations|Expanded creator briefs/specifications, validation examples and two or three lightweight demonstration themes|Separate bounded UX/content scope after supported formats settle; extend the existing handbook|

09B may need a format-only subdivision once its concrete model is reviewed. C46 tag matching, regional matching, a marketplace, animation and individual scatter movement are not implicitly added by this plan. RCV10 optimization, RCV11 feasibility/export and RCV12 independent final qualification retain their own approvals.

## Focused09A scope

Before: catalogue entries and pixels travel inside a whole city save;08E imports multiple raw images, while old Style Packs carry surface recipes.

After: select reusable building-art entries, export one artwork pack, then import that file into another city without bringing the original city, assignments or rules along. The destination keeps its own geometry and existing appearance. Imported art is available for existing manual assignment or a separately reviewed matching-rule edit.

### Export

Add Import artwork pack and Export selected artwork in the existing Artwork catalogue workspace. Reuse current Palette/Style Packs navigation; no second gallery manager. The export selection is session-only and starts with the current entry selected; allow explicit multiple selection or Select all entries. An empty selection blocks export. Export only accepted catalogue content; finish/Cancel a dirty or reviewed edit before exchange.

Export the selected entry definitions and the exact transitive resource closure. A shared resource referenced by several selected entries appears once. Preserve entry names, metre dimensions, anchors, allowed quarter turns, attribution, resource sharing and canonical RGBA. Exclude unselected entries, unused resources, assignments, rules, IDs from the physical project, region geometry, paint/scatter sources, camera, history, pending imports and unrelated art domains. This is reusable artwork exchange, not a city/template export. Optional file-level authorship fields are entered explicitly and never filled from the city name or user identity.

Use a single UTF-8 .mappo-artwork.json file with normalized rgba8 data, using existing bounded JSON parsing/writing. Export does not change accepted revision/history, allocate accepted keys, or trigger worldChanged. Same accepted selection and metadata produce identical canonical bytes. Export a captured accepted revision; discard/ask to export again if the city changes during preparation. Do not silently save partial output after failure.

### Import

Choose one artwork-pack file; validate its closed structure, canonical pixels, unique keys, closure and cumulative costs before allocating preview rasters. Show file name/metadata, entry/resource counts, pixels, destination totals and the explicit statement: imported entries are unassigned; rules and city settings are unchanged. A focused entry swatch may reuse the catalogue preview; no additional multi-image decoder or32-file queue.

Import the whole validated pack as one candidate.09A does not include per-entry exclusion during pack import: choose a subset when exporting, or Cancel and obtain a smaller pack. No automatic splitting, downscaling, truncation or partial installation. Malformed/dangling/unused resources refuse the entire pack.

Allocate fresh destination-local entry and resource keys through a deterministic collision-safe mapping. Rewrite only references internal to the incoming pack. Preserve sharing inside it. Existing destination records and references retain their keys/bytes. Equal names, source keys or pixels never authorize replacement or cross-pack deduplication. Importing the same file twice creates two separate sets and counts both costs.

One existing previewArtworkCatalogue({text,expectedRevision}) and independent Apply with exact[] physical consent accepts the full combined catalogue. One revision, worldChanged event and history step. Cancel, stale/repeated Apply, replaced city, competing accepted edit, resource exhaustion or wrong consent leaves accepted Snapshot/history exact. No direct mutation path or bulk API. Reuse one active editor and existing safe deletion/replacement controls, including disabled-rule reference protection.

### New detached file contract proposed for ratification

09A introduces artwork-pack1 only. It does not reinterpret mappo-style-pack1, mappo-style-collection1, catalogue1 or illustrated stamp packs. It proposes no city-envelope, Schema12 or API0.66.0 change. Future public convenience methods require their own explicit API proposal.

The exact required root fields, in canonical order, are:

|Field|Proposed value/meaning|
|---|---|
|format|Exactly mappo-artwork-pack|
|formatVersion|Exactly1|
|requiredDomains|Exactly ["mappo.artwork-pack/1","mappo.canvas-artwork/1"] in that order|
|name|Nonblank display name, at most256 characters|
|metadata|Exactly author, description, license; plain strings up to1024 characters each, empty allowed|
|resources|1–256 ordinary catalogue1 resource records, unique resource keys|
|entries|1–256 ordinary catalogue1 entry records, unique entry keys|

Reuse the exact existing catalogue1 resource/entry definitions, units and canonical imagery rules. See accompanying MappoStudio-RCV09A-Artwork-Pack.schema.json and MappoStudio-RCV09A-Artwork-Pack.example.json. Unknown fields, unsupported versions/domains, duplicate/escaped/unsafe JSON keys, invalid Unicode, accessors, sparse arrays, nonfinite/negative-zero numbers, bad base64 or mismatched pixel lengths refuse. Keys __proto__, constructor and prototype refuse even if a structural schema accepts their characters. Every entry resource exists; every exported/accepted pack resource is referenced. Canonical arrays sort by key; quarterTurns sort numerically. Identical names/pixels remain legal independent resources. The JSON Schema is an authoring precheck, not the runtime semantic validator. Preparation checks: schema self-validation, one positive example and five structural refusals passed; the example’s resource/entry content also passes the existing catalogue validator. The new pack runtime and G01–G12 remain unimplemented and unqualified.

No objects, matching rules, Palette, canvas, scatter, world, target IDs, scripts, URLs to fetch, external files, ZIPs, SVG, animation or compressed image codec fields are accepted. Plain attribution text is displayed inertly; it never initiates a request. Pixel normalization has already happened in the producing catalogue, so the raw-image2MiB compressed-input rule is not a20MiB JSON-pack limit. All decoded imagery limits still apply.

Pack name and metadata are exchange-file information shown on import. Only entry-level attribution and ordinary resource/entry fields persist in the destination catalogue; the existing catalogue has no pack-level provenance field. Do not silently overwrite entry attribution from file metadata. Display this distinction before Review.09A does not promise that file-level metadata survives city Save/Open/re-export. Re-enter it on export; retain the source pack if it is needed. Authors can put enduring image permissions in entry attribution now. Family/revision tracking and automatic updates for artwork are deferred to09C, which must propose persisted provenance. Format version1 is a grammar version, not an update revision. Existing Palette lineage/revision tracking remains fully supported.

An08E build safely rejects this new file at its supported importers without changing its city. A09A build must continue accepting all currently supported Palette/stamp packs through their existing routes.09A city saves remain ordinary envelope5/6 content and must open in the frozen08E build with exact catalogue fields/pixels. Opening a queue or cancelling never upgrades a city; adding the first catalogue uses existing envelope5, and matching cities retain6. Schema11 and earlier remain unsupported.

## Limits and technical approach

Relative complexity: Medium. Exchange and key remapping are new; pixels, catalogue validation, previews, history and city storage already exist. The main risks are exporting excess data, mapping collisions/shared references, misleading provenance and combined history/archive admission. This scope avoids new multi-domain transactions and persistent update ownership.

Implement bounded pure pack parse/validate/canonicalize/export/remap helpers plus controls in the existing catalogue. Reuse the archive scanner/writer, structural definitions, catalogue semantic checks, resource preview and existing Review/Apply; do not use a second JSON parser or require external runtime dependencies. Meter scanning, selection/closure, sorting, key mapping and full candidate validation. Any need to exceed a current budget is a blocker to report, not permission for a workaround or new allowance.

|Allowance|Preserved bound|
|---|---|
|Entries/resources|256 each including pre-existing destination content; this is a ceiling, not a promised256-entry success case|
|Image|2048 per dimension;1,048,576 pixels each; canonical rgba8 chunks4092 characters|
|Combined pixels|4,194,304 across existing physical imagery, Palette and catalogue; internal resource sharing counted once, separate imports/domains counted independently|
|Records|9,216 combined; each new entry/resource and any first catalogue root counted|
|JSON/archive|20MiB input/output, depth64,1,200,000 values,4096 token allowance; candidate city archive independently admitted|
|Preparation/export|Existing6M preparation meter per action; no reset between parsing/remapping and candidate construction|
|Review/Apply|Existing2M/4M; independent actual combined-state validation|
|History|32 entries/16MiB; full catalogue before/after costs, including existing art|
|Preview|One focused preview and existing bounded scratch ownership; no pack-wide full-size raster cache, no network|

The32 raw-file picker ceiling belongs to08E, not the number of entries in one JSON artwork pack. Qualification must demonstrate32 modest entries; larger packs may safely refuse under existing budgets. Do not raise a limit to make the matrix pass. A tiny import may still fail when existing full-state catalogue history is too large; explain the actual blocker and preserve the city.

## Scene/action matrix — focused09A

G01–G12 are twelve checks for this batch, not twelve implementation batches. Every row runs in Firefox and Chromium, with producer/file/input hashes and exact accepted-state comparisons. Use frozen H13 close, actual T100/C1000/M2048 inputs from08E, the existing shared-resource/manual/disabled-rule fixture, and synthetic bounded pack fixtures. Freeze exact assets and scenes during implementation; no invented successful evidence at planning.

|ID|Scene and actions|Pass criteria|Existing lane|
|---|---|---|---|
|G01|H13; export one entry, explicit subset and all32 modest entries; repeat export|Correct selected definitions and complete resource closure; stable canonical bytes; empty selection blocked; accepted revision/events/history unchanged|API|
|G02|Export two entries sharing one resource plus independent equal-pixel resources|Shared resource appears once; independent resources stay distinct; all keys/names/settings/alpha match independent byte oracle; zero unused resources|API|
|G03|Import into another city with colliding entry/resource keys and equal names; import the same file twice|Fresh deterministic destination mappings, preserved incoming sharing, exact existing catalogue/rules/assignments; no replacement/dedup; new entries unassigned|API|
|G04|Import near-valid malformed/future packs and adversarial JSON|Unknown fields/domains/versions, duplicate keys, unsafe keys, bad Unicode/base64/pixel lengths, dangling/unused resources and executable/remote payloads refuse atomically with useful reasons; no fetch or accepted mutation|API|
|G05|Valid pack import; Review/Cancel, Apply, wrong consent, repeat/stale Apply and competing API edit|Existing catalogue path used; independent validation; exact[] physical consent; one revision/event/history step only after successful Apply; no stale publication|Law|
|G06|City with manual bindings, enabled/disabled rules, attached art, Palette, scatter and saved settings|Existing physical project and all unrelated domains byte-equivalent; old rule outcomes unchanged, no rule insertion, accepted in-use removal still refuses; existing safe explicit resource removal and Undo work|Law|
|G07|Supported current envelopes1–6; import, Undo/Redo, city Save/Open; load in frozen08E|Queue/file metadata not accidentally saved; ordinary catalogue fields/entry attribution exact; unchanged envelope transitions; frozen08E reads accepted new content; no grammar migration|Law|
|G08|Existing Palette1 packs/collections, reviewed newer-revision local customization, illustrated stamps; wrong-importer artwork pack|All old routes and protections retained; unfamiliar artwork pack refuses safely in frozen08E/other importers; no reinterpretation, stripping or city loss|Law|
|G09|Below/at/above image dimensions/pixels, pack byte/token/depth/value and256 entry/resource bounds; staged preview/cancel cycles|Real bounded scanner/semantic/cost witnesses; reject before unnecessary raster allocation; correct internal-sharing counts; focused preview releases; no URL/bitmap/queue retention or network|Supplement|
|G10|Destination near9,216 records/4,194,304 pixels/20MiB archive; heavy catalogue history;32 small-entry positive case|Actual metered success and refusal at relevant stages; no partial output/install, no budget reset, raised cap, silent split or downscale; failed operation keeps Snapshot/history exact|Supplement|
|G11|Actual100/1000/2048 buildings; import32 small entries, ordinary physical edit, Undo/Redo and offline Save/Open|Actual counts and per-action work/timings recorded; physical laws/gestures/matching/art precedence preserved; exact appearance recovery, no auto-assignment|Supplement|
|G12|City with sentinel secrets in names, target IDs, geometry, Palette art, scatter sources, assignments and queue; export selected art to clean city|Independent export whitelist proves no unrelated city data leakage; only explicitly selected artwork/entry attribution and user-entered metadata travel (the whitelist excludes source fields, not incidental words voluntarily included in selected names/attribution); file-level provenance limitation shown honestly; accepted source/destination otherwise exact|Supplement|

Per-browser semantic/pixel oracles are authoritative; cross-browser exact image equality is not assumed. Mutation-negative receipt tests must reject every missing/reordered/foreign-source/false-success row, changed allowances, fabricated success on refusal and incomplete scale/ownership evidence. Schema checks alone do not earn any of these runtime passes.

## Lane placement and qualification

Propose three new groups per browser in existing lanes: API G01–G04; Law G05–G08; Supplement G09–G12. Append after all retained work, not as a replacement. Keep16 Node+23 browser workers=39 within the40-shard allowance,105 existing Node files and every case, historical immutable build/reference and earlier receipt. Add targeted Node cases in existing registered workbench/archive cohorts and register all added UI modules/cases.

Retain30-minute worker walls,5-minute planners/aggregate,900-second new-group/RP10 guards and15-second browser action deadlines.08E new groups measured18.7/42.4/153.3s Chromium and26.0/51.7/172.3s Firefox (API/Law/Supplement). These are prior local costs, not09A estimates or full hosted totals.09A has no runtime measurements yet. Before publication inspect completed08E lane walls and add measured09A group costs; if a combined lane risks the existing wall, propose a concrete reassignment for approval. Do not drop coverage or silently change deadlines.

Use focused local development checks and the new matrix only; do not duplicate the entire hosted suite locally. Verify exact prior qualification and artifact identity, then preflight checked-in ordinary/completed planners on the actual push range and unique105-file/39-worker inventory. A completed implementation affects catalogue/history and requires the full same-source/run/attempt hosted gate via native-batch. Push only the authorized feature branch and launch without waiting; pending is not qualified. Owner visual review supplements automated evidence.

## Approval boundary and next action

This proposal includes09A's exact detached format decision and implementation scope so an explicit approval can authorize that bounded work without repeated routine permission requests. The accompanying structural schema and example are review drafts, not runtime adoption or qualified packs. On approval: first verify08E, record the approved09A grammar/limits/matrix, implement only09A, generate canonical developer schema/examples, run focused checks, preflight, push and launch qualification without waiting. If implementation requires new persisted fields/API/format/budgets beyond this proposal, return with the concrete change before adopting it.

09B–09D, full portable themes, procedural/scatter/matching exchange, artwork update lineage, creator expansion/demos, bulk replacement/assignment/deletion, folder imports, regional/tag matching, scatter movement, GPU/optimization, merge/release/deployment remain deferred.09A completes artwork-only exchange, not the whole Royal Gallery or Royal Canvas.

Recommended approval:

> Approve focused RCV-09A Portable Artwork as written: artwork-pack1 and its schema/example, export selected entries with exact resource closure, one atomic unassigned import through existing catalogue Review/Apply, G01–G12 and the proposed existing API/Law/Supplement placement. Preserve Schema12/catalogue1/matching1/envelopes1–6/API0.66.0, every test and limit and39 workers. Use focused local checks, verify08E, push only the authorized feature branch and launch CI without waiting. Keep09B–09D and later campaigns deferred.
