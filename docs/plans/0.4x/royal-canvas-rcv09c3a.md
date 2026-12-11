Owner approved this focused proposal on December11,2026 Pacific. The proposal text below records the reviewed scope. Standing owner no-wait instruction permits reversible local implementation while predecessor qualification completes; dependent publication requires the exact green predecessor.

# Royal Canvas RCV-09C3A — Review Theme-Part Updates Together

**Focused proposal for owner review, December 11, 2026 Pacific. No implementation approved by preparing this document.**

## Outcome and the remaining gap

Today, materials, procedural appearance and artwork each have an independent update system. The next bounded improvement is to select their newer files together, review their existing local-change/conflict choices in one desk, then accept the selected updates with one Apply and one Undo.

Example: a creator publishes better stone roads, revised lighting and improved roof artwork. You keep your customized road recipe and roof colour, accept the untouched updates, and review any changed artwork or building fallbacks before committing the group. If the artwork cannot safely update, none of the selected parts is accepted.

**This is coordination of already tracked parts. It does not install ownership for an ordinary09B4 snapshot theme, create a persistent whole-theme identity, or track matching/scatter settings.** Calling09B4 snapshot imports updateable would be inaccurate: imported artwork/defaults have no new family ownership, and matching/scatter have no updater. Those ownership decisions need another bounded contract after this coordinator; they are not silently included here.

|Step|Scope|Approval status|
|---|---|---|
|09C3A — this proposal|One atomic review for existing tracked material libraries, appearance preset and artwork family|Requested review only|
|Later whole-theme ownership proposal|How a newly installed combined theme owns parts, bindings, matching rules and grove settings; adoption/collision/deletion/untrack rules; saved format if needed|Deferred; no invented09C3B implementation authority|
|09D and RCV10–12|Creator authoring/demonstrations, optimization, export/polish/research and independent final qualification|Separate scopes/approvals|

Relative complexity is medium–high: reuse the three mature update laws, but independently prove the new atomic boundary and shared budget. This deliberately avoids a new ownership engine in the same batch.

## Verified starting point

Repository xbwtyz/Mappo; branch feature/new-world-native-foundation; draft PR165. Local and remote head verified as f66633a87688cd44118b290007eebb845482a6e6. Standalone SHA256 e3c7c454cdc5aac54c666af52dba2f2a82460b064837a638272e46482e81ab40,2,073,115 bytes; Schema12/API0.71.0,55 maintained engine modules, supported city envelopes1–8.

09B4 qualification48879070992 was still running during preparation: latest checked40 created jobs,39 successful,1 unfinished, no observed failures; the aggregate had not yet appeared. That is not full acceptance. Recheck the exact PR head, run and complete job set before implementation. A required failure is a fire to resolve before dependent implementation/publication. Planning does not wait for CI.

Read AGENTS.md and its development/communication policy, DEV-OPT/Coverage Charter, Royal Canvas contract,09C1/09C2/09B4 proposals and the current native implementations. Previous qualified entry48a3f193 passed41/41 jobs in48870309016. Neither an old checkpoint nor an unfinished run grants new authority.

## Included user workflow

Add **Update tracked theme parts** within Palette → Themes. Retain all existing theme1/theme2 import/export, individual update, untrack and appearance-reset controls.

1. Choose one local update-bundle JSON file. Show its name and unverified metadata, declared child families/revisions, compatible existing targets and full resource costs. No network retrieval or automatic file discovery.
2. Every part starts at **Skip**. For each wanted material part, choose an actual installed library explicitly. Only tracked/installed libraries with exactly matching family and strictly lower revision are eligible. Matching names/pixels never select a target. If two installed libraries share a family, list both; do not choose one automatically.
3. Select **Update existing** for appearance/artwork only when the respective current tracker has the exact matching family and a strictly older revision. Missing, untracked, different-family or not-newer targets cannot be installed/adopted here. The user may Skip that otherwise valid component and update other parts.
4. Review rows for the focused component using the existing native base/local/incoming rules. The desk starts with a component overview and shows one component's detailed rows at a time, with explicit status and a compact summary of every selected part. Existing default choices apply after opting into a component; a generic Keep button must not invent different semantics across the three update systems.
5. Preview the combined visual candidate and disclose affected/masked/fallback buildings, local choices, retained images, eligible cleanup, archive/history/record/pixel costs and that matching/scatter settings stay unchanged. Use one reusable focused image preview; no extra full-city raster or retained second decoded artwork baseline.
6. **Review → Apply** independently accepts the whole selected group. One accepted revision, worldChanged event and Undo entry. No physical effects; exact[] physical consent. Cancel changes nothing. Undo/Redo restore all affected current values and native ownership bases/pins/tombstones together.

