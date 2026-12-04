# MappoStudio

Native Schema 12 city generation and editing, version 0.4.0-dev. This is a development branch, not a public release.

## Native development

- `npm run build` produces `artifacts/native-preview/mappo-new-world.html`.
- `npm run verify` verifies the exact deterministic offline artifact.
- Open the HTML in Firefox or Chromium. The hosted [native qualification](https://github.com/xbwtyz/Mappo/actions/workflows/native-successor.yml) provides the exact-head playable artifact and combined Node/browser evidence.
- [Native source](src/native/) · [Native editor handbook](docs/guides/native-editor.md) · [Manual QA](docs/guides/native-inspection.md) · [Public API 0.43.0](docs/api/0.43.0/reference.md) · [Renaissance](docs/plans/0.4x/royal-renaissance.md) · [Housekeeping](docs/plans/0.4x/operation-housekeeping.md)

Routine pushes run bounded native Scout across the entire active test inventory and both offline browsers, plus Security Sentinel. Full native qualification requires the explicit `[native-successor-full]` marker and owner approval. Browser-only diagnostics remain opt-in. No local CI duplication is required.

## Archive and release boundaries

The legacy 0.3.0 engine, builds, tests, fixtures and research are archived at [archive/mappo-0.3.0](https://github.com/xbwtyz/Mappo/tree/66fbd5bf43e93c5724e9fe5e3dc7a1a8b41fa8f9). [Pre-cutover development history](https://github.com/xbwtyz/Mappo/tree/18870b60646b8e50bd46416c8da13737544b3904) preserves later work as well. Schema 11 and older saves are not migrated. Main, releases and Pages are untouched. No merge or release is authorized; new native release and publishing contracts must be qualified separately. Draft routing fails closed on review-ready promotion.

Internal shorthand: Mappo.
