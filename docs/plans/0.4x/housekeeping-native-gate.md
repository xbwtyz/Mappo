# Housekeeping native successor qualification — design

Owner-approved direction; HK-04C implementation next. This is an additive qualification design, not replacement of any required existing gate.

## Gate layers

| Layer | Scope | Admission |
| --- | --- | --- |
| Native routine Scout | existing isolated exact-head selector, native smoke floor, audited lane parity, complete selected test evidence | existing branch marker and pinned scope |
| Native successor full | all active native tests, independently derived tracked inventory, explicit shared-contract inventory, deterministic build, complete native browser evidence | dedicated draft-only explicit opt-in, no automatic full/Grand |
| Legacy full | current 16 Node shards, four browser suites and aggregate, legacy parity | unchanged existing main/review/full request, preserved in archive |

The successor full lane must not claim the historical legacy gate. Before retiring anything, qualify the successor on a no-deletion candidate, reconcile test-by-test coverage and preserve explicit archive evidence. Later replacement of required status names and main/review/publishing contracts requires separate approval.

## Implementation slices

- HK-04C1: define exact active native/shared/legacy inventory classification with independent tracked inventory discovery, duplicate/missing/unclassified rejection, and explicit historical NW01 calibration handling. No deletion, no arbitrary native prefix exemption for shared dependencies.
- HK-04C2: define same-source, same-run/attempt Node evidence and deterministic native standalone parity; reuse verified timing/inventory and artifact utilities where possible. Every selected file accounted for once; preserve all native cases and designated experimental tiers; full corpus/Grand only on explicit owner request.
- HK-04C3: define browser coverage matrix using the existing Firefox and Chromium native offline harness and explicit scenario coverage. Preserve native API, save/archive, geometry, relationships, authority, atomicity and editing witnesses. Distinguish currently missing features from verified cases.
- HK-04C4: add isolated opt-in hosted candidate workflow with explicit exact branch/head admission and independent completion gate. No change to existing ci.yml, release or Pages. Never start full or Grand by routine push.
- HK-04C5: inspect exact hosted proof and compare coverage; only then authorize bounded retirement proposals. Future final native release gate must include complete native regression and full browser acceptance; no credit for archived tests as current execution.

## Invariants

No legacy deletion yet. Archive source `66fbd5bf43e93c5724e9fe5e3dc7a1a8b41fa8f9` and historical tree retained. New World Schema 12 and API contracts, no older save migration, no premature 0.4.0 publication. No broad CI fallback bypass or weakening of existing full gate. New native tests must enter exact inventory; unknown consumers fail closed until classified. Actual retirement and eventual production gate replacement are separate decisions.