Apply/Reload a dirty scatter draft before opening the desk, even if its panel is hidden. Close retains that draft. Existing dirty-editor/pending-Review exclusion rules apply. Choosing a newer file clears prior selections, target mappings, cleanup and preview; late reads or changes to the accepted city invalidate the old session. Save includes accepted data only.

## Conflict and preservation laws

|Part|Reuse unchanged|Meaning in the combined desk|
|Materials|Palette installed base, local overrides/retained recipes/images, bindings and deletion/reference protection|Existing keep/incoming decisions. Keep preserves actual customizations or required removed recipes; it is not a promise to freeze every untouched base recipe. Untouched base recipes refresh under the original Palette law. Referenced deletion and slot changes keep their original protections. No material cleanup added.|
|Appearance|09C1's50 closed city-default paths, absence-aware comparison and persistent pins|Untouched owned fields default Use incoming. Customized/pinned fields default Keep local. Added unowned fields default Keep current. Incoming removals keep current data and detach ownership unless explicitly removed. Regional/object overrides are unchanged.|
|Artwork|09C2's whole-entry comparison, compact SHA256 base, pins/tombstones and stable destination entries|Untouched owned entries default Use incoming; local changes/deletions and new unowned entries default Keep local/current. Preserve manual users and enabled/disabled rule references. No old-pixel Reset or installed-base-pack export is invented.|

Artwork cleanup starts OFF and uses only09C2's explicitly eligible superseded orphan resources. Recompute eligibility against the complete candidate; shared/referenced/foreign resources cannot be removed. Existing Palette retention of local pixels stays intact. Unselected parts are byte-exact, including their tracker revisions. Selected parts may advance their native bases even if every visible local choice is kept. Display that metadata change; do not call it a no-op. An all-Skip selection has no Review/Apply.

Matching rule records, manual assignments, city material bindings, region/object overrides, painted masks, scatter sources/settings/operations/suppressions, physical records/relationships and session display controls remain unchanged. Updating artwork can still change the derived result of an existing matching rule, or cause native-size fallback; show that effect rather than promising identical pixels. Retain exact deletion/reference law for disabled rules too.

No automatic ordinary-theme enrollment, first tracked installation, family replacement, combined Untrack/Reset/uninstall, matching-rule editing, source replacement/reseeding, grove painting/movement, asset fetching, ZIP/folder loader, general publisher UI, old-schema migration or change to existing native update semantics.

## Detached update-bundle1 contract proposed for approval

Companion schema: MappoStudio-RCV09C3A-Update-Bundle-v1.schema.json. Companion example: MappoStudio-RCV09C3A-Update-Bundle.example.json. These files are proposals; the current application does not accept this wrapper.

Exact root fields, in canonical order:

|Field|Value/bound|
|format|mappo-theme-update-bundle|
|formatVersion|1|
|requiredDomains|Exactly[mappo.theme-update-bundle/1]|
|name|Nonblank string, at most256 characters|
|metadata|Exactly author/description/license; each string at most1024 characters; wrapper claims are file-only|
|materials|0–4 wrappers, each exactly{key,pack}; unique opaque file-local keys,1–64 ASCII characters matching[A-Za-z0-9][A-Za-z0-9._-]*; pack is unchanged Palette1|
|appearance|null or one complete unchanged canvas-preset2|
|artwork|null or one complete unchanged artwork-pack2|

At least one nonempty component is required. No wrapper lineage/global revision, destination IDs/keys, binding instructions, decisions, matching/scatter payload, accepted history, file paths, scripts, URLs or permission receipts. Each child retains its own exact required domains, lineage and revision. Keys use Map/tuple lookup, never executable/property paths. Child Palette keys retain their stricter existing reserved-key rules.

