# Royal Canvas RCV-09C2 — Tracked Artwork Updates

December11,2026 Pacific. REVIEW PROPOSAL ONLY. No runtime, repository edit, commit, CI launch or later-batch implementation is authorized by preparing this document.

## Starting point

Repository xbwtyz/Mappo; feature/new-world-native-foundation; draft PR165. Exact head a4fecae3e884f0be29fda68a40ae79b54a806b17 passed all41 jobs, including the aggregate, in qualification48837417213 (https://github.com/xbwtyz/Mappo/actions/runs/48837417213), independently checked during preparation. The09C1 correction changed qualification references only; its HTML remains SHA256 4dfc9d163c37f5bf8b86b283c7c45f6115f0bbbfd82cd7c3fb0a35acd8b6d998. Read governing AGENTS.md/development policy, Gallery split,09A/09B1/09C1 contracts and current catalogue/matching/pack definitions.

Existing09A artwork packs import fresh, unassigned catalogue entries. They do not install update ownership.09C1 tracks procedural appearance defaults, not pixels.09C2 proposes a separate bounded artwork updater; it does not claim completion of the entire Gallery.

## Outcome and deliberate bounds

Install a tracked artwork pack, then review a newer file from the same family. Keep local artwork by default when it was changed, preserve destination entry identities used by buildings/rules, and accept selected incoming definitions/pixels as one reversible edit.

One tracked artwork family per city, independent of the one09C1 appearance-preset family. At most32 source entries and32 source resources in this route; at most32 owned rows and64 comparison rows (old owned keys plus incoming keys). These are new subordinate tracking bounds. Existing artwork-pack1/catalogue routes keep their256-entry/resource limits and all existing tests. Initially installed entries remain unassigned; no building selection, matching rule or physical placement is silently created.

The comparison unit is a WHOLE catalogue entry: name, native width/depth, anchor, permitted quarter turns, attribution and referenced image content. No per-property or per-pixel merging in this batch. A local name change therefore defaults to keeping that whole entry; choosing Use incoming explicitly replaces those entry settings too. Shared image content can be accepted for selected owned entries without overwriting unrelated users of an old resource.

Included: tracked-family export/install/update/untrack, local pins and deletion tombstones, image/reference-aware preview, explicit unused superseded-resource cleanup, exact persistence/history/recovery and legacy interoperability.

Deferred: combined themes, matching/scatter preset exchange, rule creation/rebinding, bulk building assignment, automatic replacement/deletion of referenced entries, individual scatter movement, general publisher UI, marketplace/network updates,09D/RCV10+, GPU/optimization, capacity increases, merge/release/deployment.

Relative complexity: Medium–High. Whole-entry choices and one family bound the UI; shared images, local edits, deletion and old import paths still require careful native integration. Do not add full theme updating to this batch.

## Important storage decision: compact comparison baseline

Do not save a second full pixel copy solely to remember the installed base. Store canonical source entry definitions, source resource dimensions/content fingerprints, pack family/revision and claimed metadata. The normal catalogue still embeds all CURRENT required image pixels in the portable city file. Baseline metadata counts toward records, archive and history, but contains no decoded image.

Fingerprint algorithm is SHA256 over UTF8("rgba8\n" + decimal width + "\n" + decimal height + "\n") followed by the exact validated row-major RGBA bytes. No separator or padding follows the pixel bytes. Decode canonical base64 chunks incrementally; no second full-image bitmap/buffer or asynchronous external hash receipt. Charge validation, chunk traversal and each SHA256 compression block to the same action meter. Runtime implementation must be dependency-free and measured under existing budgets. Refuse exhaustion; do not reset a meter or widen allowances.

Fingerprints are comparison metadata, not authenticated authorship, resource identity, deduplication authority or an Apply permission receipt. Recompute current/incoming content from actual validated bytes at Review and independent Apply; do not trust file-provided hashes. Resource reuse additionally requires exact current/incoming canonical imagery byte equality, not just a digest match. Save/Open validates metadata grammar/closure but cannot prove that the claimed historical author/base was genuine.

TRADE-OFF TO APPROVE: exact old source pixels are not retained solely for Reset or Export installed pack. Keep the original pack file to restore old artwork later. This batch offers no Reset-to-old-pixels or complete installed-base-pack export. Undo remains available within existing history; ordinary current-art export remains available. The UI must explain this before install. Exporting current artwork creates a NEW family, never an updated file impersonating the original author.

## Proposed exchange and saved contracts

Companion files are review schemas/examples, not runtime adoption:
- MappoStudio-RCV09C2-Artwork-Pack-v2.schema.json
- MappoStudio-RCV09C2-Saved-Updates.schema.json
- MappoStudio-RCV09C2-Examples.json

### Detached artwork-pack2

Exactly the artwork-pack1 fields/entry/resource definitions, except formatVersion=2, requiredDomains=["mappo.artwork-pack/2","mappo.canvas-artwork/1"], plus lineage (32 lowercase hex) and revision (positive safe integer). name/metadata retain09A bounds. Nonempty entries/resources each capped32. Every resource is referenced, all keys unique within their namespace, all entry resource references close. Arrays canonicalize by key; quarter turns canonicalize numerically. Existing imagery dimensions, pixels, base64 and entry units/attribution remain unchanged.

No objects, matching rules, city IDs, resource-removal instructions, saved ownership, executable content, URLs to fetch, ZIP/SVG/animation or new codecs. v1 stays unchanged and untracked. A pack cannot carry approval, pins or deletion consent.

Export tracked-capable artwork uses an explicit accepted catalogue subset plus exact resource closure, new lineage/revision1 and entered metadata; it is read-only and stable within one export draft. At most32 entries/resources for this route. Exporting a larger v1 pack remains available. Authoring a later revision uses the open format externally, retaining lineage and increasing revision; a general update-authoring desk remains09D.

### Saved artwork-updates1 and envelope8

Root artworkUpdates has exactly format="mappo-artwork-updates", formatVersion=1, requiredDomains=["mappo.canvas-artwork-updates/1"], installation. installation contains base and entries only.

base contains lineage, revision, name, metadata, canonical source entries and resource descriptors {key,width,height,sha256}; it is an internal comparison manifest, not an installable artwork pack. entries contains owned rows {sourceEntryKey,entryKey,pinned}; entryKey is a unique destination catalogue entry key or null for a local deletion. Null requires pinned=true. Every sourceEntryKey exists in the base; every non-null destination key exists in the accepted catalogue. Source and destination identities never come from names or equal pixels. Canonical owned order is sourceEntryKey.

Initial install requires at least one owned, present entry. Updates can reach zero owned rows while retaining the newer base. One city artwork installation only. No silent adoption of older imports or same-named entries.

Propose envelope8 iff artworkUpdates/root domain are present, appended after actual earlier domains, including09C1's domain when present. The catalogue can be absent when every tracked entry was locally deleted. Untrack removes only this metadata and derives the actual highest remaining envelope1–7. No older Schema migration. Schema12, Palette1, canvas1, catalogue1, matching1, scatter1, artwork-pack1 and09C1 state remain unchanged. Frozen09C1 safely refuses envelope8/artwork-pack2 without replacing its city.

## Install, update and local-change rules

Install refuses an existing tracked artwork family. Show each incoming source entry; initially Use incoming. Selected entries get fresh collision-safe local keys and selected resource closure; source sharing is preserved. Unselected definitions remain only in the compact base manifest and gain no ownership. At least one selected entry is required. Existing catalogue records remain exact. Bindings/rules remain unchanged.

Update requires exact family equality and a strictly newer revision. Same/older versions, foreign families and same-revision changed files refuse. Recompute the comparison for old owned plus incoming source keys. Compare base entry definition/resource fingerprint B, current destination definition/pixels C (or absence), and incoming N. Normalize local keys to source identities for comparison; actual local pointer/definition/pixel edits still derive durable pins.

|Situation|Default|Accepted behavior|
|---|---|---|
|Owned, unpinned, current equals base, incoming present|Use incoming|Keep destination entry key; replace selected definition/image, clear pin|
|Owned, pinned or current differs from base|Keep local|Keep current entry/pixels; retain ownership and pin, even if equal to incoming|
|Locally deleted owned entry|Keep local|Retain null/pinned tombstone; no resurrection. Explicit incoming creates a fresh destination entry|
|New/unowned incoming key|Keep local|Do not import/adopt it. Explicit incoming creates a fresh owned entry|
|Previously owned key removed from incoming|Keep local|Preserve current entry as ordinary local artwork; detach ownership|
|Removed key explicitly given Use incoming|Explicit deletion|Delete its destination entry only if no manual binding or any rule, including disabled rules, refers to it; otherwise refuse the whole edit|

An update always advances the full comparison manifest atomically on success. All-Keep can be a real revision/metadata edit. Re-added detached keys are unowned and opt-in. Explicit Keep pins an owned entry even when content is equal. Names/pixels/source keys never authorize overwriting an unrelated destination entry.

Local catalogue edits—including name, placement, turns, attribution, resource change and pixels—pin affected owned entries in the same transaction. Shared-resource edits pin every affected owned entry. Scope/matching-policy/building-assignment changes alone do not pin the catalogue definition. A no-op does not invent intent. Local deletion through existing guarded paths retains a null/pinned tombstone. Recreating an equal/same-key ordinary entry does not reconnect that tombstone automatically. Ordinary v1 pack imports stay untracked and retain their fresh-key behavior.

Untrack is a separate Review/Apply edit removing only ownership/base metadata. It preserves catalogue pixels/entries, manual bindings, matching rules and all other city domains. Installing another family requires explicit Untrack first. No reset-to-old-art action is promised without old pixels.

## Shared images, explicit cleanup and preview

Never mutate a shared destination resource in place as an update shortcut. Repoint selected incoming-owned entries to a fresh resource, preserving sharing within the selected incoming graph. An already referenced resource from a selected existing owned entry may be reused only after full canonical imagery byte equality; do not cross-deduplicate distinct incoming resource identities or adopt unrelated equal resources.

Existing unselected entries keep their resource keys/pixels. Manual building bindings and matching variants keep their entry keys. A changed owned entry may consequently change multiple buildings; supported dimension/turn changes may cause matching fallback. Show actual before/after manually bound users and automatic matched/masked/fallback outcomes under existing work limits. Attached artwork retains priority. Physical geometry, IDs, access and picking stay exact.

Offer an EXPLICIT list of superseded old resources that become completely unused after the selected entry changes. Cleanup starts OFF. Only resources formerly referenced by replaced/deleted owned entries are eligible, and the complete candidate must have zero remaining catalogue references. References from untracked/local entries block removal. No unrelated unused-resource garbage collection. Unknown, duplicate, still-referenced or ineligible cleanup keys refuse the entire edit. Catalogue-only cleanup protections remain operative. Unselected old resources stay visible for normal manual management.

The review must show pixel/record/archive/history consequences with and without selected cleanup. Retaining old resources can make a valid update exceed existing limits; the user may explicitly remove eligible superseded images, choose fewer incoming entries, or Cancel. No silent deletion, image shrinking, transaction splitting or limit increase. Removing an unused old image is reversible only within retained history; the original pack remains the long-term backup.

UI lives in Artwork catalogue: Export updateable artwork, Install tracked artwork, Update tracked artwork, Manage/Untrack artwork. One active editor, focused swatch, existing map preview, per-entry Keep/Use, removed/tombstone labels, source claims, affected users and cost disclosure. File reads/decode/hash work is generation/session/revision-bound; Cancel, competing edits or city replacement release the draft and cannot accept a late result. No network dependencies.

## Public API proposal:0.68.0

- world.getArtworkUpdateContract(): immutable schema/bounds/comparison metadata.
- world.inspectArtworkUpdate({text}): detached contextual read under6M; no accepted change or pending-Review loss.
- edit.previewArtworkUpdate({text,action,choices,cleanupResourceKeys,expectedRevision}): install/update; exactly one {sourceEntryKey,decision:"keep-local"|"use-incoming"} per displayed union key, max64. cleanupResourceKeys is unique/max32 and must be[] on install.
- edit.previewArtworkTracking({action:"untrack",expectedRevision}): explicit metadata removal only.

Generic equivalents artwork-update-install/update/untrack use the same host and closed fields. Snapshots expose optional artworkUpdates; Review exposes artworkUpdateImpact with source revision, created/changed/detached/tombstone/pinned rows, affected users/fallbacks and exact costs. No caller-written accepted tracking state or reusable proof. Existing raw catalogue edits derive pin/tombstone changes; all metadata consumers preserve other domains.

One current Review, exact[] physical consent, independent fresh Apply parsing/hashing/reference and joint-budget validation, one revision/event/history entry. Catalogue plus tracker before/after bytes count once in that transaction. Wrong/stale/duplicate consent, exhaustion or invalid deletion is atomic. Save/Open, Undo/Redo and latest/previous recovery restore both sections together. Old pack/stamp exports omit tracking authority, disclose omission as appropriate, and preserve the source city.

## Bounds and integration acceptance

New tracking charge exactly2+E+R+O: state root, installation/base, E source entry definitions, R source resource descriptors, O owned rows. Maximum98, added to normal catalogue/physical/Palette/scatter/canvas/matching/09C1 tracking counts under9,216. Baseline fingerprints charge no decoded pixels; actual retained catalogue resources still charge their full pixels, including preserved old resources. No free deduplication across independent domains/imports.

Keep256 total catalogue entries/resources,2048 image dimensions,1,048,576 pixels/image,4,194,304 combined pixels,20MiB JSON/archive, depth64/1,200,000 values/4096 token,6M preparation/read,2M Review,4M Apply,32 history entries/16MiB, and all original physical/relationship/instance limits.32-entry packs are an upper bound, not a promise of admission inside every populated city or history.

Audit archive encode/decode and physical admission, all joint-census consumers, public API, raw/manual/bulk/v1 catalogue edits, deletion/matching reference guards, physical edits/copy/stamps, history, recovery, source-domain derivation and async editor lifecycle. Register any new engine/UI module and every test. If a new validator module advances the active graph50→51, update EVERY exact current-graph observer—including the RP-10 metered mirror—and preserve all frozen graphs/hashes. Current-UI renderer witnesses must select the successor seal while retaining explicit09C1 historical controls. The recent fire is not grounds to weaken any inventory, seal or test.

## Scene/action matrix — AU01–AU12

These are twelve acceptance-check groups, not twelve additional feature batches. Run each in Firefox AND Chromium, offline, with exact source/build/run/attempt/producer/schema/input identities.

|ID|Scene and actions|Pass criteria|Existing lane|
|---|---|---|---|
|AU01|13-building city; export accepted subset/new family twice; install selected entries; cancel; second install|Stable read-only export draft, fresh family, exact selected resource closure and source→destination mapping; unassigned install; no implicit adoption; zero-selection/second-family refusal|API|
|AU02|Same family newer file; unchanged/local name/native size/anchor/turn/attribution/pixel changes; explicit Keep equal to incoming|Independent whole-entry B/C/N oracle; explicit local pins persist through equality; Use clears pin; shared-resource local edits pin all affected owners|API|
|AU03|Local deletion, removed incoming source, re-add, new key, all-Keep and zero ownership|No resurrection/automatic deletion; referenced Use-delete refuses; Keep-detach retains users; tombstones survive; re-added keys opt-in; exact newer base advances|API|
|AU04|Malformed files/state, forged incoming hash fields, bad saved digest grammar, wrong family/version, duplicate/unsafe keys and pending Review inspection|Closed schemas, reference/unique/base closure; actual RGBA hashes independently verified; no hash-only resource reuse; hostile scanner/Unicode/accessors refuse atomically; inspection preserves Review|API|
|AU05|Install/update/untrack Review/Cancel/Apply; wrong effects, stale/duplicate Apply; held file read/hash completion|Independent Apply with unchanged budgets; one revision/event/history per success; exact[] physical consent; no partial state, late acceptance or hidden rebase|Law|
|AU06|Two owned entries share an image with an ordinary local entry; accept only one replacement; keep/delete eligible orphan images|Unselected/shared users preserve bytes/keys; selected incoming sharing exact; explicit cleanup only newly eligible orphan keys; referenced/foreign cleanup blocked; exact retained/removed pixel charges|Law|
|AU07|Manual bindings, enabled/disabled matching rules and attached imagery; change size/turns; remove used entry|All entry IDs/references stable unless an explicitly safe unused deletion; truthful changed/masked/fallback preview; disabled-rule protection; physical project/access/picking unchanged|Law|
|AU08|Raw catalogue edit, existing single/bulk/v1 imports, shared image replacement, local delete/clear, untrack and ordinary physical copy/retire|Pins/tombstones derive in the same accepted transaction; fresh ordinary imports remain untracked; assignment/policy changes do not pin; unrelated city domains/09C1 tracker preserved|Law|
|AU09|Supported envelopes1–7, new8; Save/Open, Undo/Redo, latest/previous recovery; all-root downgrade cases; frozen09C1|Exact pixels, attribution, base, owner rows/pins/tombstones restored; required-domain closure; old reader safely refuses; no new old-schema migration|Supplement|
|AU10|1/32 entries/resources and64 compare rows; before/at/above joint records/pixels/archive/history/work; large unchanged and changed imagery|True2+E+R+O up to98 plus real catalogue charges; bounded digest buffers; original caps; safe metered refusal, no baseline pixel copies, silent cleanup, split or raised limit|Supplement|
|AU11|Actual100/1000/2048-building cities with manual+automatic users; accept image update, physical move, copy/history/offline reopen|Actual counts/meters/times; physical laws and source art preserved through replay; old Palette/preset/artwork-pack/stamp paths remain valid; current observer inventory/seals exact and all historical seals unchanged|Supplement|
|AU12|Repeated install/update/cleanup/untrack/cancel/export cycles; city/session replacement, modes and late completion|Bounded file/row/hash/preview ownership; immutable metadata; source omissions truthful; session viewing unchanged; no stale aliases, resource leaks, network or raw file/queue data in saves|Supplement|

Mandatory receipt negatives reject missing/reordered/foreign/false rows, wrong source/schema/build, omitted shared/tombstone/deletion/cleanup cases, fake budget success, incorrect record/pixel charges and incomplete actual-scale/lifecycle evidence. New pixel checks compare each browser to its own independent expected imagery; no invented cross-browser pixel identity.

## Lane placement and approval boundary

Propose six additive groups after all retained witnesses: AU01–04 in current-api-chromium/firefox; AU05–08 in current-law-chromium/firefox; AU09–12 in palette-rp10-chromium/firefox-supplement. Preserve105 Node files/16 shards,23 browser lanes and39 total workers within40 slots.30-minute worker walls,5-minute planner/aggregate,900-second group guards and15-second actions remain unchanged.

Verified09C1 full worker walls (including retained work):

|Existing lane family|Chromium|Firefox|
|---|---:|---:|
|API|580s|664s|
|Law|718s|613s|
|Supplement|728s|640s|

New group costs are UNKNOWN until implementation. Measure focused groups and compare with the verified09C1 lane walls before publishing; if those walls cannot accommodate them, return with a concrete placement proposal instead of dropping tests or raising deadlines. Existing spare slots do not authorize a schedule change automatically.

This planning pass self-validates the two proposal schemas, six positive pack/tracking example documents and ten structural refusals. It is not native implementation, digest performance qualification or AU01–AU12 evidence. Repository remains unchanged; no CI is launched for this proposal.

Requested review decision: approve focused09C2 with artwork-pack2/32-entry and32-resource tracking, compact SHA256 comparison baseline (no old-pixel reset/base-pack export), artwork-updates1/root artworkUpdates, envelope8/API0.68.0, whole-entry local-preserving choices/pins/tombstones, explicit guarded orphan cleanup, exact2+E+R+O accounting, AU01–AU12 and proposed existing lanes. Preserve every test/limit and later-batch deferral. On approval, record authority, reverify the qualified entry source, implement only this contract, run focused checks, audit actual routing/inventory, push only the authorized branch and launch full qualification without waiting. No merge/release/deployment authority.
