Owner explicitly approved this exact proposal on December11,2026 Pacific. Implementation is bounded to09C1/U01–U12; subsequent sections preserve the reviewed decisions and original planning context.

# Royal Canvas RCV-09C1 — Tracked Appearance Preset Updates

December11,2026 Pacific. Status: owner-approved09C1 contract. Implementation and exact qualification state are recorded in the development checkpoint. This review defines the first bounded09C slice. It does not authorize completion of all theme/resource updates or the remaining09B combined-theme/scatter work.

## Verified starting point and approval boundary

Clean repository xbwtyz/Mappo, branch feature/new-world-native-foundation, draft PR165 open. Local/PR head c88a3f044803f41a78a2c934f05a1b4b3cbe45c9 (09B1). Exact-source qualification48727145733 completed successfully with41/41 jobs, independently checked. Governing AGENTS.md, detailed development rules, Royal Canvas contract and approved09A/09B1 plans read. The approved Gallery split explicitly calls for a separate saved-state/API/envelope proposal for09C where needed. This document supplies it; the owner's green advances09C preparation, rather than being treated as permission to invent an unreviewed saved format.

Before:09B1 imports procedural defaults but saves no source family, revision or authorship. Its file-only metadata limitation was deliberate. Palette1 already has its own installed-base/local/newer-revision updater and keeps that behavior.

After09C1: a city can explicitly track one procedural appearance preset, retain its exact installed base and ownership paths, and review a matching newer file without losing local changes. It remains one portable city save, with a new envelope capability. This is local/offline updating, not downloading updates or an external marketplace.

|Slice|Concrete outcome|Deferred work|
|---|---|---|
|09C1, this review|Tracked procedural city-default presets, local choices, newer-file update review and exact history/save lifecycle|All pixel resources and artwork ownership|
|Later09C artwork updates|Resource/entry identity, manual/matching users and conflict-safe replacement|Separate resource/saved-format review; names/pixels never identify owners|
|Remaining09B /09D|Combined themes/scatter preset persistence; creator expansion/demonstrations|Still deferred; no implication that these were completed or approved by advancing09C|

Relative complexity: Medium–High. No renderer is replaced and no pixels are added, but provenance must participate in accepted validation, existing appearance edits and history as one atomic change.

## Focused product choices

Initial bound: one tracked procedural preset installation per city. It may own a subset of the fixed50 allowed canvas1 leaf paths. This avoids introducing competing preset priority or shared ownership in this batch. It coexists with existing independent Palette libraries and ordinary local/region/object settings. To track a different family, explicitly Untrack the old one while preserving its appearance, then install the other in a separate reviewed edit. This cap is proposed for review, not a changed existing limit or a permanent product promise.

Add controls within the existing Saved Appearance/preset workspace: Export updateable preset, Install tracked preset, Update tracked preset, Export installed base, Use installed base for selected fields, Untrack preset. Keep one active editor, existing map preview, normal Review/Apply and plain priority/masking disclosures. Existing09B1 v1 import/export remains available and untracked. No automatic adoption based on a name, file path, equal values or matching pixels.

Export updateable preset uses accepted authored city defaults and explicitly entered metadata, as09B1 does. It creates a new32-hex lineage and revision1 in the detached file, without accepted key allocation/revision/history. A fresh family is generated explicitly for a new export draft; repeating that same draft produces stable canonical bytes. Export installed base returns the exact retained canonical v2 base, including its existing lineage/revision. Authoring a later family revision is supported by the open schema/example and external file tooling; a general publisher/update-authoring UI is deferred to09D. No automatic same-family export of the city's local modifications under the original author's identity.

### First tracked installation

Accept only the proposed v2 preset format on the tracked-install route. Refuse if an installation already exists; do not replace it silently. Show current authored value or Inherited, incoming value, and Keep current / Use incoming for every supplied leaf. Use incoming is initially selected; Review makes every overwrite and newly owned field explicit. Only Use incoming paths become owned. Selecting none blocks initial installation. Applying an equal existing value may still be a real edit because ownership/base metadata is being installed.

Store the full canonical incoming file as the installed base, including unselected definitions. Keep unselected current fields exact and unowned. Do not create regional/object settings or copy a resolved screen appearance. New ownership cannot exceed the fixed whitelist; source paths never address physical records.

### Update identity

Update requires exact lineage equality and a strictly greater positive safe-integer revision. Equal/older revisions, same-revision different bytes, other lineages or unsupported domains refuse atomically. Names, authors and file names are display metadata, not identity or authority. Lineage/revision are local correlation data, not verified author signatures; the UI must not claim authenticated authorship. A file never carries consent or permission receipts.