Material file bounds: at most4 packs,64 aggregate recipes and32 aggregate resources, counting skipped parts. Incoming material families must be unique within this array; duplicate aliases/families refuse rather than being silently merged. Appearance retains50 allowed leaf paths. Artwork retains32 entries/resources,64 maximum comparison rows. Every component validates fully even when skipped. Shared imagery/pixels remain charged per existing resource ownership; equal content in different components is not cross-component deduplication authority.

The wrapper adds no new saved state, ownership, record charge, city domain or envelope. Current children/base values and native trackers alone persist. No persistent association between a chosen set of families is implied. Component metadata persists only as its existing native update contract already specifies. Keep original update files: the compact artwork tracker cannot reconstruct old image pixels, so this slice offers no complete bundle export from a city. The example shows creators/AI how to wrap existing update files; broader authoring tools remain09D.

## Proposed API0.72.0 and closed selection

Version is proposed against the current head; revalidate it if the branch advances. Add world.getThemeUpdateContract(), observational world.inspectThemeUpdate({text}), edit.previewThemeUpdate({text,selection,expectedRevision}), and generic operation theme-update-bundle through that same host path. Existing methods/operations stay unchanged. Inspection preserves an unrelated pending Review and exposes no acceptance authority.

The selection root has exactly materials,appearance,artwork. Materials contains exactly one row per incoming wrapper, keyed by sourceLibraryKey, with fields{sourceLibraryKey,mode,libraryKey,choices}; mode is skip or update. Skip requires libraryKey=null and choices=[]. Update requires an actual eligible destination library key and exactly one existing{key,decision:keep|incoming} for each base/local/incoming union recipe row. No missing, duplicate, foreign or multiply targeted libraries. **New coordinator-only bound:256 comparison rows per selected material library.** Larger existing libraries may still use the unchanged individual updater; this does not lower that route's allowance.

Appearance is exactly{mode,choices}, mode skip/update, choices are the exact09C1{path,decision:keep-local|use-incoming} union rows (at most50). Artwork is exactly{mode,choices,cleanupResourceKeys}, with exact09C2 choices (at most64) and explicit cleanup keys (at most32). Absent or skipped components require empty choices/cleanup. At least one component must be update. Revision/target eligibility is checked again at independent Apply.

Inspection returns per-component status, explicit eligible material targets, base/local/incoming rows and default selection with all parts Skip. Review adds themeUpdateImpact with selected/skipped parts, actual native family/from/to revisions, local/deletion/masking impacts, matching outcome changes and complete combined costs/work. There are no caller-supplied hashes or acceptance proofs. Limits/source keys are not inferred from a name.

## Technical path and affected consumers

1. Add a closed pure bundle validator/planner and reuse unchanged native validators. Keep all parsed/staged inputs private and immutable. Identity and descriptor checks precede dereference; reject accessors, unsafe JSON/numbers, sparse/foreign objects and unknown fields under the existing strict scanner.
2. Extract only the necessary pure staging from nwPaletteUpdate if needed to avoid a full-city/reference census per selected library. Preserve existing individual updater law and tests. Reuse nwPlanPresetUpdate and nwStageArtworkUpdate; never implement this by calling three public preview/apply operations or sequentially accepting parts.
3. Stage selected parts in fixed file-key/component order on one candidate under one native meter. Preserve exact unrelated sections. Resolve final capabilities, resource/reference closure, joint record/pixel accounting and derived matching impact once against the complete candidate. No nested meter reset or per-part6M allowance.
4. Reuse/extend the09B4 theme delta/history machinery for palette,canvas,artwork,presetUpdates,artworkUpdates. Independent Apply reparses original bytes, validates the frozen choices/targets against the same accepted base, rebuilds the candidate on a fresh4M meter and independently proves admitted archive/physical law. Compare reviewed delta bytes before one atomic acceptance. A last-part failure leaves every part and history unchanged.
5. Add the desk within existing Theme navigation with one preview owner, explicit ownership disclosure, stale-generation guards, cleanup/mapping reset and full release on cancellation/replacement. Individual updaters remain available.
6. Update host dispatch, public facade, editor adapter/playground, generic request admission, manifest/API tutorials, history/replay/save/recovery consumers and current graph/render-reference observers together. Freeze09B4 before advancing current seals; never rewrite a historical seal. Register any new source/test consumers explicitly rather than assuming the maintained graph stays55 modules.

