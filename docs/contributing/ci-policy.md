# Mappo continuous integration and test cadence

## Policy

GitHub Actions runs the full automated suite at review and release gates.
Use focused local tests when reproducing or diagnosing a failure. An incremental pass is **not** accepted for merge
until the full validation passes for the exact review-ready revision.

| Event | Checks |
| --- | --- |
| Feature/chore/fix/refactor/release branch push | Mappo Fast Checks: changed-JS syntax, reproducible standalone build and byte parity, representative Node smoke tests plus directly modified Node test files |
| Branch push while an open PR is ready for review | Only a lightweight PR-state lookup on the fast workflow; full Mappo CI handles the substantive tests |
| Draft PR, ordinary head commit | Full CI skips expensive validation; fast branch checks remain active |
| Draft PR, head commit message contains `[benchmark-f4]` and/or `[benchmark-c7]` | Only the requested independent benchmark runners plus normal Fast Checks; full regression matrices and required aggregate remain skipped |
| Draft PR, head commit message contains `[full-ci]` | Full twenty-runner CI on the exact PR head; skip duplicate fast tests |
| Draft PR, head commit message contains `[full-ci-benchmark]` | Same full CI plus the heavy C7 benchmark; skip duplicate fast tests |
| PR opened, updated or changed to ready-for-review status | Mappo CI: all Node tests, standalone reproducibility and Chromium/Firefox browser matrices |
| Push to main / merge queue | Mappo CI: same full validation |
| Manual Mappo CI dispatch | Same full validation with an optional C7 benchmark toggle |

The full CI workflow's name **Mappo CI** and check name
**Build, Node tests and browser QA** are deliberately retained to avoid
breaking release-workflow compatibility or existing required status checks.

**Future legacy-save policy:** v0.2.0's historical schema 1–8 migrations and tests remain active. The owner has disabled a **standing obligation to support every older save in future versions**, not authorized deletion of existing code, tests or fixtures. Any future change to save support must have a separately approved data-policy/CI proposal, explicit safe rejection and appropriate new tests. See [Development Rules](development-rules.md) and [Project Format](../reference/PROJECT_FORMAT.md).

## Browser execution environment and timing