Review compares the installed base B, current authored city value C (including absence), and incoming base N for the union of previously owned paths and incoming paths. Show added/changed/removed/locally customized/pinned rows, chosen outcome, ownership loss and potentially masked visual effects. The UI supplies one explicit closed decision per displayed path; the host independently validates every decision and derives the final fields/ownership again at Apply.

|Path situation|Default choice|Accepted outcome|
|---|---|---|
|Owned, not pinned, C exactly equals B including presence; N present|Use incoming|Set C to N; retain ownership; pinned=false|
|Owned, pinned or C differs from B, including a local reset to Inherited; N present|Keep local|Preserve C exactly; retain ownership; pinned=true|
|Owned path removed by N|Keep local|Preserve C exactly as an ordinary local default; detach this path from ownership|
|Incoming path not previously owned, including one previously opted out|Keep current|Leave C unchanged and unowned; Use incoming explicitly opts into ownership|

Use incoming explicitly clears a pin, sets the incoming value and owns the path. For an incoming deletion it means remove the city-default leaf (return to inheritance), remove empty containing objects, and detach ownership. Deletions never happen by default. Keep local on an owned path pins that choice even if the value happens to equal the new base; later updates must not infer that this explicit decision disappeared. An incoming removed path detaches in both outcomes; preserve local data unless its deletion was explicitly selected. The review labels that loss of tracking; a future re-added path is unowned and defaults to Keep current.

Advance the retained base to the exact incoming v2 file only in the same successful Apply. All-Keep can still be a real update: the installed revision/metadata advances while appearance stays exact. A legitimate update may leave zero owned paths; retain the new base and show0 tracked fields until Untrack. Initial install still requires at least one owned path. No auto-rebase, downgrade, retry or partial update.

### Local editing and explicit reset

Existing Saved Appearance edits, public canvas edits and09B1 untracked imports may change owned city-default leaves. Actual before/after leaf changes mark those owned rows pinned=true in the same transaction. Removing a field or clearing city defaults is a local reset to inheritance, not removal of tracking. Changing only regional/object settings or Palette priority must not pin city defaults. No-op value submissions do not invent local intent; explicit Keep local during update is how a user pins an equal value.

Use installed base for selected fields sets those owned fields to the current base and clears their pins, through one Review/Apply. Paths must be currently owned and present in the base; it cannot acquire unowned paths. Untrack removes only provenance/ownership metadata and preserves current authored defaults exactly, including missing fields. Neither action clears regions/objects, art, matching, Palette, scatter, physical data or viewing controls. Removing artwork/Palette libraries retains their existing reference protections.

Current canvas state may be absent when all local defaults were reset and there are no scoped settings. Tracking can still exist: missing current fields are meaningful local choices compared with the saved base. No forced empty canvas section is needed. The new tracking capability keeps the city at envelope7 until explicitly removed.

## Proposed detached format: canvas-preset2

V1 remains byte/grammar compatible and untracked. Do not reinterpret it as v2, assign it a lineage during ordinary import or silently upgrade exports.

V2 has exactly format=mappo-canvas-preset, formatVersion=2, requiredDomains=[mappo.canvas-preset/2,mappo.canvas-appearance/1], lineage (32 lowercase hex), revision (positive safe integer), name, metadata and defaults. Name/metadata/defaults retain all09B1 bounds and exact canvas1 semantics; defaults is nonempty. No null/reset sentinel, IDs, images, scopes, arbitrary merge instructions or network dependencies. Canonical ordering reuses the bounded writer/canvas canonicalizer. The companion schema copies current fields rather than widening their types/enums/ranges.

File metadata now persists only when explicitly installed as a tracked v2 base. Existing v1 imports and09A artwork files keep their file-only metadata behavior. The preview states this distinction. Raw source file paths, pending decisions, hashes supplied by callers, history, caches and transient UI data are never persisted.

## Proposed saved state and envelope

Add optional city root presetUpdates. Its exact state fields are format=mappo-canvas-preset-updates, formatVersion=1, requiredDomains=[mappo.canvas-preset-updates/1], installation.

installation has exactly base (a canonical canvas-preset2 file) and fields (0–50 owned rows). An owned row has exactly path (one literal allowed leaf-path tuple) and pinned (boolean). Paths are unique and present in the base; every component comes from the closed50-path canvas1 whitelist. Arrays sort by canonical path identity. No arbitrary property traversal, physical ID or ownership by display name. The structural schema cannot prove unique paths when different pinned values occur, or that a path exists in the base; runtime must check both.

Current values live only in ordinary canvas1 defaults. Do not duplicate them in the tracker. pinned flags survive equality with base; compare actual current presence/value as well, so a saved local difference is never lost merely because a flag is false. No silent repair/reseeding on Open.

