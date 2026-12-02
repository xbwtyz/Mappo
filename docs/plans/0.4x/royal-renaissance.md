# Royal Renaissance — usable editing first

## Authority and scope

Owner approved the revised sequence with “great, modify the plan as you have suggest and begin” on 2026-12-01 Pacific. This supersedes the proposed R0–R9 sequence in the incoming handoff. Continue on draft PR #165, `feature/new-world-native-foundation`, inheriting qualified New World functionality. Main remains `66fbd5bf43e93c5724e9fe5e3dc7a1a8b41fa8f9`; this campaign continues the existing native development branch rather than restarting its unmerged foundation from main.

Goal: the owner can discover and test qualified engine operations without fighting the editor. Deliver a complete usable road editing workflow at R2, then expand it. Preserve existing capabilities without giving every capability a permanent button. R0 is a bounded source audit, not an open-ended research campaign. R1 turns the approved direction into concrete layout and interaction decisions before major implementation.

Authorized scope includes the editor shell, input and tool presentation, contextual inspector and commands, existing road/junction and group operations, preferences/diagnostics organization, city/roads-only generation and the separately isolated public API playground. The new information architecture deliberately supersedes the older three-tab layout requirement for this campaign. Existing authority, exact-effect consent, atomicity, independent validation, history, offline distribution and browser requirements remain operative.

Excluded: new geometry/topology capabilities, broader served-road welding, bent crossings, move-induced intersections, multiple contacts, compute increases, schema changes or legacy migration, executable mod runtime, CI coverage changes, full tournaments, merge, release and deployment. Deferred topology resumes only after Renaissance qualification and owner usability acceptance.

## Entry evidence

A3 is qualified at `2eec578c9bb9a2b8dcfa134e2f5e48b90afb5739`, tree `7de18c8b0d214f87e264ccb39cc99199de9cd455`:

