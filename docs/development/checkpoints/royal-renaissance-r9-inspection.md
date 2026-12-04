# Royal Renaissance R9 — final inspection

Candidate audit, not owner acceptance. Branch feature/new-world-native-foundation, draft PR #165. R8b exact-head qualification recorded in the [campaign plan](../../plans/0.4x/royal-renaissance.md). The R0 census enumerates 153 original control IDs, 20 facade methods, 34 operation variants and 46 capabilities. All 153 IDs remain in the standalone source; all 46 capability strings match the facade source. R9 embeds the original inventory in the existing mounted harness and checks it in both modes and each browser. Original methods and operation contracts unchanged; no engine/API/schema or CI policy change. Retire, related and focus legacy buttons are retained in Advanced; compact commands are the equivalent shared registry actions. Not every API method requires a dedicated playground button; executable requests remain available to trusted integrations via the documented facade. No arbitrary execution.

## Scenario evidence and owner checklist

The mappings below refer to mounted assertions in native-browser-qa.mjs on qualified R8b and earlier cumulative runs. R9 reruns them on the exact candidate; results pending. The prior tests are evidence of scenario components, not a claim of unaided human completion or full compact end-to-end parity in every variant.

| Scenario | Automated evidence | Owner check | Owner result / time / dead ends |
| --- | --- | --- | --- |
| U01 | R2 roads-only selection and R4 inspector facts | Generate roads-only, select and identify a road | Pending |
| U02 | R2 repeated Move drag + prior Q-drag regression; undo/redo | Q-drag road, E, repeat from accepted pose, undo/redo | Pending |
| U03 | R3 exact step and field focus, existing keyboard tests | Set step, type in field, nudge on map | Pending |
| U04 | R3 rotation tool and existing road rotation tests | Rotate road, cancel; retry, apply | Pending |
| U05 | R5 width, insertion, fixed endpoints, drag, removal, history | Shape road; move/remove interior point; width | Pending |
| U06 | R6 split/merge/crossing/weld, refusal and history | Create junctions/road, split/merge, weld | Pending |
| U07 | R4 lock reason, existing diagnostic focus and refusal tests | Refuse protected edit, focus implicated records, cancel | Pending |
| U08 | R2/R4 review guard, R9 document/history guard | Attempt tool/selection/history/generation switch during review; Escape | Pending |
| U09 | R7 Shift/marquee, formation, mixed-kind explanation | Select group, apply one formation; try mixed scale | Pending |
| U10 | Existing archive roundtrips, R8a workspace, R8b isolated playground, R9 save guard | Save/reopen, change workspace, experiment in sandbox | Pending |

Test at normal desktop and 32:9 ultrawide; record which controls required Advanced, any misleading disabled explanation, timing only if measured, and problems affecting ordinary edits. Owner can accept the provisional layout or require bounded corrections. Automated green alone does not satisfy this gate.

## Destination reconciliation

Original controls remain intact with canonical listeners and advanced homes. Compact routes: document and navigation bar (generate, archive, history, fit/zoom); Select/Move and recovery, Rotate/Scale and snapping/pivot; road creation/shape/topology; Groups; Vertices/Frontage/Land/Protections/Measure; Workspace layers/preferences/diagnostics and recovery; persistent effects and refusal focus; contextual selection/filter/related/focus/delete; API playground. R9 checks inventory identity and API availability, not simultaneous visibility/enabled state. Detailed assignments remain in [R0](royal-renaissance-r0-census.md).

## Gate

Exact candidate isolated Scout plus both-browser Native Preview with R9 flag, prior regression evidence and downloadable standalone. Final owner hands-on acceptance remains required before deferred topology resumes. No review-ready CI, merge, release, publishing or deployment authorization. Rollback restricted to R9 layout/document guard and inspection additions.

### R9.1 archive comparison correction

Exact R9 head `5600ff6ad75c1a6fb734a965d1052bcde1d77183`: [Scout 46840254936](https://github.com/xbwtyz/Mappo/actions/runs/46840254936) and [draft routing 46840263110](https://github.com/xbwtyz/Mappo/actions/runs/46840263110) passed; [Native Preview 46840254662](https://github.com/xbwtyz/Mappo/actions/runs/46840254662) failed in Chromium at harness line 2542. The new accepted-only save assertion compared the canonical archive's sorted records with the live snapshot's internal array order. Compare complete canonical world bytes using the existing archive helper instead, and independently assert the full live world/history snapshot, enabled Apply and unchanged ordered effects immediately after Save. No runtime or authority changes, no removal of prior assertions. Final inventory/layout checks and both-browser qualification remain pending; owner acceptance separate.

## R9.1 qualified — owner inspection remains open

Exact head `29914353954075dad31e562d75db0fd94c7bc55b` passed [isolated Scout 46840720830](https://github.com/xbwtyz/Mappo/actions/runs/46840720830) (18/18, 93 s), [Native Preview 46840720760](https://github.com/xbwtyz/Mappo/actions/runs/46840720760) (187 s, R2–R9 flags in Chromium and Firefox, 153 control IDs, 20 facade methods, 46 capabilities), and [draft routing 46840730025](https://github.com/xbwtyz/Mappo/actions/runs/46840730025) (15 s). [Qualified standalone 15584771566](https://github.com/xbwtyz/Mappo/actions/runs/46840720760/artifacts/15584771566), HTML SHA256 4aa90f1ee464bc88576d4d31b066de44fec37ed5ce9c90d1810598f0dbb6553c, 707097 bytes. All automated Renaissance milestones qualified; owner hands-on acceptance remains open. The owner reported a connected-road width refusal during testing. Source confirmation identifies a deferred engine capability rather than a failed compact control. No merge or release authorized.

### Owner observation U05 — known engine limitation

Connected bent road width change refused with the explicit unsupported-capability diagnostic above. Source-confirmed; this does not imply a faulty UI control or a geometry conflict in the particular pictured city. Exact archive, old/new width and identities were not supplied. U05 owner completion remains pending. Track a connected bent road as a required future fixture under [Connected-road width reconciliation](../../plans/0.4x/connected-road-width-reconciliation.md). The owner has requested the roadmap change, not engine implementation or acceptance of the full Renaissance.
