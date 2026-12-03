# HK-05C1 — Royal Decree: first retirement pilot proposal

Status: conditional proposal only. No file deletion, CI admission change, full/Grand run, or owner authorization inferred. Source `9107df8c19a72087bf94738ac0d81c12d9a66148`; archive `66fbd5bf43e93c5724e9fe5e3dc7a1a8b41fa8f9`. Preserve main, archive, releases, tags and Pages. Archive branch remains unprotected.

## Pilot A: five oldest development-only standalone snapshots

Exact source: [Appraisal shard evidence](https://github.com/xbwtyz/Mappo/actions/runs/47039334183/job/144023576975). Select a small reversible pilot to validate mechanics, not maximize immediate savings.

| Path | Archived/current blob SHA | Bytes |
|---|---|---:|
| dist/mappo-0.1-dev.1.html | fa3b24870202f5350f73608d8b143a6699faeae7 | 28917 |
| dist/mappo-0.1-dev.2.html | 953b5f382104d5bfdfcc6034569196e412dad357 | 38339 |
| dist/mappo-0.1-dev.3a.html | 30332331863a1564e29894862d0349b2019b84ad | 49389 |
| dist/mappo-0.1-dev.3a1.html | 731f36fffa21eda371cbfa1147f878ae241c9eff | 59962 |
| dist/mappo-0.1-dev.3a2.html | ce8014962a9f52a44534ac47b79a3d75692b2174 | 73960 |
| Total | | 250567 |

Every row has the same four detected literal consumers: docs/architecture/Mappo_Repository_Atlas.md and Mappo_Repository_Hierarchy.svg (both verified to link to immutable commit 4297fff94af1a5b262d7ab70b67c25c8572bf80a), docs/history/maintenance/pass-c-inventory-audit.md (historical path/hash table), and docs/plans/0.4x/housekeeping-legacy-retirement.md (inventory). No literal executable consumers in source audit. Add durable pinned archive links to the live retirement catalog; keep historical records unchanged. Verify exact links and blobs again at execution head.

Generic reference review so far: scripts/build.mjs and tests/build.test.js use APP_VERSION; standalone-build.yml constructs current/requested version path; checkpoint.mjs verifies artifact path identity using checkpoint appVersion; hosted-build-transfer.mjs uses request version; manual-acceptance.mjs and dev-opt-work-cycle.test.js use APP_VERSION. Explicitly review the remaining generic leads and historical checkpoint callers before deletion. Pages copies the whole dist directory and requires at least 26 HTML files; five removals would leave 125, but this does not preserve public historical URL availability if merged. Main/Pages unchanged now; eventual publishing compatibility requires a separate decision. Unknown external direct draft-branch URLs may break; archived links are available. No assertion of exhaustive external URL or dynamic consumer discovery.

## Preconditions and sequencing

1. Owner approves pilot scope explicitly; approval of preparation is not execution. Preserve protected 3e6, 0.3.0, five additional build holds and all nonpilot files. Research and legacy source/tests excluded.
2. Resolve remaining generic consumers, current head changes, all five exact archive identities, and link impacts. No research retirement until complete durable 920-row manifest and dynamic consumer disposition.
3. Current ci-focused.mjs explicitly rejects any D/T paths in cumulative and push diffs for isolated route, so a pilot deletion would invoke complete Node inventory; do not simply push and discover the cost. Propose a separate exact-manifest retirement admission, independently verify pinned archive object identity, exact approved paths/status D, permitted branch and no protected or other deletions, preserve additive existing smoke/shared coverage and exact-head completeness; negative tests must reject unknown deletes, type changes, modifications, archive mismatch and mixed unauthorized changes. Existing fallback/full/main/release unchanged. Owner must separately authorize implementation and qualification before use. The safe alternative is explicitly approve complete existing CI for retirement; no implicit full/Grand run.
4. Existing successor design also requires a qualified full native gate before retirement under its conservative wording. No bounded Scout is equivalent. Resolve the gate requirement explicitly: implement and qualify full native successor on no-deletion head under separately authorized deeper run, and finish test-by-test/shared dependency dispositions before legacy source/test retirement. If owner chooses a narrowly scoped historical-output-only pilot before full successor, record explicit policy amendment with unchanged full legacy gate and reviewed pilot evidence; no implied waiver. Do not remove files until prerequisites are met.
5. Once approved and qualified, execute a normal draft-branch commit only, exact five deletions plus approved catalog record, no force push. Verify archived objects and retained legacy index/dist parity, 3e6, protected files, full retained inventory, exact selected CI evidence and security. Verify main and archive refs unchanged. Restore by git restore --source=66fbd5bf43e93c5724e9fe5e3dc7a1a8b41fa8f9 -- followed by the exact five paths; commit restoration normally and verify hashes. No history rewriting. 250567 bytes is a pilot checkout-volume reduction only; no Git storage claim.

## Proposed revised order

HK-05C1A finish generic consumer disposition and catalog; HK-05C1B approved bounded retirement routing and adversarial proof (or explicit existing full CI approval); HK-05C1C separately approved full successor implementation/qualification and coverage reconciliation as required; HK-05C2 pilot execution only after all applicable prerequisites and specific authorization, then separate larger proposals; HK-05C3 legacy retirement only after full successor proof and explicit scope. Keep HK-06 packaging and HK-07 qualification. No automatic tournament.
