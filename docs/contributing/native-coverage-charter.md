# Royal Coverage Charter — RG-05

## Owner-approved push cadence amendment — 2026-12-06 Pacific

The owner approved fast change-relevant ordinary pushes while retaining complete qualification for finished batches and activation/release review. Ordinary fast checks are explicitly non-qualifying: selected positive unit cohorts, deterministic build verification, Security Sentinel, and both-browser Scout smoke when runtime changes. Complete native batches retain every existing Node/browser witness, budget and strict source/run/attempt join; use `[native-batch]`, `[native-activation]` or `[native-release]`. Existing explicit qualification markers remain opt-ins and must not be copied onto incremental pushes. Unknown paths, incomplete comparison history, unclassified tests and sensitive contracts/control-plane changes escalate to complete qualification. The Scout obligations below apply at completed qualification boundaries, not every intermediate push. Full/deeper review-ready/main/release requirements, the separate native release gate and explicit Grand approval remain unchanged. Fast success cannot substitute for completed-batch, activation or release evidence.

The [native CI cadence](development-rules.md#native-ci-cadence) also requires the affected planner to pass locally before pushing CI configuration changes. Changes to saves, history or physical geometry require full qualification even when they occur within an unfinished batch.

Owner-approved Royal Guard scope; applies to New World draft development. This charter governs evidence and milestone completion, not an automatic expansion of CI. It does not alter existing production/review/full/release gates. The complete New World remains the 0.4.0 release gate.

## 1. Qualification is not a single green light

| Evidence level | Existing route | Credit |
| --- | --- | --- |
| Forge | `[native-preview-forge]` | Exact deterministic build only; no browser or functional acceptance |
| Routine Scout | `[native-foundation]` on admitted isolated scope, default Node and applicable Preview Scout | Selected native/shared Node regression plus applicable mounted smoke, exact source and artifact |
| Targeted Vanguard | Explicit `[native-qualification-vanguard]` for Node experiments and/or `[native-preview-vanguard] [native-browser-rotation]` for rotation browser cohort | Only the actual selected suites/scenarios and invariants; never full credit |
| Complete native browser regression | Explicit category-less `[native-preview-vanguard]` or `[native-preview-grand]` | Existing complete mounted harness, including 144 rotation trials; requires owner approval for deeper run |
| Native Grand experimental corpus | Explicit `[native-qualification-grand]` | Full configured native Node experimental corpus, not automatically full legacy CI or full browser coverage |
| Successor candidate | Explicit `[native-successor-scout]` on admitted workflow/tool/plan paths | Combined same-run active Node inventory and browser Scout; no full experimental, full browser or legacy gate credit |
| Existing production/full acceptance | Existing review-ready/main/merge-group/release rules, or explicitly approved draft `[full-ci]` | Preserve existing full policy and required aggregate; no substitution by native candidate |

Node and browser tiers are independent. A marker does not grant merge/release authority, prove execution, or carry over to later heads. Unqualified or unknown route scope keeps existing conservative fallback; avoid accidental broad runs by auditing paths and exact route before push. Do not start full or Grand merely to satisfy a routine milestone; raise explicit approval when needed. If an unanticipated broad run is triggered, report it and stop further implementation pending appropriate disposition. Do not cancel or bypass required production checks.

## 2. Change-based evidence requirements

| Change class | Minimum before claiming affected capability complete |
| --- | --- |
| Documentation, comments, detached research notes | Ordinary exact-head Scout as routed; no additional browser suite unless its inputs changed |
| Isolated narrow engine fix | Exact Node Scout; reproduce the failure, positive acceptance and relevant negative/atomicity case; mounted smoke if runtime input changed |
| UI/input/access controls | Scout plus relevant actual mounted interaction witness; verify Chromium and Firefox where browser behavior matters, selection/review/cancel/apply/history, no unintended world mutation |
| Geometry/roads/relationships/access repair | Scout plus targeted engine tests for affected invariants, failures, nontrivial transformations and dependent entities; mounted representative affected edit, not just unrelated rotation smoke; review need for targeted Vanguard |
| Archive/serialization/schema/API/authority/transaction boundaries | Scout plus affected contract positives/negatives, deterministic archive and refusal parity, no unconsented mutation; coverage review and explicit deeper qualification before declaring broad boundary changes complete |
| Build/CI/security routing | Exact candidate Scout plus targeted producer/consumer and false-green tests, check actual routing/build/manifest identities; bounded combined successor proof when changing successor evidence or interacting tooling; no full/Grand unless separately approved |
| Cross-subsystem refactor or retirement | Explicit dependency/coverage reconciliation, exact retained contracts, recovery evidence, deeper qualification and separate owner authorization before deleting files or switching gates |
| Review-ready/main/release | Unchanged existing full acceptance; separate authorization, exact relevant head, complete evidence and no skipped required jobs |

A narrow fix must not become a pretext for removing useful test cases; add the minimal durable regression rather than compensating with more random trials. Targeted coverage can be a small explicitly exercised existing or new witness. No automatic mandatory full browser run on every road/access change. When an affected witness is missing, record coverage debt and obtain approval for a bounded qualification route; never claim a broader capability passed merely because smoke is green.

## 3. Operational checklist

Before a push, identify intent, exact paths and affected invariants/producers/consumers; determine native isolation and required evidence classes; select the smallest existing sufficient qualification path and explicitly record anything still outstanding. Review permission boundaries, preservation and undo/redo where relevant. Keep API/modding surface and offline single-file build intact. After hosted qualification, inspect actual exact-head job results, report scope, artifact identity, selected/executed cases and failures or skips; distinguish test rejection from engine refusal. A user's green authorizes the next approved milestone only after checking actual results. Do not interpret a canceled, skipped or failed required job as passed.

For broad changes, a concise coverage review states the affected contracts, existing witnesses, uncovered cases and why the chosen deeper tier is sufficient. If additional qualification requires a separate approval, mark the milestone provisional/blocked rather than generating a surprise expensive run. An owner exception must be explicit, bounded, recorded, and never presented as proof of unexecuted coverage.

## 4. Retirement and security gates

HK-05 requires exact-path/reference/dependency census; classify active, transitional, historical and protected witnesses; pin archive object identities, verify recovery, compare current/full/successor coverage, preserve native schema-12 refusal/authority/API/geometry/transaction contracts, and obtain exact batch approval. No migration of schema 11 or older is introduced. No history rewriting or main/release/Pages changes. Retain existing full gates until a separately approved and fully qualified successor replaces them. RG-02 protected settings remain owner-side outstanding; do not conflate candidate-controlled verification with independent trusted approval. Supply-chain pinning is not a vulnerability audit; RG-06 handles lightweight scanning and limitations.

## 5. Implementation boundary

RG-05 is a documentation/policy amendment backed by existing tested tier selectors and exact evidence contracts. It intentionally adds no speculative automatic classifier, no new runner, no marker or changes to qualification code. Human/agent review of impact is still required; GitHub enforcement of repository protections is separate. If an observed gap justifies new tooling, propose a narrowly scoped implementation rather than silently expanding the gate.
