# Royal Waters — grouped split-bridge movement correction

Owner reported moving the two continuing bridge roads by dx7.412/dy0 and receiving `bridge station outside carrier`. Scope: reproduce and correct this bridge/group defect while preserving every existing test, limit, geometry/access/authority rule, schema, frozen control and offline distribution. No merge, release, deployment, migration, main/archive write or history rewriting.

Baseline is `ccf9502133e6a4b39cc3036fd0a191cca7337ef4`, open draft PR165 on `feature/new-world-native-foundation`. Independently verified Fast Checks48113299946, Security Sentinel48113299259 and Qualification48113299314 completed successfully against that exact parent. Baseline HTML SHA256 `8a40707701e9790dd420338009aab1d30744c6ea37c29f8cfc52d1153a1b4f62`, 1,275,181 bytes. Historical seals remain unchanged.

## Reproduced cause and visible behavior

The first oblique carrier had canonical length133.1128085204899; translating its represented endpoints by7.412 changes the binary64 calculated length to133.11280852048986. The exact bridge interval terminal still stored the former length. This is not an actual extension beyond the shared endpoint. Group translation also lacked the existing single-road bridge-completion path.

Whole-carrier translations now derive an exact new terminal marker only when the stored marker exactly equals the old canonical carrier terminal length and every represented carrier point is proven to equal its requested translated point. Interior metre anchors remain unchanged. There is no tolerance, clamping, percentage scaling, generic shortening permission or inferred relocation. The bridge reshape is visible in Review and requires the original bridge/carrier authority and automated reshape permission. IDs, appearance, payload, relationships and allocation remain protected.

Group direct/same-provider/alternate-provider completion now uses the same bounded dependent-bridge constructor as single-road movement. Its independent proof restores the original bridge records in a detached root, independently derives the actual road/access delta, reconstructs only the permitted bridge completion from the accepted original project and exact intent, compares the complete actual proposal/effects, and validates the actual final city. Missing effects, forged anchors/payload/unrelated writes, protection and exhaustion reject.

The owner's exact two-road selection remains physically invalid after fixing the marker: it stretches the attached 1.39 m stub into a corridor overlap. The actual geometry refusal is now exposed to the useful error UI. Selecting that stub together with both continuing bridge roads makes the same dx7.412/dy0 move pass Review, Apply, Undo and Redo on the owner's saved city. This does not authorize moving an unrelated object, dropping access, accepting overlaps or silently expanding selection. The uploaded save was read locally and is not committed.

## Evidence

- 46 waters tests pass, preserving all prior42 and adding four tests: exact/reversed terminal-marker completion and history/persistence; retained collision and bridge-protection refusals; independent forged-delta rejection; and false-green browser-receipt rejection.
- Waters plus group-delta/translation/host/recovery/coordinator suites:101 passing cases. Public API/diagnostic/scheduling suites:73 passing cases. Exact-build/aggregate controls:2 passing cases. Total176 focused local cases, no final failures or skips.
- Chromium and Firefox pass the new actual browser group journey: select both continuing roads with Shift-click, observe the real corridor rejection without the station error, Cancel without mutation, add the stub with Shift-click, Review the bridge companion effect, Apply, verify exact endpoints and unchanged interior anchors/customization/allocation, independent archive admission, Undo/Redo and downloaded Save/Open.
- Retained automatic-bridge journeys pass in both engines on the same final build. Existing bridge and water receipts remain mandatory.
- New group receipt is required inside the existing current-law workers and exact same-run aggregate, bound to source/run/attempt/engine/build and canonical deterministic fixture input. It requires actual refused Review work2M, accepted Review2M, Apply4M and independent6M work with complete selection/anchor/collision/consent/history/persistence flags. Missing or foreign evidence rejects. No new CI jobs, workers, shards, parallelism or timeout changes.
- A synthetic setup initially used noncanonical entity-array order and failed the exact Save/Open comparison. The fixture is now created in exported canonical ID order; all exact comparisons remain. No assertion was weakened.

Candidate HTML SHA256 `518f3ca9d029c5b31d43fbae90908e7da8dfc4b09cee5c7da70901549b609743`, 1,277,350 bytes. See `../metrics/royal-group-bridge-seal.json`; the preceding useful-diagnostics build is independently reconstructed from frozen history. API0.48.0 and Schema12 are unchanged. F remains the sole maintained engine; every original cap and historical reference remains. This is not broader split/merge/weld, arbitrary multi-span deformation or cumulative2K Waters qualification.

Ordinary push without campaign markers or manual full dispatch. Preserve automatic sensitive-change escalation and do not wait for hosted CI. New-head hosted qualification remains pending. Rollback is a forward revert preserving the baseline and evidence.