| Evidence | Result |
| --- | --- |
| [Scout / Fast Checks 46819898867](https://github.com/xbwtyz/Mappo/actions/runs/46819898867) | 18/18 jobs successful; 88 seconds |
| [Native Preview 46819898880](https://github.com/xbwtyz/Mappo/actions/runs/46819898880) | Successful; 173 seconds; Chromium and Firefox `ROYAL_WELD_A3` records each confirm all ten interaction assertions |
| [Draft routing 46819905956](https://github.com/xbwtyz/Mappo/actions/runs/46819905956) | Successful; 11 seconds; full regression jobs correctly skipped for draft |
| [Playable artifact 15574652748](https://github.com/xbwtyz/Mappo/actions/runs/46819898880/artifacts/15574652748) | Exact source SHA matches; unexpired when inspected |

Native log reports HTML SHA256 `8b9095ccc81773116048adbb228f00e1056cf980ac25f34095fd2fb3a9591717`, 639315 bytes. Artifact ZIP digest is separately `383181cd3ced4d0e88932f7ba168e701f2841d6d9cc1e5e281d461ca8d91d79d`. Run metadata, job/step conclusions, browser assertion logs and artifact metadata were independently retrieved. This is focused draft qualification, not full review-ready CI or owner hands-on acceptance.

## Revised ten batches

| Batch | Deliverable | Acceptance |
| --- | --- | --- |
| R0 — Capability census | Every mounted control, public method and operation variant assigned a destination; five priority workflows; evidence and known gaps. | Source inventory complete, no silent feature removals, no invented usability measurements. |
| R1 — Interaction blueprint | Concrete desktop/ultrawide layouts, tool taxonomy, edit-state transitions, focus and command rules. | Resolve layout and behavior before major implementation; reviewable against fixed scenarios. |
| R2 — First usable workbench | Compact shell plus roads-only generation → select road → Q-drag/nudge → live preview → reviewed effects → E/Apply or Escape → undo. | Complete mounted workflow in both browsers, repeated movement from accepted position, visible state/refusal feedback, owner playable copy. |
| R3 — Reliable editing controls | Consistent numeric movement, configurable steps, rotation, eligible scaling, snapping and existing pivot controls. | Pointer/numeric/keyboard parity; supported object kinds explicit; no new road scaling promise. |
| R4 — Inspector and contextual commands | Relevant object properties and shared action availability across inspector, toolbar and expanded right-click menu. | Common actions discoverable; disabled actions explain why; keyboard focus and dismissal tested. |
| R5 — Road geometry tools | Existing creation, width and supported point/edge operations presented as coherent tools. | Discoverable creation and shape editing; supported endpoints/interior controls distinguished; review exact dependents. |
| R6 — Junction and topology tools | Existing split, merge, straight intersection and bounded weld operations. | Clear source/destination and eligibility; qualified engine limitations retained; no inferred connection by proximity. |
| R7 — Multiple objects | Shift selection, box selection, saved selection groups and existing atomic group operations organized together. | Mixed/unsupported selections explain availability; preview/commit/cancel/history remain atomic. |
| R8 — Capability completion and workspace | R8a closes remaining control destinations, organizes preferences/layers/surveys/diagnostics; R8b builds approved isolated API playground. | Separate acceptance for workspace and disposable-world isolation. No new group persistence or declarative generator expansion. |
| R9 — Renaissance acceptance | Feature parity, mounted scenarios, offline/browser/layout checks and owner hands-on acceptance. | Every inventory item accounted for; recorded scenario results; ordinary editing no longer requires hunting through unrelated controls. |

R2 already includes selection, essential inspector facts, state feedback, effects and refusal explanations. Later batches deepen these; they must not postpone the feedback needed to test earlier work. Preserve reachable existing controls during staged replacement, using clearly named advanced panels where necessary. R7 reorganizes and verifies existing group behavior; it does not remove it until then. Owner testing begins at R2 and recurs after every implementation batch.

## Interaction contract to finalize in R1

| Event or state | Required behavior |
| --- | --- |
| Idle selection | Single click selects; show relevant kind, properties and actions. Preserve Q movement modifier, Shift multi-selection, WASD/arrows, configurable step, E and Escape, including saved keybindings. |
| Tool activation | One clear active canvas tool; show its inputs and relevant shortcuts. Separate selection, movement, rotation, scale, vertices, road creation, topology targeting and measurement. Availability follows actual supported kinds. |
| Live gesture | Unvalidated geometry is visibly distinct from accepted geometry. No accepted-world mutation. Release or explicit preview uses the existing synchronous public facade. |
| Review | Show current proposed geometry and the complete effects, including companion changes and retirements. E/Apply approves that exact current review only; no ordinary-edit checkbox. |
| Refusal | Explain what failed, affected records and a supported next action where diagnostics permit. Distinguish unsupported capability, geometry, permission, stale review and runtime fault; detailed diagnostics expandable. Never invent a repair guarantee. |
| Selection/tool switch during review | Recommended R1 rule: require Apply or Cancel before changing edit target/tool; permit navigation and diagnostic focus. No silent apply or discarded proposal. Reconcile existing translation refinement explicitly. |
| Escape | Close context menu first; otherwise cancel gesture/review/targeting before exiting a tool. Cancellation preserves accepted world and restores a documented selection/tool state. |
| Text entry | Movement, delete and apply shortcuts must not hijack fields or contenteditable controls. Define Escape separately and test it. |
| Revision/session change | Invalidate old geometry references, targeting and review tokens. Any deferred presentation must match current session/revision and proposal identity. Do not introduce workers or async validation merely for this guard. |
| Focus loss/pointer cancellation | Release movement modifier and pointer capture, cancel unaccepted gesture, retain accepted state. |
| History/archive | Use public API; present actual receipts. A committed presentation fault must not cause a duplicate Apply. Save accepted world, never an uncommitted candidate. |

The API is currently synchronous. Visible pending/validating state must describe real work; no artificial async layer or fabricated progress. Expensive validation remains outside pointer-move rendering. Refining a reviewed translation must obtain a fresh review and consent; a restored earlier preview after failed refinement must be clearly identified and never silently committed.

## Layout and architecture direction

Compact primary tools, canvas-adjacent active-tool controls, collapsible/resizable contextual inspector, compact status and separate workspace panels. Test conventional desktop and 32:9 viewports with usable vertical space. Avoid mandatory journeys across the full ultrawide; ensure the canvas retains a visible keyboard focus indicator. Do not force a tutorial.

Inspect source boundaries before extraction. Reuse `preview-renderer`, `preview-inspection`, `preview-handles`, `preview-vertices`, `preview-live`, `preview-snap`, `preview-administration`, preferences and diagnostics. Extract presentation/composition, input routing, tool state and shared command availability in bounded steps. The shared command layer describes UI availability and dispatches through the existing public facade; native validation remains authoritative. Do not implement a competing eligibility engine or promise success from a toolbar's enabled state.

Accepted changes remain UI → public API → native transaction host → independently verified Schema 12 world. Preserve mod/API parity; public contract changes require the reference, manifest, compatibility record and executable evidence together. Presentation-only reorganization does not itself require an API version bump.

The API playground is approved but NOT implemented at admission. R8b must mount a disposable world with its own host/facade, structured requests, curated examples, review/explicit Apply/cancel, reset and copy controls. Demonstrate that accepted user city, history, permissions and archive remain unaffected. No arbitrary code execution or plugin loader. See [Developer Charter](open-kingdom-developer-charter.md).

## Qualification and completion

Use the fixed scenarios in [R0 census](../../development/checkpoints/royal-renaissance-r0-census.md). Record automated results separately from owner completion, unaided completion, dead ends and hidden-control dependence. Timing measurements are prospective, not invented baselines. Add mounted assertions that exercise new UI through real pointer/keyboard controls and check accepted state through the facade. Do not substitute API-only calls for UI testing.

GitHub-first qualification; Scout and relevant Native Preview checks for implementation, exact source and artifact identity, no unnecessary local CI duplication. Documentation-only passes use existing docs routing without tournament markers or synthetic production changes. Preserve full review-ready/main gates. Provide the qualified playable with implementation updates; docs-only updates retain the existing qualified artifact.

Each batch records scope, checks, effects, rollback and next action. Revert a bounded UI batch if needed while preserving source inventory/evidence. Stop for out-of-scope authority/schema/engine/CI changes or mandatory acceptance decisions. Approval covers in-scope corrections and continuation; merge/publishing remain separate.

## Standing branch-push authority

Owner explicitly authorized pushes without repeated permission on 2026-12-01 Pacific and directed confirmation of `feature/new-world-native-foundation`. Live PR #165 and its head ref independently confirm that branch. This authorization covers in-scope development commits to that branch, including R0 and R1; retain separate explicit approval for merge, release, tags and deployment. Use the GitHub connection when shell Git has no write credentials. A local commit may be recreated through the connection with identical tree contents and different commit metadata; record the actual remote SHA rather than claiming the local SHA was published.

## Status

R0/R1 design and R2 workbench are complete under the recorded focused qualification. R3 is qualified at `8912e96d` (Scout 46829462542, Native Preview 46829462452, artifact 15579353903). Owner hands-on acceptance remains distinct. R4 is implemented at `f25c7785` but its browser qualification is red: Native Preview 46832010452 fails an outdated status-message assertion after the new disabled-tool guard; Scout 46832010955 passed. Fix and requalify R4 before R5. See the [consolidated continuation handoff](../../development/handoffs/royal-renaissance-r4-handoff.md) for exact evidence, architecture, decisions, traps and remaining ideas.


## R3 implementation scope

Owner directed R3 after the qualified R2 workbench. Add main-workbench Rotate/Scale tools and their existing numeric, snapping and custom-pivot controls. Reuse the canonical DOM controls/listeners and restore their original locations in the advanced workspace. Active tools draw and pick only their own eligible area handles; legacy combined guides remain available. Roads expose numeric rotation with explicit unsupported-scaling feedback; no road scaling or new geometry capability. Arrow/WASD translation applies in Select/Move; Rotate/Scale use exact numeric fields and eligible handles, without silently submitting a translation. Keep field-focus isolation, current-review Apply/Cancel and saved preferences. Scripted API calls retain their existing contract.

The R3 candidate includes targeted mode/handle/camera tests and mounted numeric/API effect parity, custom pivot, rotation and move snapping, exact keyboard step, same/other-tool review guards, field focus, undo/redo, invalid input and canonical control restoration checks in Firefox and Chromium. Qualification is tracked by the exact candidate checks on draft PR #165: isolated Scout plus Native Preview, with a playable artifact. No full tournaments, API/schema/engine/CI policy change or publication. R4 follows qualification; owner hands-on acceptance remains distinct from automated checks.

## R4 implementation scope

After independently verified R3 qualification (Scout 46829462542 and Native Preview 46829462452 on source 8912e96d), the R4 candidate adds kind-specific accepted selection facts and shared availability/commands across toolbar, inspector and map context menu. Preserve the R3 numeric controls, legacy advanced workspace and complete exact-effects review pipeline. Add readable permission/unsupported/pending explanations, keyboard menu navigation, stale session/revision/selection rejection, group retention, background context and explicit deletion review. Raw IDs and technical details remain available behind disclosures. Qualification is the candidate's isolated Scout plus Native Preview; owner reports results. Next is R5 after green. No new engine capability, public contract, schema, CI policy, release or deployment is included.

### R4 browser qualification correction (pending)

The completed Native Preview 46832010452 failed at the R2 repeated-movement regression (line 2073), expecting the old refusal status after a tool-switch click. R4 intentionally disables different-tool commands during a pending review; no click is dispatched. The correction asserts the actual shared disabled Select reason on toolbar and inspector, the visible inspector explanation and its accessible association, retained Move tool, review state, enabled Apply, identical ordered effect text and unchanged full accepted snapshot before the normal keyboard commit. Existing repeat-move, revision, history and later R3/R4 cases remain intact. No runtime, API, schema, CI or protection changes. Requalification requires exact-head Scout and Native Preview (both browsers); no green or new playable is claimed yet. R5 remains gated. Rollback is confined to this test/documentation correction.

## R4.1 qualified and R5 implementation candidate

R4.1 exact head `55a2f4623b02f10d4a504a4e89da32de069d38b4` passed Scout [46833225841](https://github.com/xbwtyz/Mappo/actions/runs/46833225841) (18/18, 105 s), Native Preview [46833225823](https://github.com/xbwtyz/Mappo/actions/runs/46833225823) (190 s; all 13 R4 flags true in both Chromium and Firefox), and draft routing [46833235565](https://github.com/xbwtyz/Mappo/actions/runs/46833235565) (13 s). [Qualified playable 15579963762](https://github.com/xbwtyz/Mappo/actions/runs/46833225823/artifacts/15579963762) matches the exact source; HTML SHA256 09324f6666487d3d7af917f9d2dd498974adf5ac2c92f253791587e02f0719e2 (669825 bytes). Owner reported green. This is focused qualification, not full review-ready or hands-on acceptance.

R5 candidate exposes Create road and Road shape through the shared command registry (toolbar, inspector and map menu). The compact inspector groups exact junction coordinates, ordinary connection between existing junctions and width; the shape tool groups width, existing indexed/pointer point insertion/movement/deletion and exact numeric interior coordinates. Endpoints remain junction-owned; whole-segment movement is not supported. Creation is numeric; map-based creation targeting, split/merge/crossings/weld presentation and other advanced controls remain outside this change. Canonical DOM nodes/listeners are restored synchronously in Advanced tools. The new compact fieldsets disable competing inputs during review/gesture; existing public facade, exact-effect consent, engine validation and history remain authoritative. No public API/schema/engine/CI expansion. Mounted R5 tests cover actual compact creation, width, insert click, live drag cancellation, numeric point move/delete, exact reshape, complete effects and accepted snapshots, undo/redo and control restoration. Qualification pending exact-head Scout and Native Preview in both browsers; revert this bounded presentation/test change if needed. R6 follows verified green.

### R5.1 qualification correction (pending)

R5 exact candidate `d0d8748c`: Scout [46834411508](https://github.com/xbwtyz/Mappo/actions/runs/46834411508) and draft routing [46834420418](https://github.com/xbwtyz/Mappo/actions/runs/46834420418) passed; Native Preview [46834411624](https://github.com/xbwtyz/Mappo/actions/runs/46834411624) failed in Chromium at line 2289 on the disabled edge option. R5.1 inspects the actual native option's disabled property and CSS disabled state, separately checks the enabled parent select and active visible Road shape tool, and preserves the full accepted snapshot. Playwright's label-following state query can retarget an option to the enabled enclosing select. Also order point-move and point-delete API parity probes before choosing the mounted indexed control: public vertex preview deliberately synchronizes selection and clears indexed targets. Retain actual mounted inputs, exact effect comparisons, full snapshots, fixed endpoint, history and advanced restoration assertions. No runtime or policy changes. Exact-head Scout and dual-browser Native Preview required before R6; no qualification claimed pending results.

## R5.1 qualified and R6 implementation candidate

R5.1 exact head `663b20643a8d531eb540a12b0ff7f7f3b1376d54` passed [isolated Scout 46835126110](https://github.com/xbwtyz/Mappo/actions/runs/46835126110) (18/18, 121 s), [Native Preview 46835125956](https://github.com/xbwtyz/Mappo/actions/runs/46835125956) (167 s, all 15 R5 flags in each browser), and [draft routing 46835133517](https://github.com/xbwtyz/Mappo/actions/runs/46835133517) (13 s). [Qualified artifact 15581347655](https://github.com/xbwtyz/Mappo/actions/runs/46835125956/artifacts/15581347655) exact source; HTML SHA256 2befc60bc2154eae624f70cb815169a400241f598cf399b46bbf3183835c9df8, 675371 bytes. Owner reported green; hands-on and full review-ready acceptance remain distinct.

R6 candidate adds a shared Topology tool with road split distance and explicit straight crossing controls for one selected road, and merge/weld for one selected junction. Relocate canonical endpoint/width inputs between creation and crossing, restoring their original advanced homes; no duplicate listeners/IDs. Retain explicit weld source and pointer destination, Escape, exact reviewed retirement/rewire and selection of surviving target. Eligibility text describes existing limits; the API remains authoritative, including strict ordinary creation and degree-four merge refusal. Compact topology controls disabled during pending review. Mounted R6 tests use existing qualified served split/merge/crossing fixtures and unserved weld geometry, actual compact controls, effect parity, full snapshots, cancellation, history, fixed topology limits and restoration. No implicit weld, new engine capability, schema/API or CI changes. Exact-head Scout and both-browser Native Preview pending; R7 only after green. Rollback is confined to this presentation/test batch.

## R6 qualified and R7 implementation candidate

R6 exact head `f99293cd2f78ee13959b7f8f2d908cc911e64bc8` passed [isolated Scout 46835863820](https://github.com/xbwtyz/Mappo/actions/runs/46835863820) (18/18, 116 s), [Native Preview 46835863924](https://github.com/xbwtyz/Mappo/actions/runs/46835863924) (191 s, all 16 R6 flags in each browser), and [draft routing 46835871229](https://github.com/xbwtyz/Mappo/actions/runs/46835871229) (11 s). [Qualified playable 15582471145](https://github.com/xbwtyz/Mappo/actions/runs/46835863924/artifacts/15582471145) exact source; HTML SHA256 a4b969e8ad27a8d6eb922561137840eeac08c42548a9d8b4c8357374336ee474, 677850 bytes. Owner green; hands-on acceptance remains separate.

R7 candidate exposes Groups through the shared command surfaces. Existing Shift toggle/marquee, origin and kind filters, bulk/invert, saved selection groups, formation and replication controls are organized in a compact inspector panel; group Move/Rotate/Scale remain in their dedicated tools. Canonical nodes and listeners return to Advanced tools. Eligibility guidance distinguishes area-only and mixed/unsupported roots and explains operation count limits; the existing API remains authoritative. Compact inputs disabled during pending review/gesture; no new group persistence, operation semantics, transaction authority, API, schema or CI changes. Mounted tests exercise real Shift/marquee and saved groups, filter selection, atomic group movement and formation parity, review guards, clipboard immutability, mixed-kind guidance, history and restoration. Existing advanced operation regressions remain intact. Exact-head Scout and dual-browser Native Preview pending. R8a only after green.

## R7 qualified and R8a implementation candidate

R7 exact head `1d99308afce3b7ed450c287142848671960c1cd9` passed [isolated Scout 46836912443](https://github.com/xbwtyz/Mappo/actions/runs/46836912443) (18/18, 102 s), [Native Preview 46836912434](https://github.com/xbwtyz/Mappo/actions/runs/46836912434) (182 s, all 15 R7 flags in each browser), and [draft routing 46836920187](https://github.com/xbwtyz/Mappo/actions/runs/46836920187) (21 s). [Qualified playable 15582967855](https://github.com/xbwtyz/Mappo/actions/runs/46836912434/artifacts/15582967855) exact source; HTML SHA256 d5decc3ddcce018253ae5a594dd546730a5745b7942fa66721774e07528c37f4, 682966 bytes. Owner green; hands-on acceptance remains separate.

R8a candidate adds shared Vertices (area/access path), Frontage, Land, Measure, Protections and Workspace destinations. Existing road point controls relocate to the appropriate vertex panel; fixed path endpoints and area-only edge movement remain unchanged. Workspace has one selected layers/preferences/diagnostics-recovery panel; existing local-storage consent and report exclusions remain authoritative. Explicit movement recovery/clearance controls exposed in Select/Move. Preserve original advanced homes and listeners, current API/schema/engine and exact reviewed authority. Compact fieldsets lock competing input while busy. Mounted checks cover actual compact layer, preference, report, survey, vertex, frontage, protection and land controls; accepted-state parity, guards, history, canonical restoration and unique IDs. Original full-control tests retain wider capability coverage. No new engine operation or legacy migration. R9 will complete the full census/owner usability gate; R8b isolated API playground remains unimplemented. Exact-head Scout and both-browser Native Preview pending.

### R8a.1 camera correction (pending)

R8a exact head `46a5a038` Native Preview [46837863285](https://github.com/xbwtyz/Mappo/actions/runs/46837863285) failed in Chromium at the existing R4 camera archive probe (line 2210). Toolbar expansion exposes an existing layout invalidation race: onLayout nulled the camera while scheduling a later frame, so an immediate Save serialized empty camera keys. Keep the last valid camera while marking the refit pending; consume the flag in paintScene, flush pending layout before pointerdown and mounted Save, and reset it on world replacement. Preserve current archive validation, synchronous authority and all existing R4 assertions. Add deterministic same-task Inspector toggle → Save in both directions before RAF, with finite positive camera and unchanged accepted snapshot checks. Exact-head Scout and dual-browser Native Preview required before R8b. No engine/API/schema change.