Purely read-only planning/prechecks now do not implement any of these runtime steps.

## Limits, accounting and failure boundaries

Preserve20MiB input/archive,4,194,304 combined decoded pixels,1,048,576 pixels/image,9216 combined records,10240 relationships,32 history entries/16MiB and all existing scatter/image/resource limits. Same shared6M preparation/inspection,2M Review and independent4M Apply; no reset, bypass, automatic downscale/split or capacity increase. At most6 incoming components and1138 detailed choice rows in this coordinator (4×256 material+50 appearance+64 artwork), shown one component at a time.

Record accounting remains the existing physical/Palette/scatter/canvas/catalogue/matching charges plus09C1's2+B+O and09C2's2+E+R+O. The detached wrapper costs zero persisted records; its transient parsing/writing is still metered. Base/current/history/retained-resource bytes all count where they already count. No fixed savings claim or claim that maximum-size images fit an edit budget. Resource exhaustion refuses the entire selected group.

Qualify a useful positive combined update with all three tracked kinds in actual100/1000/2048-building cities; qualify the4-pack/64-recipe/32-resource/50-field/32-entry bounds with tiny imagery in the13-building scene. High-pixel scenes must safely refuse when they exceed existing work/history caps. If these positive scenes cannot pass, report measurements and seek a bounded revised decision; do not shrink scenes, delete checks, raise caps or claim mere refusal as useful success.

## Scene/action matrix — CT01–CT12

All cases run in Chromium and Firefox, offline file://, on the same final source/build. All existing witnesses remain.

|ID|Scene and actions|Required proof|Existing lane|
|---|---|---|---|
|CT01|Inspect valid partial/full bundles; compare theme1/theme2 and native component workflows; inspect during unrelated Review|All-Skip default; exact component/version bounds; wrapper metadata file-only; current snapshot/history/Review unchanged; full API doc/tutorial/link closure|API|
|CT02|Malformed skipped payload, duplicate family/key, unknown matching/scatter fields, wrong domains, getters, unsafe JSON/Unicode, fifth pack/aggregate overflow|Closed full-file validation including skipped parts; strict input byte/work limits; no accepted mutation or discarded pending Review|API|
|CT03|Duplicate installed material family, equal display names, untracked09B4 snapshot parts, missing/wrong/equal/older families; explicit Skip/target changes|Explicit eligible destination selection, no auto-adoption/inferred identity; duplicate/foreign/incomplete choices refuse; Skip clears targets/decisions/cleanup; individual routes unchanged|API|
|CT04|Local recipe+image override, pinned/absent/equal-value appearance defaults, changed/shared/deleted artwork, all-Keep and all-Skip|Original three distinct conflict laws/defaults; pins/tombstones and kept data preserved; selected bases advance truthfully; all-Skip disabled; bounded focused preview|API|
|CT05|Actual13-building all-three update; Cancel, wrong/missing/duplicate consent, stale/repeated Apply, one final-component failure|All-or-nothing; exact[] effects; one revision/event/Undo; independent same-candidate Apply; error in artwork accepts no preceding material/preset update|Law|
|CT06|100-building town, regional/object styles, paint, attached art, manual and enabled/disabled matching users, waterways/bridges, existing painted groves|Physical/relationships, matching settings, bindings, masks, scatter settings/ops/suppressions and session viewing exact; derived fallback/masked changes disclosed; Artistic/Hybrid/Physical behavior preserved|Law|
|CT07|Native Palette local retention/deletion/slot change and shared-resource artwork replacement; cleanup off/on and referenced deletion|Bindings and destination entry keys stable; original deletion law; cleanup eligible only in final candidate; unselected/shared users retain pixels; disabled rules protect entries|Law|
|CT08|Update selected subset, ordinary local edits before/after, individual updater/untrack/reset afterward; Undo/Redo group; later normal scatter paint/physical edit|Native trackers remain independently usable; unselected tracker revisions byte-exact; no hidden group ownership; exact group replay; later ordinary actions stay separate history entries|Law|
|CT09|Envelopes1–8 inspections and eligible-target refusal; applied envelope2/7/8 partial combinations; Save/Open/latest/previous recovery; frozen09B4|No invented tracker on Open or empty cities; actual domain/version derivation unchanged; both trackers/pixels/pins restored;09B4 opens accepted city and safely refuses detached wrapper|Supplement|
|CT10|4 packs/64 recipes/32 resources,50 fields,32 art entries/resources;256/257 material compare rows; exact9216 joint records, image/archive/history/work boundaries|True native accounting, wrapper0 records, positive tiny-resource maxima, atomic above-limit refusal;32-entry/16MiB history; unchanged larger individual updater route still works|Supplement|
|CT11|Actual100/1000/2048 cities with both trackers and material library; useful positive combined update, physical move, Undo/Redo, offline reopen, DPR1/2|Actual counts and changed rendered output; original2M/4M successful meters; same physical law, resources and owner rows; all active graph/renderer observers consistent; frozen seals exact|Supplement|
|CT12|Six file/select/map/preview/Review/Cancel-or-Apply cycles; late read, newer file, another Review, city replacement, hidden dirty scatter and accepted-only Save|Single bounded preview owner; release file/mapping/cleanup/output state; stale results cannot repopulate/accept; no network; current accepted city and existing dirty draft preserved|Supplement|