Four browser jobs use the official version-matched Playwright 1.56.1 Noble container, with the same test-only JS package. System dependencies and browser binaries are preinstalled; missing executables fail the job. Sixteen measured Node shards, four browser suites and the unchanged required aggregate gate comprise the full CI architecture. The authoritative browser assignment is scripts/browser-suites.json, guarded by an independent inventory test. The sequential timed runner records every script, reports any failure as nonzero, and saves artifacts/ci-timings/*.json plus job summaries. All existing scenarios remain scheduled. See [CI optimization plan](ci-optimization-0.2.19.md) for baseline, acceptance and rollback.

## Desktop browser acceptance from 0.2G

The [desktop workspace plan](../history/0.2/workspace/milestone-0-2g-desktop-ui.md)
sets the support target for 0.2G and subsequent updates. Cover desktop
Chromium and Firefox at laptop, desktop, and ultrawide viewport sizes, with
mouse, keyboard, and trackpad-style navigation. The workspace implementation
has transitioned routine acceptance toward desktop/laptop/ultrawide viewports; phone/tablet QA and
touch gesture acceptance are not current requirements. Historical acceptance reports record the coverage used for
their releases.

## C7 performance runs

The heavy C7 browser benchmark is **explicit opt-in only** via the `run_c7_benchmark` manual input, the `[full-ci-benchmark]` marker on the current head commit of an open PR, or `[benchmark-c7]` on an ordinary draft PR. Ordinary PR validation still runs C7 browser correctness suites and all main regression tests.

The manual Mappo CI workflow also accepts the **run_c7_benchmark** option to
force it using the existing default-branch workflow.
The unused previous C7 benchmark workflow tied to the old finalization
branch has been retired. The script and benchmark data format remain intact.

## Local development

Run `npm run build` when preparing checked-in standalone HTML. Open or
update the review PR to run the full build, Node, and browser checks in GitHub
Actions. Use targeted local tests for failure diagnosis, such as
`node --test tests/road-preview.test.js`. Full GitHub CI is the authoritative
pre-merge acceptance check.

## Incremental standalone reuse (owner-approved November 25, 2026)

For ordinary draft development, retain the existing checked-in standalone pair when changes are demonstrably or reasonably expected to leave compiled output unchanged (documentation, tests, or detached source not included in the bundle). Commit the focused source/test changes directly to the draft branch; the existing Fast Checks build, byte-parity and clean-diff checks remain mandatory and authoritative for the exact head. Do not create a separate hosted compilation branch solely to reconfirm likely unchanged output. This is a workflow-cadence choice, not a cache-based substitute for compilation, a CI waiver, or permission to merge a mismatched artifact.

When source, template, style, worker bundling, build tooling or version changes are expected to affect generated HTML, produce the deterministic standalone pair before committing the reviewable candidate. If Fast Checks detects unexpected compiled drift, stop further implementation, generate the pair through the existing hosted build path, commit only the verified output from that exact source, and revalidate the exact new head. Never disable or weaken build, parity, clean-diff or test checks. Pure documentation-only updates follow existing CI policy and any separately authorized no-CI instructions. Full review-ready, main, release and offline validation gates remain unchanged. No workflow YAML or schema changes are authorized by this cadence improvement.

## Resource and safety safeguards

- Branch and PR runs have independent concurrency groups; stale runs in the
  same group are canceled.
- A matching exact-head ready PR or explicitly requested draft PR prevents duplicate fast test workloads on its branch pushes. Branches without an open PR (including a marker before opening one), ordinary draft heads, stale PR lookups and lookup failures retain fast checks. Opening or updating a PR evaluates the current head marker.
- Focused markers `[benchmark-f4]` and `[benchmark-c7]` may be combined on an ordinary draft head. Each selected job verifies exact-head compiled parity and runs its existing script in a separate Playwright runner; normal Fast Checks remain active. Full markers and ready-for-review state take precedence. Focused success is diagnostic only, never full qualification or a release gate. Existing F4 coverage in the full integration suite is retained.
- Markers are case-insensitive literal tokens in the current commit message, not sticky settings; `[full-ci-benchmark]` takes precedence when both appear. A new ordinary draft head returns to fast checks. Review-ready PRs always run full CI and may opt into the benchmark by marker. Main and merge-group runs remain full, without marker-driven heavy benchmarking.
- The lightweight routing job must succeed; a routing failure or failed/skipped required matrix cannot produce a passing aggregate. Draft marker runs check out the exact PR head, while ready PRs retain normal merge-ref validation. Markers never change PR state or grant merge or release authorization.
- If checking for an open ready PR fails, fast tests run instead of silently
  skipping verification.
- Full PR validation runs when the PR is ready for review; draft-to-ready
  transitions retrigger it, as do subsequent head commits.
- No release, Pages publication, project schema, or application behavior is changed
  by this CI policy.
- **Owner approval** remains required to merge Mappo feature work.

## Historical P1 / performance issue status

This CI change was originally developed alongside the junction worker in [PR #45](https://github.com/xbwtyz/Mappo/pull/45). [Issues #44 and #46](../history/0.2/release/h3-performance-audit.md) were subsequently closed after the measured H3 review. Heavy C7 benchmarking remains opt-in, and connected dead-end road editing is tracked separately as [#79](https://github.com/xbwtyz/Mappo/issues/79).


## Incremental research comparison partitioning (owner-approved November 25, 2026)

Keep expensive independently measured research schedules in separate top-level `tests/*.test.js` files, rather than appending every new experiment to one ever-growing directly modified file. For the SRE road compression work, retain the original 18-case baseline in `tests/spatial-recovery-compression-baseline.test.js`, the 18-case grouped-first comparison in `tests/spatial-recovery-compression-grouped-first.test.js`, and the current eight-case diversified comparison in `tests/spatial-recovery-unified-compression.test.js`. Preserve exact test bodies, scenario inventories, fingerprint locks, independent verification, comparison assertions and diagnostic reporting. The first partition commit runs all moved tests because all three files are changed. Subsequent focused challenger commits modify their own test file only, using existing Fast Checks smoke and changed-test selection. New research schedules should have their own separate test files. No workflow selector, skip flag, exclusion, altered expectation or coverage deletion is introduced.

If shared engine behavior, a previously qualified scheduler or a common validation contract changes, explicitly requalify affected comparisons at a suitable verified checkpoint, using the existing full-CI gate when needed; a focused experimental result does not qualify earlier schedules on the new exact head. Do not treat old CI results as a substitute for exact-head full coverage. All partitioned files remain automatically included in `npm test` and the 16 full Node shards; keep the complete twenty-runner review-ready/main gates and aggregate unchanged. Request complete qualification before adoption, review-ready status, merge or release. This approval concerns only incremental test organization and cadence; the wider DEV-OPT plan remains deferred pending separate authorization.


## DEV-OPT P4 — exact-push focused selection

Fast Checks retain the existing ready/full-marker suppression, baseline smoke tests, standalone compilation and byte parity. The selector binds checkout to the exact pushed SHA, uses the complete before..after range for normal fast-forward pushes, and only narrows a single two-parent reconciliation (old branch is first parent, incorporated main is second) to the main-parent diff when that parent is reachable from fetched main and exact-main push CI independently shows all required routing/suite/aggregate jobs for that exact historical workflow (22 for the current architecture, eight for the previous architecture) passed in the same attempt. Verified single-parent new branches may use their main parent. Missing history, force pushes or unverifiable new branches use conservative full Node inventory; failed main-evidence lookups retain the push range. Unknown paths, shared contracts, fixtures and build inputs also select all Node tests; all directly changed tests plus baseline smoke remain mandatory. Named focused profiles cover roads, properties, buildings, SRE, schema/serialization, UI and infrastructure, with cross-domain expansion and conservative shared geometry escalation. This is incremental feedback, not full acceptance. All twenty full review-ready/main runners, exact merge-ref checks and aggregate name remain unchanged. Full job limit for the conservative single-runner fallback is 35 minutes; the ordinary focused path is expected to be much shorter. Read-only Actions lookup is used only for candidate main ancestry. Selection prints the exact range, mode, paths, profile and test inventory. No change to required CI trigger precedence.

Cadence: avoid running a full draft gate immediately before ready-for-review qualification; use ordinary focused draft iterations, then one review-ready full run on the final candidate and exact-main CI after separate merge approval. Existing full draft markers remain available for separately needed comprehensive diagnostic checkpoints. Do not suppress a review-ready/main gate, accept a canceled focused run as passing, or reuse stale results. Rollback by reverting this focused selector/workflow and policy changes through a reviewed PR. Workload balancing is a separate follow-up; no speedup is claimed until measured.


DEV-OPT timing: the 16 full Node jobs retain native file isolation and TAP, emitting a separate per-file timing report on Node 22. The explicit 16-shard Node Timing Pilot on the DEV-OPT draft is diagnostic only and never satisfies the full aggregate. Timing collection is not a test waiver; the complete inventory and original exit result remain mandatory. See the approved DEV-OPT plan for evidence and scope.


Measured Node assignments: scripts/ci-node-weights.json retains reviewed exact pilot evidence and the original reproducible two-shard proposal and weights used to derive the measured 16-shard assignment. All 16 mandatory Node runners validate the full inventory before executing their assigned native Node files and compare actual file summaries with their assignment. Current tracked test inventory is authoritative; new files receive conservative estimated timing weights and removed files leave the live assignment. Historical measured weights remain independently validated. Native npm test and reference shard commands remain available. Full review-ready and main CI are still mandatory.


Browser balance update: move G4 cross-editor to property and H4 recovery to integration from desktop based on three successful run medians. Preserve all 37 independent scripts, existing runner names and optional benchmark position. Estimated maximum script sum 214.35s to 191.04s; actual performance pending final qualification. Roll back via the prior reviewed browser manifest if needed.


Owner-authorized 16-shard diagnostic (2026-11-26): the standing DEV-39 two-Node/four-browser mandatory allocation is a policy choice, not a platform limit. Evaluate 16 measured Node diagnostic shards using the explicit [node-timing-pilot-16] marker on PR162; preflight, exact checkout, standalone parity, native isolation, complete same-attempt inventory and per-assignment execution are required. No diagnostic result replaces a required full gate. Adopt any permanent runner-count change only after review of evidence and explicit owner approval. Do not overlap unnecessary full gates. Four browser suites, mandatory coverage and separate merge/publish approvals unchanged.


## Owner-approved full twenty-runner gate (DEV-39)

Effective on qualified merge of PR162: sixteen measured Node regression jobs plus the unchanged four browser suites, with routing and the existing `Build, Node tests and browser QA` aggregate outside the regression matrix. The aggregate first requires all twenty suite jobs to succeed, then checks out the exact tested revision, downloads same-run/same-attempt reports, independently validates 16 unique assignments and all actual executed files against the complete current inventory, and uploads completeness evidence. Missing, duplicate, failed, stale or cross-attempt evidence cannot pass. Preserve native Node file isolation, all original assertions and standalone parity. `scripts/ci-full-contract.mjs` defines current full-job names and same-attempt predicates. Historical two-shard evidence is recognized only for a historical exact workflow or historical metrics format, never current qualification. Explicit merge, release and Pages permissions are unchanged. A new/removed Node file automatically enters/leaves the current assignment; no test is silently omitted. Rollback only through reviewed change with explicit approval and complete coverage.


## Adaptive focused execution and automatic assignment maintenance

Owner approved the additional DEV-OPT batches on PR162. Use historical timing weights only for scheduling, never as a coverage allowlist. New files receive max(120s, historical p90) estimated weight; renamed files are new, deleted files are absent from the actual tracked inventory. Validate historical evidence separately and independently compare all current tracked files and executed summaries. Focused selection retains the existing exact-push profiles and all smoke/directly changed tests. Summed file weights determine 1/2/4/8/16 runners (bounded by file count); all-inventory fallback uses up to 16. Single-runner checks retain the existing job; parallel jobs use an exact-SHA/run/attempt plan and independent selected-file completeness gate. No branch writes or full-qualification credit. Full CI remains 16 Node plus four browser runners. No mandatory coverage or native isolation changes. Estimates are not measured runtime guarantees.

## Owner-approved archival-only draft CI (2026-11-27)
An explicit [archive-ci] marker may request a lightweight path in Fast Checks only for a single-parent exact draft push from an independently verified substantive Fast Checks revision on the same branch. The entire push must consist of added regular JSON files under docs/research/evidence/ and/or added/modified regular Markdown directly in docs/plans/0.3x/ or docs/research/. Existing historical fixtures under tests/fixtures remain executable inputs and always use ordinary validation. No deletion, rename, chmod, symlink, CI/code/test change, mixed commit, benchmark/full/acceptance marker, ready PR or main qualifies. Unavailable/stale PR or source-run evidence routes to normal CI. The source check uses exact successful push run/attempt and job/step inventory; routing-only and archival-only predecessors are not qualifying. Initial implementation deliberately does not accept full-only predecessors or chained archive passes: ordinary CI remains the conservative fallback. Archive evidence v1 must name its exact source, run, attempt, completion job, successful source Node job and unique nonempty row IDs; parse and bound JSON, reject unsafe keys and nonfinite values, reject duplicate IDs across new files. Invalid evidence on eligible archival pushes fails closed. This verifies provenance references and data shape, not byte-for-byte replay of historical job logs. No runtime/build/test changes on eligible range; no rebuild or regression rerun on that path. ARCHIVE_CI log records exact archival head and source evidence, never promotes it to substantive focused/full qualification. Full review-ready, main, merge queue and release gates unchanged. Initial policy/tooling implementation must use normal CI; exercise real archival path only after that exact implementation revision qualifies. Rollback by reverting gate and tests; historical evidence retained.

## Project Deregulation — staged qualification authorization, implementation pending
Owner approved R06/R08 in [Project Deregulation](../plans/0.3x/ares-project-deregulation.md). Implement Royal Scout, Royal Vanguard (all 32 locked successes plus declared targeted cases), and Grand Tournament (all 200 matched cases) through explicit versioned configuration, exact-head selected/executed case completeness, and machine-readable evidence. Retain existing smoke, full review-ready/main coverage and aggregate gates. No current selector or CI behavior is changed by this amendment; until independently qualified, use existing selection and all required wrappers for full rematches. Partial stages cannot qualify a Grand Tournament or release.


## ARES bounded interactive draft routing (owner approved 2026-11-30)

For the ARES draft branch `feature/ares-p1-diagnostics`, the literal current-head `[ares-interactive]` marker requests bounded interactive draft regression selection. The exact push range must consist solely of the named ARES mounted adapter/client, Roads inspection UI, dedicated ARES browser QA, selector, top-level tests, docs and compiled HTML pair. Any other runtime/tooling path restores ordinary cross-domain selection, unknown paths/shared contracts/missing range/deleted tests still select the complete Node inventory. The dedicated browser QA script alone selects infrastructure, isolated ARES and interactive Roads regressions instead of unknown-path fallback. The marker additionally selects all applicable profiles on a CI-only correction/retry, retaining baseline smoke and every directly changed test; it is not sticky and the exact checkout independently verifies marker and plan. The interactive profile includes ordinary Roads application/preview/group/editor, SRE mounted/worker/review, selection/input/draft/workspace and undo context tests. Browser QA remains a separately verified hosted requirement on changed application source, and the full twenty-runner review-ready/main/merge gates, full markers, exact source/build parity, coverage inventory and aggregate remain unchanged. Royal Commitment extends the bounded interactive allowlist to exactly src/app.js, src/core/identity-transaction.js, src/core/accepted-identity-session.js, src/core/accepted-edit-history-d01.js and src/editor/road-workspace.js. The ares-atomic-commit profile includes secure host, structural and land allocation, verification, transaction, chronological history, mounted publication, ordinary land edits, workspace, Schema 11 runtime and persistence coverage. The exact marker also selects this profile on routing-only retries. Without the marker, or for any other shared or unknown path, ordinary conservative selection remains unchanged. This scope does not qualify unrelated app or engine edits. Canceled runs receive no qualification credit. ARES campaign B replacement uses this route on byte-identical application source after the separately verified dual-browser and structural authorization scratch qualification.


The detached ARES host allocation preflight `src/editor/ares-road-commit-plan.js` and its directly tracked regression file are included in the isolated ARES profile and bounded interactive allowlist. This pure preflight does not alter accepted identity core or the compiled editor; changes to shared allocator/transaction code retain the existing conservative policy unless separately reviewed and authorized.

## New World isolated native foundation draft routing (owner approved)
The owner canceled the broad NW-01c A Fast Checks and requested appropriate CI. On branch `feature/new-world-native-foundation`, literal exact-head `[native-foundation]` opts into the isolated native source route. It is valid only while fetched main and the branch merge base both equal the independently qualified Ascension baseline `66fbd5bf43e93c5724e9fe5e3dc7a1a8b41fa8f9`, with a known exact push range and whole cumulative branch diff restricted to flat `src/native/*.js`, native and Schema 12 New World top-level test files, the selector and its own test, and Markdown documentation. Cumulative scope includes the canceled predecessor, so a routing-only correction runs all native foundation and calibration tests, not merely changed CI tests. All existing smoke, directly changed tests, selector regression, build and byte parity, exact plan reconstruction and execution completeness remain required. Native source changes automatically select all native/New World tests under this explicit marker; when CI tooling changes, its ordinary infrastructure profile is additive. Missing history, unknown/mounted/shared files anywhere in the cumulative range, deletion/type change, stale baseline, omitted marker, and unverifiable scope retain conservative selection; explicit invalid scope selects all Node tests. No full-review, main, merge queue, release, browser, or benchmark policy change; this route expires automatically when main changes or native code is mounted. No existing test is removed or modified to hide a failure. Canceled original run provides no qualification credit. No local CI. Future mounted integration requires appropriate cross-domain qualification.

## NW-03 native preview qualification
Keep the native application as a separate development-only offline standalone while the released 0.3.0 build and its full CI remain unchanged. The isolated native-foundation exact cumulative allowlist adds only scripts/development/native-standalone.mjs, scripts/development/native-browser-qa.mjs and .github/workflows/native-preview.yml; these select native tests, not unrelated old engines. Any shared production/build path remains conservative fallback. New native preview workflow is branch/path-scoped, one runner, both pinned Firefox and Chromium offline, exact checkout and deterministic native artifact/manifest. Its successful browser check is additionally required for mounted progress, not a replacement for Fast Checks or the final full review/main/merge/release gates. No automatic Pages deployment or release. Native preview tool tests run in existing full Node inventory. No local CI. Reassess routing once shared production app is mounted.

## Native displacement qualification cadence — owner approved
2026-11-30: [PR #165 directive](https://github.com/xbwtyz/Mappo/pull/165#issuecomment-7298390183). Routine isolated native draft work uses Scout (16 V2 + 12 V1 = 28), significant cross-engine/geometry changes use Vanguard (96 + 24 = 120), and major milestones or explicitly requested large changes use Grand (288 + 72 = 360). Exact-head markers `[native-qualification-vanguard]` / `[native-qualification-grand]` select escalation alongside `[native-foundation]`; absent tier marker defaults to Scout only on independently established isolated route. Invalid/ambiguous tier fails closed. Full, fallback and ordinary non-isolated Node routes retain Grand. The exact focus plan records the tier, independently rederives it from commit and branch scope on each shard, and sets the child environment explicitly. All ordinary native, safety, smoke, build, directly changed and completeness tests remain selected. Only the designated V1/V2 experimental cohorts are sampled, with deterministic nested keys and exact per-group execution checks. No changed main/review/release gates, production code or budget. Allow only exact named passive evidence paths schema-12-nw10-cohort-v1.json and -v2.json in the isolated cumulative diff, not arbitrary JSON. Unknown paths still trigger fallback. The prior exact 4a3fb663 run accidentally selected all 1189 files (7531 tests, 753s) because V1 JSON was outside the allowlist; preserve the successful historical evidence but do not repeat that broad selection.

## Renaissance exact documentation admission (owner approved)

For the pinned isolated New World draft route only, admit these three non-runtime files in the cumulative branch/push scope: `AGENTS.md`, `docs/designs/royal-renaissance/desktop.svg`, and `docs/designs/royal-renaissance/ultrawide.svg`. Owner approved the narrow exception after R2 browser qualification exposed fallback to all Node tests/Grand. This is not a general SVG, governance-file, source or workflow exemption. Unknown paths and shared production changes retain conservative fallback; main/baseline movement expires isolation; deleted/missing tests and full review-ready/main requests retain complete coverage. Keep all native suites plus infrastructure checks for routing corrections and require exact-run completeness. The explicit Scout marker must resolve to the isolated Scout profile; never describe fallback/Grand as Scout.

The R2 runtime source is unchanged by this routing amendment. Existing Native Preview evidence/artifact remains bound to its recorded source SHA; verify source/bundle identity when referencing it alongside the new exact-head Scout result. Do not relabel an old browser run or artifact as having run at a newer CI-only commit.


## Fireproof exact native browser helper admission (owner approved December 2, 2026)
The isolated New World route additionally admits the single test-only path `scripts/development/native-browser-helpers.mjs`. This corrects the accidental all/Grand fallback on Fast Checks 46984881994. No generic tooling exemption: all existing cumulative-path, pinned-main, baseline, deletion/type-change, inventory, exact-head and marker guards remain in force. Unknown/shared scripts still use conservative full inventory; normal full gates unchanged. Audit cumulative paths before every new tooling push; verify actual CI_FOCUS route and qualification tier. See [Fireproof evidence](../plans/0.4x/operation-fireproof.md). Qualification pending.


## Housekeeping exact root navigation admission (2026-12-02)
The owner canceled the accidental broad HK-01 Fast Checks 47020736978 and directed continuation. The exact root `README.md` is a non-runtime documentation path; add only this path to the pinned isolated native-foundation cumulative/push scope. Complete comparison of the pinned main and HK-01 trees found 237 changed paths, no removed blobs, and README.md as the sole non-admitted path. Keep all existing exact-range/baseline, deleted-test, inventory, parity and completeness checks; shared source, build, workflow and unknown root files still fall back. Qualify the corrective selector via the existing Scout route plus its infrastructure profile, not full CI; no full-gate or release changes. Canceled HK-01 has no qualification credit. Prior Native Preview evidence remains bound to its original SHA, whose runtime is unchanged. Qualification pending.


## Housekeeping native lane scheduling (HK-03C1)
On the exact independently established isolated native draft route only, partition the unchanged weighted selected inventory into audited exact native-only consumers and conservative shared consumers, with no increase to the existing shard-count cap. Unknown/new native-named files remain shared until audited. Single mixed runner, fallback and non-isolated scheduling remain unchanged. Reconstruct lane assignments in exact plan verification and preserve all report completeness checks. All existing legacy build steps remain active in this milestone; no merge/full/release gate change. This is scheduling only, qualification pending.


## Housekeeping independently verified native shard build (HK-03C2)
Owner green on HK-03C1. Admit exact `.github/workflows/ci-fast.yml` path to the pinned isolated route for this scoped implementation; other unknown workflows and shared files remain conservative. The fast workflow preflight and single-runner legacy parity remain mandatory. Parallel runner build lane is derived only after independent reconstruction of the exact push, plan, inventory, assignments and tier. A wholly audited native assignment in isolated non-broad native-foundation routing uses native standalone build and fresh byte verification; all other runners retain legacy build and clean parity. Missing/invalid shard fails, absent/non-native output is conservative legacy. Preserve same-attempt selected inventory and completeness, all existing tests, and full/main/review/merge/release gates. No general CI exemption. Qualification pending.


## Housekeeping successor inventory admission (HK-04C1)
Exact `scripts/development/native-successor-inventory.mjs` is admitted to the pinned isolated native draft route, with additive infrastructure profile and mandatory native inventory regression. No arbitrary successor script exemption. This tool only classifies a no-deletion checkout against the pinned archive tree; no changes to actual existing selection or full gates beyond the new test. Unknown/unclassified or missing files fail closed in the successor inventory. No full/Grand run authorized.


## Housekeeping successor regression admission (HK-04C2)
Exact `scripts/development/native-successor-regression.mjs` admitted to pinned isolated draft route, additive native/infrastructure checks. Successor plan/run/complete CLI requires explicit hosted branch/source/run/attempt/tier and complete exact inventory; no automatic invocation or change to existing full gates. Shared legacy parity remains mandatory in later hosted workflow. Full experimental corpus only with explicit Grand authorization. Qualification pending.


## Swift Preview browser cadence (HK-04C3A)
Owner approved Forge/Scout/Vanguard/Grand preview tiers. Exact native-browser-tiers.mjs and native-browser-scout.mjs are admitted native preview tools under existing pinned scope. Native Preview default Scout for relevant browser/runtime/build/API-manifest changes, generic Node-only tests no longer trigger. Forge build-only never browser qualification; explicit Vanguard conservative full suite until targeted partition qualifies; explicit Grand entire existing harness. Preserve full historical browser assertions and final successor full acceptance, do not equate Scout with full coverage. Artifacts explicitly identify tier. Existing main/review/full/release workflows untouched. No automatic Grand invocation.


Swift Preview C3B: explicit `[native-preview-vanguard] [native-browser-rotation]` selects Scout plus 48 exact rotation trials, with distinct artifact/evidence identity. Category-less Vanguard and Grand retain original full harness; unsupported/ambiguous category markers fail closed. Exact native-browser-rotation.mjs admitted as native preview tooling; no general path exemption or full-gate credit.


HK-04C3C/C4A: routine Scout has one known-good accepted mounted rotation per browser (nine witnesses); Vanguard reuses its corresponding case; Grand retains 144 trials. Exact `.github/workflows/native-successor.yml` is admitted as additive infrastructure under pinned draft scope. The successor candidate workflow only executes on matching successor-related push and explicit `[native-successor-scout]`, verifies exact open draft PR, runs fixed Scout, and qualifies Node evidence only. No full/main/review/release credit; no automatic Grand. Combined browser acceptance pending.


HK-04C4B: bounded successor Scout completion independently checks original Node reports and same-source/run/attempt browser evidence v3, exact downloaded offline HTML parity and both browser witnesses/representative rotation. All three job groups must pass. Explicitly no full browser/experimental or legacy gate credit. First opt-in Scout proof requested; full/Grand remain separately authorized.


## Royal Guard security amendment (owner approved)
[Operation Royal Guard](../plans/0.4x/operation-royal-guard.md) precedes legacy retirement. Successor selected cases must pass rather than skip/TODO; independently reconcile all outcome totals. Explicit tier and exact-source proof do not substitute for protected trusted control plane. Preserve existing full acceptance; review broader coverage for geometry/relationship, archive, authority, API and CI/build changes, obtain deeper qualification approval before claiming completion. No automatic Grand, no silent production gate changes. Repository rules require owner-side configuration; do not claim protection before verification.


RG-03A: ci-fast/native-preview/native-successor external actions use exact reviewed 40-character commit pins; Playwright image uses exact observed digest. Pin changes require provenance review and matching regression update. Existing full/release workflow supply-chain hardening remains separate; no bypass or new full/Grand invocation.


RG-03B: exact `scripts/development/native-browser-deps/package.json` and `package-lock.json` are admitted native preview dependencies. Test-only Playwright graph locked to exact versions and integrity hashes, hosted npm ci disables lifecycle scripts and omits optional packages; root package/runtime unchanged. Separate vulnerability scanning planned; no generic directory admission or full CI change.


RG-03C: all nine setup-node sites across the three active draft workflows use exact qualified Node 22.23.5 and assert bundled npm 10.9.9 immediately after setup. Update pins through reviewed qualification, not arbitrary drift. Exact version is not a cryptographic binary or hosted-runner image guarantee. Remaining historical/full/publishing workflow hardening or retirement is separate. No automatic full/Grand.


RG-04: successor evidence requires exact envelope and artifact inventory, qualified Linux x64 Node identity, and actual bounded representative rotation receipt. Reject extra contradictory fields, foreign environments and malformed receipt evidence. Bounded successor Scout requested for integrated proof; no full or Grand credit. Candidate-controlled verification still requires protected review.


## RG-05 Royal Coverage Charter

Read [Native Coverage Charter](native-coverage-charter.md) for change-based minimum evidence, independent Node/browser tiers, pre-push impact review and completion criteria. Procedural policy; current selectors and production gates unchanged. Scout does not confer full or unrelated capability coverage. Obtain explicit deeper qualification approval where needed and separately authorize exact retirement batches; do not automatically run full/Grand.


RG-06: separate bounded Security Sentinel is required for draft work in its branch scope. It checks changed text for recognizable secret patterns, active workflow policy and locked Linux test dependency advisories. High/critical findings or invalid/unavailable audit fail; low/moderate findings require review. No claim of whole-history, container, or comprehensive vulnerability coverage. Never print credential values or raw advisory responses. Do not substitute Sentinel for functional or full gates. No automatic Grand.
