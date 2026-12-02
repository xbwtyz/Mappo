# Operation Fireproof — integration reliability

Owner authorization: “all green onwards with operation fireproof then back to operation transformer”, 2026-12-02 Pacific. Branch feature/new-world-native-foundation, draft PR165. Starting qualification: `18bc49c1e579b238631e84ae11870c00a6e5e7a5`, isolated Scout 18/18, mounted Native Preview and draft routing passed. No application runtime, schema, safety, workflow routing, CI jobs, test coverage or budget changes authorized. Continue I3 after exact-head Fireproof qualification; no unattended polling or publishing.

## F1 and F4 — mandatory before each feature push

Record the change contract and audit affected producers and consumers on the actual head. Inspect all changed or added source/test/manifest/docs paths, not just the new code. Search for old literal expectations and related fixtures across the tree. Review operation shapes, capability names, manifest and method inventory, compact/advanced controls and IDs, API playground admission, exact effects (including optional fields), selected-root eligibility, pointer capture and modes, coordinate/camera refresh, cancel/commit/history/archive and permissions. Explicitly mark relevant acceptance tests added/updated and untouched invariants. Review proposed diff a second time from the independent consumer perspective before updating the branch ref. A separate reviewer is useful if available; no claim that a second pass by the implementing agent is independent execution. Do not invent test results; qualification remains hosted. Use existing Scout + Native Preview for runtime-sensitive or browser-test changes. No new preflight CI workflow, no duplicate local full suite.

## F2 and F3 — reduce duplicated contracts and fragile fixtures

Use the versioned public API manifest as the browser's expected capabilities and methods. Preserve exact capability equality and every existing required control; additionally compare mounted public method namespace exactly. Node tests continue comparing manifest against real API, enumerating canonical requests and admission. Do not read the actual API to generate expectations. Extract a test-only camera frame sampler and coordinate projection, capturing accepted archive then canvas rectangle after tool/view transitions and per successive drag. Centralize expected effect text, with strict actor requirements where historical fixtures require explicit actor and optional prefix for single-root operations. Preserve order and exact IDs, action, kind, actor and existing geometry tolerances. Unit-test helpers; run existing suites, no extra CI jobs. Avoid rewriting historical archive/gesture fixtures unnecessarily.

## F5 — baseline and prospective tracking

Recent sample: four completed development batches (group deletion, I1a, I1b+c, I2); eight mounted qualification attempts; one first-pass success (25%), four failures, four successes. This is a selected recent window, not repository lifetime reliability.

| Batch | First attempt | Failure classification | Corrective attempts | Qualified run |
|---|---|---|---|---|
| Group deletion | [46975392375](https://github.com/xbwtyz/Mappo/actions/runs/46975392375) | Stale group retirement assertion | 1 | [46975864755](https://github.com/xbwtyz/Mappo/actions/runs/46975864755) |
| I1a | [46976981924](https://github.com/xbwtyz/Mappo/actions/runs/46976981924) | None | 0 | same |
| I1b+c | [46978864274](https://github.com/xbwtyz/Mappo/actions/runs/46978864274) | Stale camera frame; [46979469314](https://github.com/xbwtyz/Mappo/actions/runs/46979469314) optional actor formatting | 2 | [46980168951](https://github.com/xbwtyz/Mappo/actions/runs/46980168951) |
| I2 | [46982223920](https://github.com/xbwtyz/Mappo/actions/runs/46982223920) | Duplicated capability census drift | 1 | [46982868415](https://github.com/xbwtyz/Mappo/actions/runs/46982868415) |

Record each subsequent batch's first submitted SHA, exact workflow IDs, conclusions, failed assertion/root cause classification and correction, repeat of a known category, actual job-duration sums when available, and qualification result. Unknown times stay unknown; never equate elapsed wall time with runner minutes or billed time. Baseline runner durations unavailable from retrieved job metadata, not estimated. Compare rolling 10 completed batches, report numerator/denominator and sample caveat. Targets: >=90% first-pass, zero repeats of known preventable causes, zero added routine jobs, zero removed tests, zero compute-budget change. Do not label legitimate runtime defects as fixture errors or suppress them.

## Acceptance and rollback

Existing mounted suite must pass in both browsers; exact API and controls inventory, all prior geometry/authority/history checks retained; new helper tests cover positive and negative inputs, actor optionality, and changed camera frame. Existing CI routing untouched. Revert maintenance commit if needed, retain evidence, no engine change. Resume Operation Transformer I3 (default-visible gizmos, draggable pivot, axis mode and numeric feedback) only after exact-head qualification. Scope excludes a full browser suite rewrite and automated background monitoring.
