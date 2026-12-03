# Mappo — Build Retention Policy

**Pass C approval:** C3 approved, C5–C7 denied.  
**Historical Pass C baseline:** `main` at `92c54cc7c03ad8a4ea4a560f0f58bc1e79d911d2`, `0.1-dev.3fd`, 39 versioned standalone builds. **Current PR #92 branch inventory (November 21, 2026):** 104 tracked `dist/mappo-*.html` checkpoints, including `mappo-0.2.0.html`. This does not change the retention decision.

## Rules in force

1. **Retain the 39 original Pass C files and all subsequent tracked `dist/mappo-*.html` builds (104 on this branch).** Do not delete, rename, overwrite, move or rewrite historical HTML as routine cleanup. Each version may be linked externally, referenced in historical docs, or used as a regression fixture.
2. **Keep `index.html` and `dist/mappo-<APP_VERSION>.html` byte-for-byte identical** for the active version, with the version sourced from `src/core/version.js` and aligned with `package.json`. Use the existing deterministic build.
3. **Preserve `tests/fixtures/` and `dist/mappo-0.1-dev.3e6.html` in particular**: historical saves test migration, while `3e6` is an explicit regression test reference. Do not assume arbitrary previous builds are unused.
4. **Keep `.github/workflows/pages.yml` unchanged.** Its existing historical build-count requirement and `main` deployment filters remain; documentation-only changes must not be used to silently change publishing behavior.
5. **Create new versioned standalone artifacts at approved development milestones** rather than overwriting an older version. Do not discard snapshots just because a newer file exists.
6. **Use `archive/pre-3g-history` as a preservation anchor.** Its commit `92c54cc7c03ad8a4ea4a560f0f58bc1e79d911d2` contains the pre-3G source and all 39 HTML files. Treat this ref as archival: do not rebase, force-update, delete, or move it during normal development. The Git reference alone is not immutable branch protection; additional repository settings/independent backups would require separate approval/action.

## Future release retention review

Before any **future separately approved** pruning, prepare an explicit filename-by-filename keep/retire proposal. Verify direct documentation references, CI and historical test dependencies, external Pages URL impacts, archived hashes, save/schema compatibility, release artifacts, and reversibility. Obtain explicit approval for each proposed change and revise Pages constraints only with approval.

**Current decision: retain everything, including all 104 tracked distributions.** C5 (removing redundant builds), C6 (changing Pages rules) and C7 (changing version links) are denied. C2 (creating a curated public Build History Catalog) is undecided.

## Verification

[Inventory audit](../history/maintenance/pass-c-inventory-audit.md) · [Archive snapshot](https://github.com/xbwtyz/Mappo/tree/archive/pre-3g-history) · [Branch review](../history/maintenance/branch-cleanup-review.md).


## Owner-approved New World archival amendment — December 2, 2026

Scope: `feature/new-world-native-foundation` only, during Operation Housekeeping. Owner approved preserving legacy Mappo in a dedicated archive while preparing a native-focused MappoStudio development tip. Verified archive [archive/mappo-0.3.0](https://github.com/xbwtyz/Mappo/tree/archive/mappo-0.3.0) points to exact legacy commit `66fbd5bf43e93c5724e9fe5e3dc7a1a8b41fa8f9`, tree `15fe5eded449e8c59d25cdd9b3abfec64c856609`, containing all 130 historical dist blobs, legacy source and fixtures, and research records identified by the retirement inventory. This is not a release publication. Archive ref must not be modified or deleted; technical branch protection remains to be configured separately.

This supersedes the blanket prohibition on **preparing** draft-only, reference-audited retirement proposals, not the protection of legacy artifacts or the requirement for bounded batch approval. Each retirement batch must verify exact archived object identity, active consumers, historical links, external URL consequences and reversibility. Qualify a successor native build/test gate before removing legacy source or tests; preserve legacy parity and required gates until the explicit transition. Current active legacy build pair, regression witness 3e6 and required fixtures remain until their consumers are resolved. Main, tags, releases, Pages and old archive anchors unchanged. No force push, history rewrite or irreversible deletion. See [inventory](../plans/0.4x/housekeeping-legacy-retirement.md) and [successor gate](../plans/0.4x/housekeeping-native-gate.md). No actual deletion approved by this amendment alone.
