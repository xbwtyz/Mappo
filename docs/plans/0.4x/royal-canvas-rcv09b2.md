Owner approved the following proposal on2026-12-11 Pacific. The review-time status below is historical; implementation is now authorized within its exact scope.

# Royal Canvas RCV-09B2 — Combined Theme Snapshots

**Status: prepared for owner review; implementation is not authorized by this document.** December 11, 2026 Pacific. No runtime, repository, CI or saved-city changes were made to prepare it.

## Starting point

Repository `xbwtyz/Mappo`, branch `feature/new-world-native-foundation`, draft PR165. Local and remote head independently verified as `507e830dde3d97c026767bad40f40d5ff7868a88`. Its exact-source [Native Qualification 48846443241](https://github.com/xbwtyz/Mappo/actions/runs/48846443241) passed **41/41 jobs**, including the required aggregate. Current standalone: SHA256 `8313d8bff97f7e809b559b9b1cb8bc83a8061dbc99f8067a49388a54cfb0521e`, 1,954,342 bytes. API0.68.0, Schema12, supported portable envelopes1–8; Engine F has51 inventoried modules.

Read AGENTS.md, development/communication rules, Coverage Charter, the Royal Canvas contract, the09A/09B1 Gallery split, current Palette/canvas/catalogue/matching and09C1/09C2 contracts and implementations. The repository's09C2 checkpoint still says qualification pending; the live exact-source result above supersedes that historical status for planning. Recheck head, PR and qualification at implementation entry.

## User outcome and bounded scope

**Export one theme file; preview selected parts in another city; Review and Apply once; Undo once.** This joins existing visual settings without transferring another city's physical objects or inventing new appearance laws.

|Theme part|What travels|What import does|
|---|---|---|
|Materials|Selected effective Palette collections, their required images and selected current city surface bindings|Installs fresh local collection keys; optionally changes only the supplied city slots|
|Procedural appearance|Existing authored city-default surfaces, roofs and lighting, in canvas-preset1|Per-field Keep current / Use incoming; absent fields leave destination intent alone|
|Building artwork|Selected accepted catalogue entries plus exact image-resource closure, in artwork-pack1|Adds fresh entries/resources without assigning buildings or replacing existing art|
|Optional matching templates|Selected existing rectangle-only rules referencing artwork included in this file|Explicitly Skip, Add disabled or Add enabled; appends fresh rule keys; never edits existing rules|

09B1's independent appearance import/export and09A's independent artwork exchange remain available.09C1/09C2 remain independent update workflows.09B2 is a **snapshot**, not a tracked combined-theme installation or a complete implementation of the remaining scatter-presets goal.

Excluded: reusable scatter presets, distribution sources/strokes/suppressions, physical or decorative stamps, theme-wide lineage/update/reset/uninstall, adopting incoming art into09C2 ownership, installing a09C1 preset family, replacing/deleting/rebinding existing catalogue entries or rules, automatic per-building assignment, tag/region matching, general publisher UI, demo-theme production, network/marketplace/folder/ZIP loading, animation/GPU/optimization/capacity increases,09D/RCV10+, merge/release/deployment. No existing limit is raised to accommodate a theme.

## Recommended workflow and defaults

Use **Palette → Themes** with two actions, **Export theme** and **Import theme**, in the existing single-editor model. No second Gallery application or mandatory wizard. Finish/Cancel another draft or Review first.

### Export a snapshot of accepted work

Choose component inclusion and exact accepted selections. Materials permit up to4 collections; export their effective recipes (including deliberate local overrides/retained recipes) with only resources those recipes use. Include only explicitly selected current city bindings whose collections are included. Do not export library installation/override/retained-resource bookkeeping as accepted-state records.

Appearance exports exactly authored `canvas.defaults`, not resolved inherited settings. Artwork permits up to32 accepted entries with selected resource closure/internal sharing. Matching permits up to16 chosen current rules, enabled or disabled; every referenced entry must also be included in the artwork component. The UI identifies required artwork and offers an explicit Include dependencies action before download. No silent omission of variants, dangling export, or automatic adoption of a different entry with the same display name. Each output is checked against the full snapshot contract and size/work bounds before a download begins.

Enter theme name and optional claimed author/description/license. Retain nested source pack metadata and entry-level attribution as supplied claims. Export uses the existing effective Palette pack export semantics: inner packs retain their lineage/revision and metadata, but destination collections are independent fresh installations. This is not a signature, permission grant or promise that a locally customized snapshot is an original publisher release. Theme metadata is file-only; no city/account identity is inferred. A re-export is a new snapshot with metadata entered by the exporting user.

Read-only export makes no accepted change, allocation, revision, event or history entry. Same accepted selections, source data and entered metadata produce identical canonical bytes. File-local material library keys are deterministic aliases, separate from destination collection keys. Export excludes physical entity IDs/geometry/access/permissions; city name and metadata; Palette regions/object overrides/paint operations; canvas regions/objects; catalogue building bindings; matching per-building modes; scatter; both update trackers and their comparison bases; view/camera/session preferences; pending state/history/caches. Existing selected pack/entry text is exported intentionally, not scrubbed or rewritten.

### Import, preview and review

Choose one `.mappo-theme.json` file. Strictly validate the entire file, including unselected components, before creating a candidate. Show its claimed metadata and a compact four-part inventory, selections, resource costs and dependencies. Keep one active file/draft; a late read cannot take over after Cancel, replacement, another review or a city/revision change.

Recommended initial selections:

- Include supplied material collections and supplied artwork entries.
- **Use incoming** for supplied material city slots and appearance leaf fields, matching09B1's useful detached preview. Offer per-row Keep current / Use incoming and Keep all / Use all for these two settings groups. Unmentioned slots/fields never reset. Selecting an identical authored value is no change; setting a previously absent value is a real intent change even if it currently looks the same.
- **Skip every matching rule**, irrespective of its saved enabled flag. Each rule explicitly offers Add disabled or Add enabled. Enabling can visibly change many eligible buildings; show before/after matched/fallback/masked/procedural totals and affected building IDs before Apply.
- No cleanup, overwrite, update-family adoption or existing-rule replacement control.

Every selected binding requires its selected source library. Every added rule, including a disabled rule, requires all referenced selected incoming artwork entries. The UI displays named dependencies and blocks an inconsistent selection; an API request with missing dependencies refuses. De-selecting a dependency must not silently retarget, shrink a rule or use unrelated equal-looking existing art. An explicit Include dependencies action changes visible selections and invalidates any older Review.

Fresh keys are deterministic for the captured base/selection, collision-safe across destination namespaces and all additions. All recipe references stay within their new library; artwork resource sharing is preserved within the selected incoming closure. No pixel/hash/name-based deduplication against unrelated destination resources or across Palette/catalogue ownership domains. Source entries/rules are not destination IDs. Repeated import intentionally creates another independent copy; disclose this instead of silently treating it as an update. Installation never replaces a same-key/same-name/same-lineage destination library, entry, resource or rule.

Preview the complete selected candidate on the live map. Show that regional/object Palette and canvas overrides, existing ground paint, attached building imagery, manual catalogue bindings and per-building Procedural choices can mask the imported defaults/rules. Existing matching priority/tie-break/seed/fit behavior is unchanged; imported rules preserve priority and seed under fresh local keys. Destination world/building IDs and rule-key remapping mean a theme does not promise the source city's exact variant arrangement. Existing rule records stay byte-exact, while explicitly adding an enabled rule may change which rule wins.

Review lists selected components; fresh key maps; city-slot/field changes; rule activation and affected users/fallbacks; masking; incoming/combined pixels and records; archive and exact history-byte costs; and any newly pinned owned appearance fields. **Review → Apply**, exact empty physical-effect consent `[]`, remains separate from file selection. Apply is one atomic accepted change. One Undo/Redo step covers all changed sections and tracker effects together. All components off/kept with no imported records or other actual change disables Review. Including an unassigned collection/art entry is itself an actual change.

## Proposed detached file: theme1

Companions: `MappoStudio-RCV09B2-Theme-v1.schema.json` and `MappoStudio-RCV09B2-Theme.example.json`. Both are **review drafts**. The example's one-pixel roof and simple colors are technical fixtures, not proposed final artwork.

|Required root field|Closed proposal|
|---|---|
|`format`|`"mappo-theme"`|
|`formatVersion`|`1`|
|`requiredDomains`|Exactly `["mappo.theme/1"]`; this detached domain means the closed composition defined here, not a city capability|
|`name`|Nonblank well-formed text,1–256 characters|
|`metadata`|Exactly `author`, `description`, `license`, each plain well-formed text0–1024 characters|
|`materials`|`null`, or `{libraries:[{key,pack}],city:[{slot,libraryKey,recipeKey}]}`; inner packs are Palette1|
|`appearance`|`null`, or a complete existing canvas-preset1 file|
|`artwork`|`null`, or a complete existing artwork-pack1 file, narrowed to32 entries/resources for this route|
|`matching`|`null`, or `{rules:[existing matching1 rule records]}`; no per-building `objects`|

All four component fields are required; at least one is non-null. An omitted component is represented only by null. Present appearance/pack/rule objects are nonempty according to their existing contracts. No root theme lineage, revision, installation, tracker, file path, selection, script or URL loader. Nested v2 artwork/preset packages are not accepted by this snapshot grammar; export current accepted values through the existing v1 forms. Unknown/duplicate/misordered domains, fields or unsupported versions refuse; old individual importers must not accidentally accept theme files as an ordinary pack.

File-local material library keys, recipe/resource keys, catalogue keys and rule keys must be unique in their defined namespaces. Every binding's library/recipe exists and its slot matches. Every template variant references the file's artwork entries; its entire closure exists even if the source rule is disabled. No dependency on preinstalled destination content. Full native validation retains current canonical base64/RGBA sizes, Unicode/UTF8, safe keys/prototypes/accessors, sparse-array, duplicate/escaped-duplicate JSON, finite numbers/negative-zero, min/max, slot-anchor/edge rules, quarter-turn fit, attribution, metering and reference rules. A JSON Schema precheck is not admission.

### Proposed per-file bounds

|Bound|09B2 proposal; destination limits still apply jointly|
|---|---:|
|Material collections|4|
|Material recipes / resources across all included collections|64 /32|
|Material city bindings|16 existing slots, unique|
|Appearance leaf fields|50 existing literal paths, no expansion|
|Artwork entries / resources|32 /32|
|Matching templates / variants per template|16 /16|
|Encoded file / candidate portable archive|20MiB each, plus all current JSON depth/node/string bounds|
|Decoded images|Existing1,048,576 pixels/image, dimension≤2048 and4,194,304 shared decoded pixels across **all** file components; destination census also includes existing physical/Palette/catalogue images|

Schema per-pack limits do not replace aggregate checks: four packs cannot each consume the entire64/32 section allowance. Existing destination catalogue256 entries/256 resources, matching64 rules/16 variants, combined9,216 records, relationships and all other domain limits remain. Duplicate equal images in independent ownership domains still count independently. Retained trackers are charged by their existing formulas. No new accepted theme record means no extra saved-record category.

## Architecture, accepted data and public API proposal

Build one shared native theme coordinator/validator and one focused editor in the existing Palette workspace. Reuse authoritative Palette installation/export/slot validation, catalogue cloning, matching semantics, canvas field overlays, tracker pin derivation, archive/census and host transaction/history mechanisms. If pure pack/preset validators currently live with UI helpers, share them once with compatibility exports and preserved prior tests; do not maintain divergent copies or import a DOM module into Engine F. No arbitrary object merge engine or independent parallel history store.

```mermaid
flowchart TD
    F["Theme file and explicit choices"] --> P["Material copies and city slots"]
    F --> C["Appearance fields"]
    F --> A["Fresh artwork and resource map"]
    A --> M["Optional mapped matching rules"]
    P --> J["One complete candidate"]
    C --> J
    A --> J
    M --> J
    J --> R["Review and fresh Apply validation"]
    R --> W["One accepted edit and Undo step"]
```

Prepare all components against one captured accepted session/revision; validate the final **joint** candidate. Never call several accepting APIs in succession. A failure in the last component cannot leave installed libraries or earlier accepted settings behind. Read/prepare inspection uses a shared fresh6M meter, Review2M, Apply4M; nested validators/encoders cannot reset work allowances. Apply re-parses the original file and choices, re-derives fresh maps/pins/dependency closure, independently rechecks full candidate law, combined census, canonical before/after delta, archive and history before the single accepted swap. No caller-supplied digest, maps, totals or inspection receipt is an Apply proof. No silent rebase/retry or partial apply.

Proposed **API0.69.0** adds `world.getThemeContract()`, `world.inspectTheme({text})` and `edit.previewThemeImport({text,selection,expectedRevision})`; generic operation `theme-import` uses the same exact payload and Review/Apply. Inspection validates full file/context and reports supplied rows and costs without clearing a pending Review, granting edit authority, retaining a session or accepting anything. Selection has exactly five arrays:

|Selection array|One explicit row per supplied item; null component means empty array|
|---|---|
|`libraries`|`{sourceLibraryKey,include:boolean}` for every file material library|
|`city`|`{slot,useIncoming:boolean}` for every file city binding|
|`appearance`|`{path:[literal components],useIncoming:boolean}` for every supplied authored leaf; periods in surface names remain literal|
|`artwork`|`{sourceEntryKey,include:boolean}` for every file artwork entry|
|`matching`|`{sourceRuleKey,mode:"skip"\|"disabled"\|"enabled"}` for every template|

Closed dense arrays, exact coverage, unique row identities and correct scalar types are mandatory; reject extra/foreign/missing/duplicate choices. The companion schema's `$defs/importSelection` documents structural selection types. Accepted Snapshot gains no theme root. Review gains `themeImpact` with actual changes/key maps, masking/matching outcomes and joint resource/history costs; no physical effects are manufactured.

Persist only ordinary existing Palette/canvas/artwork/matching sections. Retain Schema12, Palette1, canvas1, catalogue1, matching1, scatter1,09C1/09C2 tracking1, existing exchange formats and city envelopes1–8. Derive the actual required portable version and domain ordering from resulting content; no theme domain in a city and **no envelope9**. A C2 build can open the applied city because all saved semantics already exist; it safely refuses the new detached theme importer request. Schema11 and earlier remain unsupported.

Keep existing region/object overrides, paint, attached images, manual bindings, matching rules/per-building modes, scatter and physical world exact. Existing09C1 owned city fields changed by an ordinary theme overlay acquire pins in the same transaction; equality does not newly pin, existing pins stay, and the installed family/base/revision remains.09C2 tracker stays exact because no owned definition/image/pointer is replaced or deleted; fresh additions never acquire ownership or resurrect tombstones. Neither tracker appears in exported files or is detached silently. Individual Palette installations retain their established independent update behavior; there is no combined-theme update manager.

History stores before/after values and explicit section absence for every changed section, including derived tracker pin changes, charging canonical retained bytes exactly once under the existing32-entry/16MiB policy. Unchanged sections are not duplicated as extra history snapshots; physical world bytes are not copied merely for this visual transaction. Independent Undo/Redo validates current context and restores the whole bundle. Save/Open/latest-previous recovery retain the single accepted city. Stamps continue their existing omission rules and preserve source city trackers.

## Scene/action matrix — TB01–TB12

Each row is a qualification checklist item, not another feature batch. Execute all12 in **both Firefox and Chromium**, on the same exact compiled candidate and source-bound receipts. All retained witnesses run too.

|ID / lane group|Scene and action|Required result|
|---|---|---|
|**TB01 / API**|13-building Hamlet with customized materials, authored roof/light defaults, shared art, enabled/disabled rules and both trackers. Export all components, repeat, then export each sparse combination.|Stable canonical files and exact selected closure; no city IDs/regions/paint/assignments/scatter/tracker bases; truthful claims; read-only revision/events/history; matching dependencies included only explicitly; all four null and empty present components refuse.|
|**TB02 / API**|Plain and already customized cities. Import full theme and each independent component; use all50 appearance paths and16 city slots; mix Keep/Use, missing fields, auto, false, zero and inherited-equal values.|Only chosen supplied authored slots/leaves change; absence is retained; previews reflect complete candidate and masks; explicit inherited-equal intent counts; all-off actual no-op has no Review/event/history.|
|**TB03 / API**|Destination has colliding library/entry/resource/rule keys and identical names/lineages/pixels; incoming entries share resources and recipes use different collections. Import subset, add a disabled rule, then import same file again.|Fresh stable maps and internal sharing; selected reference closure only; no adoption/dedup/overwrite; disabled rule dependencies enforced; repeated import is visibly another independent installation with truthful cost.|
|**TB04 / API**|Malformed UTF8/Unicode/JSON, duplicate escaped keys, unsafe/accessor/sparse public payloads, unsupported nested versions/domains, unknown fields, wrong slots/anchors, missing/duplicate references and choices. Inspect during an unrelated pending Review.|Full-file refusal even for unselected bad data; no mutation/allocation/history/events; pending Review survives read-only inspection; forged counts/maps/proofs cannot enter admission.|
|**TB05 / Law**|Combined full candidate; Cancel before/after Review, wrong/reordered/nonempty consent, stale session/revision, duplicate Apply and failure in the last component; observe events/history and replay.|Fresh independent Apply; accepted project/allocator exact for visual edit; one revision/event/Undo step on success; zero accepted partial installation on refusal; complete coupled Undo/Redo; old tokens never authorize a later candidate.|
|**TB06 / Law**|Township with waterways/bridges/junctions, regional/object Palette and canvas overrides, painted ground, attached images/manual artwork and per-building Procedural mode. Import material and appearance slots individually and together; pan/zoom Artistic/Hybrid/Physical.|Existing precedence/overrides/paint/picking/geometry remain; unmasked chosen defaults render; masked settings are disclosed; junction/edge semantics remain; technical fallback/viewing controls stay session-local.|
|**TB07 / Law**|Rectangular/rotated/concave/holed/native-size-mismatch buildings, existing competing priorities/ties and per-building modes. Skip, add disabled, explicitly add enabled templates; omit one selected artwork dependency.|Disabled/Skip default and actual destination preview; unchanged deterministic matching algorithm/priority/fit; fresh mapped variants; exact before/after matched/fallback/masked/procedural counts and affected IDs; unsupported shapes fall back; no variant dropping, physical reshaping or binding replacement.|
|**TB08 / Law**|Installed09C1 preset with equal/changed/pinned/absent owned fields plus09C2 shared owned art, tombstones and zero-owned installation. Apply theme, Undo/Redo, then use each independent updater.|Only actual changed owned appearance values gain pins, coupled atomically; bases/lineage/revisions and09C2 tracking remain exact; no tombstone resurrection/adoption; existing Palette updates and v1 exchanges still operate; all changed section bytes counted once.|
|**TB09 / Supplement**|Fixtures requiring envelopes1–8; component combinations, disabled-only matching and tracked tombstone-only cities. Save/Open, latest/previous recovery, frozenC2 refusal of theme file and its opening of applied city; ordinary physical copy/stamp/move plus replay.|Actual existing domain/version closure; no theme save root/domain; exact portability/recovery; previous state retained on corruption/oversize; existing source tracker/stamp rules and physical edit behavior preserved.|
|**TB10 / Supplement**|Exact/overflow aggregate file caps,4 collections,64 recipes/32 material resources,32 art entries/resources,16 templates/16 variants; destination256 catalogue/64 rules,9,216 combined records,4,194,304 pixels, image/dimension,20MiB JSON/archive and32-entry/16MiB history boundaries.|Independent positive boundary admission where within native work limits, and atomic over-bound refusals before acceptance; all domains and trackers count jointly; no cross-domain image dedup; shared6M/2M/4M meters never reset. A valid large file can still safely refuse editing within fixed work/history limits; report actual meters and do not relax them to force a pass.|
|**TB11 / Supplement**|Actual100/1,000/2,048-building cities. Import a small complete four-part fixture with explicit enabled matching, inspect preview, Apply; physical move, Undo/Redo, Save/Open offline. Representative close/wide views at DPR1/2.|Actual counts/inputs recorded; exact physical identity and live picking; useful combined success at each scale within unchanged Review/Apply work; full transaction/replay/portability; authentic per-browser visual witnesses, no network; active graph/current-UI seal observers cover every module, frozen references unchanged.|
|**TB12 / Supplement**|Six repeated Import/preview/Cancel cycles, export/cancel, held file reads after Cancel/replacement/revision change, another review, panel switching, repeated swatch focus; preserve viewing settings.|No stale ownership/candidate takeover or accepted changes; bounded single-file text/selection ownership; at most one focused scratch bitmap at a time and released/zeroed immediately; no persistent per-entry thumbnail cache; all draft/file/preview/URL references released; unchanged saved/viewing preferences.|

Node coverage extends existing workbench/API/archive/history/gate test files; retain all105 files and prior cases. Add independent schema/native validators, canonical round trips, key/reference/choice negatives, local pin/absence tests, exact history-byte accounting, joint boundary tests and strict receipt mutation negatives (wrong source/build/browser/group/run/attempt/omitted row/budget/scale evidence). API/capability/request/response inventories, generic dispatch, graph manifest, all observer counts and current-UI/frozen-reference seal consumers must be audited together. No tests removed or weakened.

## Proposed qualification placement and budgets

|Existing lane, each browser|Add after every retained witness|
|---|---|
|`current-api-chromium` / `current-api-firefox`|TB01–TB04|
|`current-law-chromium` / `current-law-firefox`|TB05–TB08|
|`palette-rp10-chromium-supplement` / `palette-rp10-firefox-supplement`|TB09–TB12|

Keep16 Node shards +23 browser lanes = **39 workers**, with the40th available slot unallocated. Every prior lane/group/receipt,105-file unique assignment, original-law check and full required aggregate remains. Job wall caps30min; group900s; individual actions15s. Fixed native work, archive/image/record/history limits remain. No full suite is duplicated locally during development: run focused affected checks plus the12-row matrix and selected neighboring regressions; then exact routing preflight and required hosted full qualification for the completed transaction/history batch.

Verified09C2 lane walls were673/701s API,539/627s Law and526/630s Supplement (Chromium/Firefox). These are historical measurements, not new09B2 timings or a CI duration guarantee. Measure each new group on the exact candidate before publication and assess accumulated lane wall/headroom; if it cannot fit safely, report the actual bottleneck and propose a smaller slice or separately reviewed lane placement before pushing. Never silently raise timeouts, use the40th slot, skip old witnesses or run a second duplicate full local CI.

## Complexity, trade-offs and approval boundary

**Medium-high complexity**, concentrated in one cross-domain atomic transaction, mapping/census/history and interference with existing tracking. Rendering and physical laws are reused. This focused slice deliberately chooses fresh snapshot copies, no automatic rule activation and no theme-wide updater, avoiding another persistent ownership format. Costs: imported duplicate snapshots consume capacity; art does not become09C2-owned; appearance imports can pin previously tracked defaults; importing a theme is not guaranteed to make every locally overridden building/region look like its source. The review must make those consequences visible.

Practical acceptance: a complete small theme works at actual2,048 buildings in both browsers; chosen settings only, explicit matching, protected local art/overrides, one reversible transaction, exact offline save/recovery, strict hostile/over-limit refusals, every retained test/limit and exact-source full gate. Owner visual acceptance remains separate from automated qualification.09B scatter presets and09D remain separate proposals.

**Requested decision:** approve focused09B2 as written: **theme1**, the companion structural schema/example, explicit per-item selection, optional rules off by default, fresh snapshot imports, one atomic multi-domain transaction with existing local pin semantics, no new city envelope or theme tracker, **API0.69.0**, **TB01–TB12** and the proposed existing-lane placement. Preserve all tests/limits/39 workers; use focused local checks, exact planner/inventory preflight, authorized feature-branch batch push and full hosted qualification launch without waiting. Later work, merge/release/deployment remain deferred.

This preparation created review documents only. No implementation tests or CI were launched, and no branch/commit/push/PR change was made. On approval, record bounded authority, independently verify the entry head and green qualification, implement only this contract and report progress in plain language.

Preparation checks: the self-contained Draft2020-12 schema and its selection definition validate; the full example and three independent sparse forms pass;14 negative structural fixtures refuse; all50 current appearance paths and the exact12 matrix rows are present. The example's nested Palette/artwork/preset/mapped matching data also pass existing native component validators and joint census (45 records,1 decoded pixel;11,032 preparation work in the generated small fixture). These are authoring/component prechecks, not evidence that09B2 is implemented or qualified. The Git working tree remains clean.