Presence of presetUpdates requires portable envelope7 and the root required domain mappo.canvas-preset-updates/1 appended after all actually present earlier domains. Root state/domain must occur together. Envelope7 always contains this nonempty installation state; it may have zero owned paths. Canvas1 itself remains optional when empty, while the installed v2 base remains nonempty. Existing supported current-schema envelopes1–6 still open without inventing metadata. Explicit Untrack recomputes the highest remaining required envelope1–6 and removes only the tracking capability; no lossy export/open-anyway option.

Physical Schema12, canvas1, Palette1, scatter1, catalogue1, matching1 and artwork-pack1 are unchanged. Frozen09B1 must refuse envelope7/v2 files atomically and preserve its city. Save/Open, latest/previous recovery and Undo/Redo restore the exact installed base, owned paths/pins and effective canvas fields together. The city remains one self-contained file. Schema11 and earlier migration stays unsupported.

## Proposed public API:0.67.0

Existing methods remain supported. Propose these closed additions; no caller-supplied acceptance proof:

- world.getCanvasPresetUpdateContract(): immutable format/domains/path/limit metadata.
- world.inspectCanvasPresetUpdate({text}): detached v2 file inspection under6M; inspectionOnly=true and no installation authority, revision/history mutation or pending-review loss.
- edit.previewCanvasPresetUpdate({text,action,choices,expectedRevision}): action install or update; choices is one {path,decision} per displayed union path, decision keep-local or use-incoming. Initial install requires at least one incoming-owned path. Paths are literal whitelisted arrays, never dotted executable strings.
- edit.previewCanvasPresetTracking({action,paths,expectedRevision}): action untrack with exactly[] paths, or reset-local with a nonempty unique list of owned paths. Review/Apply/cancel/history/events reuse existing mechanisms and exact[] physical consent.

Generic equivalent operations are canvas-preset-install, canvas-preset-update, canvas-preset-untrack and canvas-preset-reset-local, routed through the same native host. Returned review impact names the lineage/revision/base change, changed/pinned/detached paths, canonical/history/archive cost and visual effects; it grants no physical authority. Independent Apply reparses/revalidates actual accepted metadata, current fields, decisions, bytes and revision/session.

Existing previewCanvasAppearance derives pin changes from actual owned city-default deltas atomically; it does not accept caller-written tracking fields. Existing combined Palette/canvas priority and all other editing paths preserve the tracker unless this rule changes a city default. Pure inspections remain read-only. Snapshots may include the optional immutable presetUpdates state, declared in the new API manifest. Do not bypass new metering/resource admission through a cache or a warmed plan.

## Limits, accounting and integration

Preserve all existing physical/rendering/work/image/archive/history limits and the39-worker schedule. New subordinate bounds: one installation, at most50 base leaf definitions and50 owned path rows. Exact new record charge is2+B+O: one tracking-state root, one installation/base record, B supplied base leaves and O owned rows, at most102. Count all rows even if values/pins match other content. The existing canvas fields retain their ordinary record charges; these metadata charges are additional. Joint census includes physical/Palette/scatter/canvas/catalogue/matching and tracking records, under9,216. These caps are proposed, not capacity increases.

No new pixel resources or renderer allocations. The full retained base and metadata count toward20MiB archives and canonical before/after history accounting; charge coupled canvas plus tracking bytes once each in the same history entry. Do not omit metadata from accounting or rely on pixel dedup credit. Existing32-entry/16MiB history,6M preparation/inspection,2M Review,4M independent Apply,20MiB scanner/writer, depth64/1,200,000 values/4096 token and all raw image limits remain. Small presets can still refuse in a nearly full city.

Use modular native validation/merge code and extend the existing archive, host, history and API consumers together. Do not duplicate Palette's update UI or introduce a second accepted world. Validate every saved-state/API consumer, joint census, physical-edit preservation, history replay, source/domain derivation and stamp/export omission disclosure before publication. Stamps and old packs do not gain tracker authority; exports excluding provenance must say so, keeping the source city intact. No renderer/backend/physical-law change or general optimization.

## Scene/action matrix: U01–U12

Every check runs in Firefox and Chromium, with frozen H13/T100/C1000/M2048 and bounded near-capacity fixtures as appropriate. Bind actual file/producer/input/schema/build/source/run/attempt identities and meaningful actions; planning examples earn no runtime qualification.

