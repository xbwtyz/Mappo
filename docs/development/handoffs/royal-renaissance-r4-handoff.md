# Royal Renaissance — continuation through R4

## Start here

This is the consolidated entry point for a replacement agent. It summarizes agreed ideas, implemented behavior, known failures and remaining work; linked source documents retain the detail. Prepared at native source `f25c7785a20e337bca6b8980a447bf2e0456f47b`, tree `e39b960cf9dec4dfc6e06f665663cb2480405e50`. This documentation commit is separate from that implementation source.

**R3 is qualified. R4 is implemented but NOT qualified: its browser test is red. Fix and requalify R4 before starting R5.** The owner is monitoring CI. After a candidate push, return without polling/waiting; resume on “green” or “fire”, independently verifying the reported completed evidence.

## Repository and authority

| Item | Verified state |
| --- | --- |
| Repository | xbwtyz/Mappo |
| Branch | `feature/new-world-native-foundation` |
| PR | [#165](https://github.com/xbwtyz/Mappo/pull/165), open, draft, unmerged |
| Main/base | `66fbd5bf43e93c5724e9fe5e3dc7a1a8b41fa8f9` |
| Native target | 0.4.0-dev / release 0.4.0 / Schema 12 |
| Public API | 0.33.0; Renaissance has not changed its contract/version |
| Current campaign | Royal Renaissance, inside Operation New World |
| Latest qualified playable | [R3 artifact 15579353903](https://github.com/xbwtyz/Mappo/actions/runs/46829462452/artifacts/15579353903) |

Owner explicitly permits routine pushes of in-scope approved work to this branch without asking again. Separate explicit approval is still required for merge, release, tag and deployment. Scope covers the agreed R0–R9 editor campaign, including necessary tests and corrections. Do not expand engine capabilities, authority, compute limits, schema or CI coverage under a UI batch. The exact three-document CI routing exception below was separately approved.

Read [AGENTS](../../../AGENTS.md), [development rules](../../contributing/development-rules.md) and [work-cycle policy](../../contributing/dev-opt-work-cycle.md). The approved new editor architecture supersedes the old three-tab timing/layout prescription for this campaign; it does not supersede integrity or release gates. Continue the existing unmerged native foundation instead of restarting it from main.

## Reading map — where the ideas live

| Document | Contents |
| --- | --- |
| [Renaissance campaign plan](../../plans/0.4x/royal-renaissance.md) | Approved revised ten batches, scope/exclusions, layout/architecture direction, qualification and branch-push authority. |
| [R1 concrete blueprint](../../plans/0.4x/royal-renaissance-r1-blueprint.md) | Layout dimensions, tool/input taxonomy, state transitions, refinement, Escape/focus, contextual command and inspector design. |
| [Desktop drawing](../../designs/royal-renaissance/desktop.svg) / [32:9 drawing](../../designs/royal-renaissance/ultrawide.svg) | Illustrative layouts; not engine output or fixtures. |
| [R0 census](../checkpoints/royal-renaissance-r0-census.md) | 153 original controls, 20 methods, 34 operation variants/33 names, 46 capabilities, replacement homes, source map and U01–U10 acceptance scenarios. |
| [Development ledger](../checkpoints/schema-12-royal-etiquette-expanded.md) | Historical batches, owner decrees, qualifications, failures/corrections and current candidates. Read the newest entries first. |
| [Open Kingdom charter](../../plans/0.4x/open-kingdom-developer-charter.md) | API/modding commitments and approved but unbuilt isolated API playground. |
| [API reference](../../api/0.33.0/reference.md) / [manifest](../../api/0.33.0/manifest.json) | Actual supported operations, kinds, units, limits, consent, references and diagnostics. |
| [CI policy](../../contributing/ci-policy.md) | Scout isolation and exact Renaissance documentation admission. |

The owner accepted the R1 layout as **usable for now**, explicitly expecting later upgrades. Treat presentation as replaceable. Do not confuse this with acceptance of every implementation or with a frozen visual design.

## Current red: first next action

R4 implementation source is `f25c7785a20e337bca6b8980a447bf2e0456f47b`.

- [Scout 46832010955](https://github.com/xbwtyz/Mappo/actions/runs/46832010955): completed successfully.
- [Draft routing 46832019624](https://github.com/xbwtyz/Mappo/actions/runs/46832019624): completed successfully.
- [Native Preview 46832010452](https://github.com/xbwtyz/Mappo/actions/runs/46832010452): FAILED; job `143291159775`.
- Browser failure at `scripts/development/native-browser-qa.mjs:2073`: expected `/Apply or cancel/` in `nw-status`; actual text was `Review exact affected records`.

Likely stale test expectation, supported by the current source: R4 deliberately disables different-tool actions during a pending review. The R2 regression was updated to assert that Select is disabled while Move is pending, but its later assertion still expects the old status message produced by clicking the formerly enabled button. Since there is no click, that message is not emitted. Inspect the exact lines and verify the intended accessible unavailable reason plus retained active tool/effects/full accepted snapshot. Preserve the review guard; do not re-enable a forbidden action, force-click it or remove immutability/effect assertions merely to pass. This handoff records the diagnosis; no corrective code is included in the documentation pass.

After correction, use the ordinary exact-head Scout and Native Preview triggers. Keep the build, browser assertions, canonical API boundary and protection coverage intact. Push once and give the owner the checks; do not wait for CI.

## Qualified R3 evidence

Exact `8912e96d0e232bc1369a6591573efd935dad3bf3`:

| Evidence | Result |
| --- | --- |
| [Scout 46829462542](https://github.com/xbwtyz/Mappo/actions/runs/46829462542) | 18/18 successful jobs; 106 seconds |
| [Native Preview 46829462452](https://github.com/xbwtyz/Mappo/actions/runs/46829462452) | Passed; 187 seconds; all fourteen RENAISSANCE_R3 flags true in Chromium and Firefox |
| [Draft routing 46829467435](https://github.com/xbwtyz/Mappo/actions/runs/46829467435) | Passed; 18 seconds |
| Artifact | 15579353903, source matches; HTML SHA256 `aa6d1bd651c535a8a69fa8e3be74939c54876ce1aee06edf198415ef555a1611`, 659000 bytes |

The older R2 runtime source `22677eda` had browser qualification; the CI-only correction `ca0fad6c` passed Scout 18/18 in 133 seconds with byte-identical native HTML. Do not relabel artifacts with a newer documentation/CI commit SHA. Focused draft qualification is not full review-ready/main qualification or owner hands-on acceptance.

## Implemented editor behavior

R2: compact document/tool/options shell; full-width map with bounded centered controls for ultrawide; collapsible/resizable inspector; persistent exact-effects review strip; Select/Move; direct Move-tool dragging plus preserved Q-drag; selection/preview/commit/cancel/history workflow; retained advanced workspace. Camera Fit reserves unobscured space. Advanced workspace has a fixed review area so live feedback cannot change gesture coordinates.

R3: Rotate/Scale tools; canonical numeric/snap/pivot controls relocate into compact UI and restore synchronously in advanced UI. Rotation/scale area handles draw and pick only the active transform. The old combined-handle checkbox remains usable in advanced mode. Roads offer numeric rotation; road scaling is unavailable. Numeric fields stay exact; snapping guides dragging. Arrow/WASD nudges apply in Select/Move; Rotate/Scale use their fields and handles. Field focus keeps shortcuts from hijacking text input. Tool switching clears incompatible legacy vertex/frontage/survey targeting only when no pending edit is lost.

R4 candidate: kind-specific accepted selection facts; raw IDs/details and selection filters in disclosures; shared Select/Move/Rotate/Scale/focus/copy/duplicate/related/clear/deletion-review/Fit commands across toolbar, inspector and context menu. Permissions reuse native authority resolution with selection-scoped caching; no second validator. Context menu uses explicit callbacks rather than hidden-button clicks, captures session/revision/selection token, rejects stale execution, supports arrows/Home/End/Enter/Space/Escape and focus return, and explains disabled actions. Right-click on a selected group member preserves the group; background right-click clears idle selection; a pending review retains its targets. Deletion requests a public API review and never auto-applies. Numeric property editing continues through R3's main tool controls.

## Architecture and traps

| Source | Responsibility |
| --- | --- |
| `src/native/preview-app.js` | Mount/controller, accepted-view selection caches, gestures, canonical UI/API routing and fixed command definitions. |
| `src/native/preview-workbench.js` | Shell composition, tools, workspace switching, safe camera rectangle and surface integration. |
| `src/native/preview-tools.js` | Select/Move/Rotate/Scale state and busy-switch guard; no world authority. |
| `src/native/preview-transform-controls.js` | Borrow/restore canonical DOM controls, preserving IDs/listeners/preferences and exact API dispatch. |
| `src/native/preview-editor-commands.js` | Fixed presentation command registry, fresh availability/dispatch, stale tokens, button surfaces and keyboard context menu. |
| `src/native/preview-contextual-inspector.js` | Read-only accepted facts and contextual action surface; technical/filter disclosures. |
| `src/native/preview-handles.js` | Existing area instruments, optional active-transform draw/pick filter. |
| Existing renderer/live/snap/inspection/vertices/frontage modules | Preserve qualified geometry, picking and unvalidated rendering behavior. |
| `src/native/public-api.js`, `preview-host.js` | Public facade and verified native transaction host. Do not replace them. |
| `scripts/development/native-standalone.mjs` | Isolated deterministic native single-HTML bundler. Legacy release build remains separate. |
| `scripts/development/native-browser-qa.mjs` | Existing exhaustive mounted regressions plus R2/R3/R4 cases, screenshots and result markers. |

Important implementation lessons:

1. Relocate canonical DOM nodes; never duplicate their IDs or listeners. Restore controls synchronously with workspace transitions, before queued canvas painting. Native details toggles and the toolbar button must use the same transition.
2. Keep live rendering outside expensive validation. API review is synchronous; do not introduce workers/async infrastructure just to show fake progress.
3. Review tokens and the complete ordered effects remain authoritative. Same-active-tool no-op may preserve review; different tool/target actions must not silently discard it. Revalidate command availability at activation.
4. Undo and Redo restore project content but advance revision. After a history roundtrip, capture the fresh full snapshot, explicitly check revision +2, then use that new snapshot for subsequent immutability assertions.
5. Keep viewport dimensions fixed during pointer gestures. Feedback panel height changes previously broke repeated-drag geometry assertions. Refitting after workspace size changes fixed the earlier 22-versus-24 whole-map selection failure.
6. Observe inspector border box so content scrollbar changes do not trigger unnecessary camera refits. Keep selection, review and accepted geometry independent of panel presentation.
7. Native area handles currently support parcels/buildings, not roads. Supported API rotation does not imply corresponding drag handles or universal geometry success.
8. Eligibility guidance is not Apply authorization. Native validators/transactions enforce actual protections and dependent geometry; never promise success just because an action is enabled.
9. Group transforms already exist and remain reachable. R7 reorganizes/verifies them; it does not authorize casually adding another group engine.
10. Saved groups are session-local; preferences save explicitly to local storage and exclude destructive authority. Do not silently add archive persistence.

## CI and delivery discipline

Default: exact candidate on this draft branch with `[native-foundation] [native-qualification-scout]`, applicable native tests, Native Preview and existing draft routing. Verify actual plan says isolated + Scout, not merely the commit message. No full tournament unless explicitly authorized. Keep full review-ready/main gates and twenty-runner architecture unchanged.

The guard checks the entire cumulative branch delta against pinned main, not just the latest push. R1 AGENTS/SVG docs originally triggered fallback to all 1,218 files/Grand despite the Scout marker. Owner separately approved admitting exactly `AGENTS.md`, `docs/designs/royal-renaissance/desktop.svg`, and `docs/designs/royal-renaissance/ultrawide.svg`. That correction is qualified and tested; unknown files, shared source, missing/deleted tests and moved baselines still escalate. Do not broaden the exception casually.

Use GitHub-first qualification; do not repeat the full CI locally. Local targeted command/handle/camera tests, syntax and standalone compile are useful. The local Chromium launcher lacks its executable, so no local mounted-browser pass is claimed. Hosted Native Preview supplies actual browser evidence and qualified playable artifacts. Return a playable with qualified implementation updates; never describe an unqualified candidate as green.

The owner said **do not wait for CI; they will report results**. Do not poll new runs after pushing, create reminders or continue a dependent batch before verifying their report. Also do not append an extra documentation-only push after green just for bookkeeping; include needed notes in the next real batch. This documentation consolidation is expressly prompted by the owner's continuity question; existing R4 runs were complete before it was written.

Shell Git is readable but has no write credentials here. Use the GitHub connection for writes. The established workflow builds a local commit, creates an identical tree through the connection, creates the remote commit, then advances the exact feature ref with `expected_sha` and no force. Assert tree equality. Commit metadata/SHAs differ; record actual remote identity. Preserve local originals if aligning the local branch to the identical remote tree. Never print full PR diffs or huge logs; summarize relevant evidence.

## Remaining campaign — retain this order

| Batch | Next deliverable / boundary |
| --- | --- |
| R4 | Correct current browser failure and qualify contextual inspector/shared commands. |
| R5 | Coherent road creation, width and supported point/edge editing tools, preserving numeric access and existing engine limits. |
| R6 | Discoverable qualified split/merge/straight intersection/weld workflows. Do not expand topology. |
| R7 | Multi-selection/groups and existing atomic group transformations; mixed-kind/protection/preview/history parity. |
| R8a | Close every remaining R0 control destination; preferences, layers, survey, diagnostics/recovery and remaining land/frontage/protection access. No speculative subsystem expansion. |
| R8b | Build approved but unimplemented isolated disposable-world API playground: curated examples, structured requests, responses, review/explicit Apply/cancel/reset/copy. Preserve user's world, history and permissions. No arbitrary code execution. |
| R9 | Actual mounted/offline/browser/ultrawide feature parity, U01–U10 scenarios and owner hands-on usability acceptance. |

After Renaissance: resume advanced Crossroads topology → Royal Road Crusade research/acceptance/performance → Open Kingdom modding/assets/declarative generation with separate contracts → Royal Coronation release preparation with separate publishing authority.

Deferred engine work remains served-road weld/access repair, broader bent-road intersections, move-induced contacts, simultaneous/multi-contact reconciliation, advanced topology consolidation and final road tournaments. No Schema 11-or-older migration during Schema 12 development. No executable mod runtime. The owner wants richer stats/research again later, but that is not permission to restart ARES-sized research or long tournaments inside this usability campaign.

The next agent should be able to continue from this file and the linked source documents without reconstructing the conversation. Historical candidate entries marked pending are evidence at that point in time; current GitHub results and this latest state take precedence.