Strict receipt mutation tests must reject missing/reordered/duplicate rows, foreign source/build/run/attempt/producer/input/schema, false result flags, fake scales/budget success, omitted pin/shared/deletion/cleanup proof and incorrect record/memory/lifecycle evidence. Planning examples earn none of this runtime qualification credit.

## Lane placement and execution discipline

Propose CT01–04 after every retained09B4 API witness in current-api-chromium/firefox; CT05–08 after retained09B4 Law work in current-law-chromium/firefox; CT09–12 after retained09B4 supplement work in palette-rp10-chromium/firefox-supplement. Preserve105 existing Node files/16 shards and23 browser lanes/39 workers; the40th available slot is unallocated. New cases belong in relevant existing files and fast catalog.

Keep30-minute job walls,900-second per-group guards and15-second actions. Do not claim available headroom from an unfinished09B4 run. Before publication, use the final qualified09B4 actual six lane walls plus measured CT group times; if any does not fit, return with a concrete placement proposal. No automatic extra lane, dropped predecessor witness or deadline change.

After approval: independently verify qualified entry; record bounded authority; implement only this scope; use focused local component/transaction/UI/consumer checks, not a duplicate full local CI; freeze/build and verify all exact-source receipts; preflight actual ordinary/completed routes and unique inventory; push only the authorized feature branch/draft PR165 and launch full hosted qualification without waiting for completion. No merge/release/deployment or promotion of pending qualification to acceptance.

Rollback is one ordinary Undo of the combined successful edit or Open of a pre-update portable save. A failed/cancelled update needs no accepted rollback. Preserve evidence and use a reviewable corrective commit/revert for code defects; never rewrite published history or roll a child revision backward silently.

## Preparation evidence and requested decision

This pass wrote only review artifacts outside Git. Schema self-validation passed, four positive structural examples passed and ten structural refusal mutations were rejected. Six existing native base/incoming component files passed their validators. A read-only existing-model staging check on an actual13-building fixture composed all three updates, preserved original input/physical/scatter/matching data, and produced native joint-record summaries114→115. It used46,705 of the ordinary6M preparation units including initial fixture setup. This is not a new coordinator implementation, atomic Review/Apply proof, large-city performance result or CT01–CT12 qualification. No runtime/repository edits, commits, pushes or CI launch were made for this proposal.

**Requested decision:** approve focused09C3A update-bundle1/API0.72.0, explicit updates of already tracked components only, the coordinator-only bounds and CT01–CT12 with proposed additive lane placement. Preserve every existing test/limit and later-work deferral. This approval would not authorize a new whole-theme ownership/root/envelope, first tracked installation/adoption, matching/scatter updates,09D/RCV10+, merge/release/deployment. Ordinary09B4 themes remain snapshots until a separately approved ownership design is implemented.