|ID|Scene/actions|Required outcome|Existing lane|
|---|---|---|---|
|U01|Install v2 subset; choose Keep/Use; cancel; try second family; export new family/base|Exact base/metadata/owned rows; fresh file-family identity has no accepted allocation; no initial zero-owner install or silent replacement; accepted-only export and ordinary v1 behavior|API|
|U02|Update unchanged/local/pinned/absent fields, including auto/zero/false and equality with incoming|Independent three-way presence/value oracle; pins and local intent retained; explicit incoming unpins; new/unowned fields remain opt-in|API|
|U03|Remove/re-add owned fields; opt out; update to zero ownership; explicit deletion|Default preservation and disclosed detach; no silent reset; later re-added paths unowned; reset/untrack behavior truthful|API|
|U04|Wrong/equal/older lineage/revision, hostile file/state/paths and detached inspection during pending Review|Closed grammar, strict identity/revision, path/base closure; duplicate/accessor/Unicode/unsafe data refuse; inspection never consumes a Review; no network|API|
|U05|Install/update/reset-local/untrack Review/Cancel/Apply; stale/duplicate/wrong consent; held late file read|Independent actual native admission; one revision/event/history per success; exact[] physical effects; no partial state, rebase or late ownership adoption|Law|
|U06|Saved Appearance,09B1 import and API local edits on owned fields; scope-only changes; clear defaults|Actual city-default deltas pin atomically; resets preserve owned absence; scopes do not pin; base reset clears pins; tracker/canvas commit and replay together|Law|
|U07|Styled/masked city with Palette/manual/auto art/scatter and ordinary physical edit/copy/retirement|Physical project/laws and unrelated data exact for update; physical lifecycle preserves city tracker; art precedence/inheritance/scatter identity and ownership protections remain|Law|
|U08|Current-schema1–6, envelope7, Undo/Redo, Save/Open/recovery, explicit Untrack downgrade and frozen09B1|No invented provenance; exact effective fields/base/pins replay; required-domain closure; old reader refuses without city loss; original-file metadata retained only for tracked v2|Law|
|U09|One/50 path bounds; before/at/above9,216 records, archive, history and work limits|True2+B+O accounting plus existing domains; actual meter/byte success and safe refusal, no count shortcuts/dedup/reset/raised caps or partial installation|Supplement|
|U10|Actual100/1000/2048 buildings; install/update with local choices, physical move, history/offline recovery|Actual counts, preparation/Review/Apply costs and times; independent original-law edits; no metadata bypass via warm cache; exact replay|Supplement|
|U11|Existing Palette local updates, v1 preset/artwork-pack/stamp routes and exports with tracked state|All old grammar/guards remain; no tracking authority leaks; omission disclosed and source preserved; reset/removal cannot delete unrelated resources|Supplement|
|U12|Repeated update/cancel/export/reset cycles, changed city and session viewing modes|Bounded transient state, immutable metadata and file closure; stable installed-base bytes, no raw files/choices in saves, viewing controls/physical display unchanged and no network|Supplement|

Receipt mutation negatives must reject missing/reordered/foreign/false evidence, incorrect record charges, omitted pin/absence/deletion cases, false success at a guard and incomplete actual scale/cancellation proofs. Verify semantic records and per-browser visuals where relevant, not exact cross-browser image identity.

## Qualification and implementation authority

Propose six additive groups in current lanes: API U01–U04, Law U05–U08, Supplement U09–U12 for both browsers, after every retained witness. Preserve all105 Node files/cases, prior immutable candidates/seals and receipts; register new cases/modules. Keep16 Node+23 browser lanes=39 workers within40 slots;30-minute worker walls,5-minute planner/aggregate,900-second group guards and15-second actions.

09B1 local group costs were22.2/55.1/196.0s Chromium and25.2/72.6/205.3s Firefox. These are previous local costs, not09C1 estimates or completed lane walls. Measure new groups and inspect completed09B1 full lane times before publication; if a combined lane risks its existing wall, propose reassignment rather than dropping coverage or extending deadlines.

After ratifying this concrete proposal: record bounded09C1 authority, recheck exact09B1 head/qualification, implement all archive/host/history/API/UI/census consumers with focused local checks, preserve independent admission, run U01–U12 in both browsers and strict negatives, preflight actual ordinary/completed push-range planners and unique105-file/39-worker inventory, push only the authorized feature branch/draft PR165 and launch full hosted qualification without waiting. Pending is not qualified; owner visual acceptance stays separate. No merge/release/deployment, combined-theme/scatter persistence, artwork update adoption,09D/RCV10+, GPU/optimization or individual scatter movement.

Review decision: approve focused09C1 with canvas-preset2, preset-updates1/root presetUpdates, envelope7, API0.67.0, one installation/50-path2+B+O accounting, pin-aware local-preserving rules, U01–U12 and existing-lane placement. The new persisted capability/version and initial ownership bound are the concrete decisions requiring ratification; generic09C preparation is already authorized.

Preparation validation: both review schemas self-validate; two v2 files, two tracking-state examples and two ordinary canvas1 examples pass their structural schemas. Thirteen structural refusal mutations and an independent three-way/pin/accounting calculation pass. These are document/example checks, not native implementation or U01–U12 qualification. The repository remains unchanged; no CI is launched for this proposal.
