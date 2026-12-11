# MappoStudio

Native Schema 12 city generation and editing, version 0.4.0-dev. This is a development branch, not a public release.

## Native development

- `npm run build` produces `artifacts/native-preview/mappo-new-world.html`.
- `npm run verify` verifies the exact deterministic offline artifact.
- Open the HTML in Firefox or Chromium. The hosted [native qualification](https://github.com/xbwtyz/Mappo/actions/workflows/native-successor.yml) provides the exact-head playable artifact and combined Node/browser evidence.
- [Creator’s Handbook](docs/reference/palette/1/creator/README.md) · [Palette specification](docs/reference/PALETTE_FORMAT.md)
- [Native source](src/native/) · [Native editor handbook](docs/guides/native-editor.md) · [Manual QA](docs/guides/native-inspection.md) · [Public API 0.67.0](docs/api/0.67.0/reference.md) · [Renaissance](docs/plans/0.4x/royal-renaissance.md) · [Housekeeping](docs/plans/0.4x/operation-housekeeping.md)

Routine pushes use change-relevant Fast Change Checks and Security Sentinel, with automatic full escalation for sensitive or unaccounted changes. Completed authorized campaigns use `[native-batch]` for all16 Node shards, all23 browser lanes (the13 retained lanes plus10 dedicated RP-10 lanes) and the exact same-run aggregate. Browser max-parallel is23 under the approved39-worker schedule; per-job timeouts remain unchanged. Grand remains separately opt-in.

## Archive and release boundaries

The legacy 0.3.0 engine, builds, tests, fixtures and research are archived at [archive/mappo-0.3.0](https://github.com/xbwtyz/Mappo/tree/66fbd5bf43e93c5724e9fe5e3dc7a1a8b41fa8f9). [Pre-cutover development history](https://github.com/xbwtyz/Mappo/tree/18870b60646b8e50bd46416c8da13737544b3904) preserves later work as well. Schema 11 and older saves are not migrated. Main, releases and Pages are untouched. No merge or release is authorized; new native release and publishing contracts must be qualified separately. Draft routing fails closed on review-ready promotion.

Internal shorthand: Mappo.

Functional stamps can be exported individually or together with decorative stamps and imported into another city. Copies obtain their own verified destination access. RFS-03 adds cumulative connected, sparse and irregular2K qualification without increasing any limits. See the [approved contract](docs/plans/0.4x/royal-functional-stamps.md).

RI-01 adds static PNG/JPEG/WebP image facades to existing buildings or newly drawn physical polygons. Artwork can overhang a completely different footprint; only that footprint governs world interaction. Pixels travel in ordinary offline city saves. [Royal Imagery contract](docs/plans/0.4x/royal-imagery.md).

RCV-09C1 adds tracked procedural appearance presets. Open Palette → Appearance for Install tracked preset, Update tracked preset, Manage tracked preset and Export updateable preset. Updates show installed/current/incoming values and preserve local pins by default; Review and Apply accept one reversible change. Manage can reset selected owned fields or untrack while keeping appearance. Save retains the installed base/pins in envelope7; earlier builds safely refuse these saves. Ordinary v1 presets remain available and untracked. See the [tracked preset guide](docs/guides/tracked-appearance-presets.md).
