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
