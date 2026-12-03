# Operation Royal Guard — CI and repository security

Owner approved 2026-12-02 Pacific after the read-only Housekeeping audit. This is a bounded detour between HK-04C5 and HK-05. Preserve all existing tests, full gates, archived objects and main/release/Pages behavior. No routine full/Grand. Do not treat qualification robustness as a complete application vulnerability audit.

## RG-01 — baseline and false-green hardening

Candidate `71f9834d9ceeb43ab70672ffcefe7b3ff1072860`: [combined successor 47031478221](https://github.com/xbwtyz/Mappo/actions/runs/47031478221) 19/19, [Fast Checks 47031478195](https://github.com/xbwtyz/Mappo/actions/runs/47031478195) 18/18, [Native Preview 47031478173](https://github.com/xbwtyz/Mappo/actions/runs/47031478173) success, [draft 47031484410](https://github.com/xbwtyz/Mappo/actions/runs/47031484410) success. Actual combined log: 85 files, 668 reported cases, Chromium and Firefox, nine witnesses each, two representative rotations. All 16 original shard log reports independently inspected: 668 passed, 0 failed/cancelled/skipped/todo, no file with zero passes, all six file-to-aggregate outcome counts matched. 12 native-only lanes, four shared legacy parity lanes, all native build steps passed. Bounded Scout qualification only, no full-browser, full experimental or legacy gate credit.

Exact pre-Housekeeping tree U09A had 1,228 top-level Node tests; current tree 1,231; none removed, two modified and three added. Existing main/full/release workflows unchanged. Both main and archive point to legacy SHA `66fbd5bf43e93c5724e9fe5e3dc7a1a8b41fa8f9`. Both report protected=false, no required classic checks. Repository rulesets listing including parents returned empty; effective branch rule endpoints unavailable through connector. No settings changed. This is a material owner-side blocker, not completed protection.

RG-01 implementation hardens successor aggregate: every selected file must actually have cases passing, no skipped/TODO or internally inconsistent outcome counts; file outcome sums must equal all six aggregate counts. Current bounded tier selects cohorts before execution; no skip/TODO exception approved. Negative tests deliberately forge skip-only, TODO, mismatched per-file and aggregate evidence. Existing shared/full timing contracts unchanged. Qualification pending.

## RG-02 — Royal Guard: repository settings

Owner-side configuration at https://github.com/xbwtyz/Mappo/settings/rules. Connector cannot mutate protection/rulesets. Use separate rulesets:

- Main: require pull requests, prevent force pushes and deletion, require exact existing full aggregate job `Build, Node tests and browser QA` (verify actual GitHub status context and app before enabling), no skipped Scout as substitute, require reviewed changes to CI/security-sensitive paths. Require independent approval where a second trusted maintainer is available; avoid locking a sole owner out. Choose explicit owner emergency bypass only if needed, with documented reason and subsequent evidence.
- Archive: target `archive/mappo-0.3.0` and reviewed historical archive branches; restrict updates and deletion, block force pushes; pin SHA links regardless. Do not require active CI on frozen branches. Verify actual rules after saving.
- Protect control-plane files via CODEOWNERS/review or a separate trusted required workflow where supported. Candidate-owned tests cannot prove protection against a malicious candidate rewriting its own verifier. Do not claim owner review equals independent review.

## RG-03 — Immutable Armour

Inventory exact external Actions, containers and package dependencies in active draft workflows. Resolve reviewed upstream action release commits and image digests, verify provenance and version compatibility. Pin exact digests/SHAs with version comments; minimize checkout token persistence and job permissions, avoid untrusted expression-to-shell interpolation. Qualify bounded changes first. Existing main/release workflow updates require separate controlled review; no hidden deployment change. Version tags alone are not immutable.

## RG-04 — False Green Trials

Extend adversarial tests against missing/duplicate/foreign reports, wrong tier, stale run/attempt, all-skipped cases, malformed totals, wrong assignment, fabricated artifact digest and missing browser witness. Already-existing coverage and RG-01 are the baseline. Investigate trusted control-plane verification, not just candidate self-tests.

## RG-05 — Coverage Charter

Routine isolated draft: exact Node Scout + applicable browser Scout; Forge is build only. Runtime geometry/access/road changes require relevant targeted engine regression and mounted witness; broad changes to geometry/relationships, archive semantics, transaction authority, API contracts, build/CI routing, or interacting subsystems require an explicit coverage review and deeper targeted/Vanguard or full qualification before affected capability is considered complete. Unknown categories use conservative full-browser fallback only on owner-approved deeper request. Do not silently start Grand; record unresolved coverage and request approval before retiring affected legacy guarantees. Full existing review-ready/main/release gate unchanged and cannot be replaced by bounded candidate; full successor proof and owner review required before switching production gates. Actual legacy deletion is still subject to exact reference and object identity audit, successor coverage comparison and explicit batch authorization.

## RG-06 — Security Sentinel

Design lightweight hosted dependency, secret and workflow scanning; establish actual available GitHub security settings and cost, keep secrets out of artifacts/logs, pin scanner actions and distinguish vulnerability findings from functional regression. Do not introduce network requests or runtime dependency into offline application. Scope and prove before enabling. No automatic full CI.

## Exit condition

Royal Guard protection verified or explicitly accepted outstanding by owner; reviewed immutable dependency plan and bounded proof; false-green negatives qualified; coverage charter and lightweight security checks documented and exercised where supported. Any remaining limitations disclosed. Then resume HK-05 preparation, not automatic deletion. No main, release, Pages or archive ref mutations by this campaign.


## RG-01 qualified; RG-03A immutable active draft dependencies

Exact RG-01 `5f12250f6b12bba64f817ed6e62515e3ee2ccc08`: [Scout 47032183147](https://github.com/xbwtyz/Mappo/actions/runs/47032183147) 18/18, isolated Scout, 85 files; [draft 47032190855](https://github.com/xbwtyz/Mappo/actions/runs/47032190855) success. Owner green. Successor 47032183028 correctly skipped without opt-in; the stricter verifier has passed its synthetic regression tests, not a new combined hosted run. RG-02 remains owner-side open.

RG-03A pins only active draft workflows ci-fast, native-preview, native-successor: 34 external action references, four upstream actions, 2 browser container references. Exact upstream v4 tag refs resolved through GitHub API, commit verification returned true, and matched actual qualified RG-01 runner downloads (checkout/setup/upload first job and download-artifact shard). Review means checked upstream commit identity and provenance, not a source-code supply-chain audit. Playwright digest observed in [qualified Native Preview 47031478173](https://github.com/xbwtyz/Mappo/actions/runs/47031478173) Docker pull: `mcr.microsoft.com/playwright:v1.56.1-noble@sha256:f1e7e01021efd65dd1a2c56064be399f3e4de00fd021ac561325f2bfbb2b837a`. Retains existing version compatibility, no version upgrades. Regression locks exact allowed pins in these three files and rejects tag-only/new unreviewed actions. No main/full/release workflow edits. Actual digest-pinned pull and updated action runs pending hosted proof. Node runtime patch version, Playwright npm package/transitives, broader historical/full/release workflows and repository-level enforcement remain RG-03 follow-up; immutable digests do not guarantee absence of vulnerabilities.

- [actions/checkout@11d5960a3267](https://github.com/actions/checkout/commit/11d5960a326750d5838078e36cf38b85af677262)
- [actions/setup-node@49933ea5288c](https://github.com/actions/setup-node/commit/49933ea5288caeca8642d1e84afbd3f7d6820020)
- [actions/upload-artifact@ea165f8d65b6](https://github.com/actions/upload-artifact/commit/ea165f8d65b6e75b540449e92b4886f43607fa02)
- [actions/download-artifact@d3f86a106a0b](https://github.com/actions/download-artifact/commit/d3f86a106a0bac45b974a628896c90dbdf5c8093)


## RG-03A qualified; RG-03B isolated package lock

Exact RG-03A `46255f2b862aea44e8afa7649873a07c374c4c9b`: [Fast 47034128535](https://github.com/xbwtyz/Mappo/actions/runs/47034128535) 18/18, [Preview 47034128621](https://github.com/xbwtyz/Mappo/actions/runs/47034128621) success, [draft 47034135249](https://github.com/xbwtyz/Mappo/actions/runs/47034135249) success; successor skipped absent explicit marker. Actual browser runner downloaded pinned action commits and pulled pinned image with identical digest, both browsers nine witnesses passed. [Playable](https://github.com/xbwtyz/Mappo/actions/runs/47034128621/artifacts/15684617268). Owner green.

RG-03B adds detached private development-only package/lock under `scripts/development/native-browser-deps/`, root package/runtime unchanged. Exact Playwright and playwright-core 1.56.1; optional macOS-only fsevents 2.3.2 locked but omitted in hosted Linux installation. All three registry tarball SRI values agree across independently retrieved public lockfiles [AWS samples](https://github.com/aws-samples/sample-long-running-app-harness/blob/main/package-lock.json), [Microsoft vscode-bisect](https://github.com/microsoft/vscode-bisect/blob/main/package-lock.json), [Anthropic demo](https://github.com/anthropics/riv2025-long-horizon-coding-agent-demo/blob/main/package-lock.json). Direct registry retrieval unavailable in development environment; actual registry tarball integrity verification pending hosted npm ci. This is identity cross-check, not vulnerability audit. No version upgrade. Both active browser workflows use npm ci with ignore-scripts, omit optional, explicit npm registry, include dev and no extra browser download; symlink limited to development Node resolution. Disable incidental npm audit during install; RG-06 separate security scanner. Assert clean lockfile after installation, exact package graph/hash and exact path admission (unknown neighbors rejected). Preview triggers on exact two manifests; existing full/release untouched. Node version pin and wider workflow hardening remain separate follow-up. No successor opt-in or Grand on this push.


## RG-03B1 — correct container worktree integrity verification

Owner reported green; exact initial RG-03B `d4969fad0fc9b8081d897d9ed6ff371cdefea961` actually had [Fast 47035461492](https://github.com/xbwtyz/Mappo/actions/runs/47035461492) and [draft 47035467622](https://github.com/xbwtyz/Mappo/actions/runs/47035467622) success, but [Preview 47035461493](https://github.com/xbwtyz/Mappo/actions/runs/47035461493/job/144010557700) failed in install step. Actual npm ci succeeded (two packages, 760ms); Git then emitted a no-index-style diff comparing package.json with package-lock.json rather than comparing against committed versions. Browser tests and upload skipped. This is consistent with container worktree ownership/safe-directory context; no registry integrity error observed. Correct both browser workflows to explicitly verify exact HEAD and use the existing scoped safe.directory override with explicit HEAD as diff baseline. Do not suppress diff failure or globally disable ownership protection. Add regression requiring corrected command and rejecting old ambiguous form. Package graph, hashes, runtime, full gates and installed versions unchanged. Correction awaiting hosted proof; do not advance RG-03C until browser green.


## RG-03B1 qualified; RG-03C exact Node toolchain and wider inventory

Exact RG-03B1 `6bfa6cb4de6c61e6215d777d757fa817798f334a`: [Fast 47035967155](https://github.com/xbwtyz/Mappo/actions/runs/47035967155) 18/18; [Preview 47035967141](https://github.com/xbwtyz/Mappo/actions/runs/47035967141) both jobs passed, actual locked npm ci installed two packages, exact worktree verification passed, both engines nine witnesses; [draft 47035972917](https://github.com/xbwtyz/Mappo/actions/runs/47035972917) success. [Playable](https://github.com/xbwtyz/Mappo/actions/runs/47035967141/artifacts/15685503374). Owner green. Successor skipped absent marker.

RG-03C pins all nine setup-node sites across ci-fast/native-preview/native-successor to exact Node 22.23.5, observed in actual qualified Fast preflight and browser job, and asserts bundled npm 10.9.9 immediately after each setup. No version upgrade, no new network package, no change to root runtime. Regression asserts every setup-node version and adjacent toolchain witness. Exact version is not a binary checksum guarantee; GitHub-hosted runner image and preinstalled tools remain managed mutable infrastructure. Keep a scheduled/manual security review of pins; do not freeze security updates indefinitely.

Complete current tree workflow census: 15 YAML workflows, three active draft workflows hardened. Remaining 12 still have tag-based Actions: ares-qualification-pilot, ci-evidence, ci-node-timing, ci, diagnostics-pilot, pages, release, research-pilot, research-visuals, royal-procession, sre-research-pilot, standalone-build. Eleven use Node major 22; ci/research-visuals/royal-procession use tag-based Playwright images and unlocked test installs; Pages uses ubuntu-latest and separate deployment actions. Preserve full/legacy and publishing workflow behavior now. Review remaining workflows for separate pinning or approved retirement before native production gate activation. Security posture is not repo-wide immutable and no CVE/secret scan performed yet. RG-02 remains owner-side. RG-03C qualifies only active draft toolchain; no automatic successor/Grand request. Next RG-04 adversarial evidence checks, then RG-05 and RG-06.\n

## RG-03C qualified; RG-04 Royal Inquisition

Exact RG-03C `554c4036b79b1c9346af15b28af5f0b10e182dc3`: [Fast 47036400130](https://github.com/xbwtyz/Mappo/actions/runs/47036400130) 18/18, isolated Scout 85 files; [Preview 47036400201](https://github.com/xbwtyz/Mappo/actions/runs/47036400201) both engines nine witnesses, Node 22.23.5/npm 10.9.9 verified; [draft 47036406897](https://github.com/xbwtyz/Mappo/actions/runs/47036406897) passed; [playable](https://github.com/xbwtyz/Mappo/actions/runs/47036400201/artifacts/15685728446). Owner green. Successor skipped absent marker.

RG-04 requires exact successor report envelope keys, pinned Linux x64 Node identity, exact artifact filenames (no unexpected reports ignored), exact browser envelope keys and complete representative rotation receipt: strategy/effect shape, bounded nonnegative integer work, valid elapsed time and no lifecycle change. Existing actual rotation producer shape and qualified shard report inspected. Negative cases cover foreign toolchains even when all shards agree, contradictory full-coverage fields, incomplete/over-budget rotation records and unauthorized retirement. No claim of cryptographic attestation or malicious verifier resistance. This push requests one bounded combined successor Scout to exercise tightened evidence and hardened tooling together. No Grand/full gate or runtime changes. RG-02 remains owner-side; next RG-05 coverage charter then RG-06 security sentinel.


## RG-04 qualified; RG-05 Royal Coverage Charter

Exact RG-04 `d98289d81dc1a1b3f6858cba307bb4bc235cf657`: [Fast 47036842170](https://github.com/xbwtyz/Mappo/actions/runs/47036842170) 18/18, [successor 47036842354](https://github.com/xbwtyz/Mappo/actions/runs/47036842354) 19/19, aggregate 85 files/674 passed cases, two browsers nine witnesses each and two representative rotations; actual pinned Node/npm and locked two-package installation passed; [draft 47036850118](https://github.com/xbwtyz/Mappo/actions/runs/47036850118) success. [Playable](https://github.com/xbwtyz/Mappo/actions/runs/47036842354/artifacts/15685848763), [combined evidence artifact](https://github.com/xbwtyz/Mappo/actions/runs/47036842354/artifacts/15685489465). Owner green. Bounded combined proof, not full acceptance.

RG-05 documents [Royal Coverage Charter](../../contributing/native-coverage-charter.md): independent qualification tiers, change-specific minimum evidence, pre-push impact review, exact-head completion and explicit approval for deeper runs/retirement. No automatic classifier or workflow changes; the charter is procedural, not trusted repository enforcement. RG-02 owner-side outstanding. No full/Grand or new successor request on this docs-only push. Qualification pending. RG-06 Security Sentinel next.
