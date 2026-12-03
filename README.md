# MappoStudio

**MappoStudio** (Mappo internally) is an offline-first city generation and editing application. This development branch contains Operation New World, the native Schema 12 engine for Mappo 0.4.0-dev. It is not a public release.

> **Current development:** Royal Access Emancipation, U-09A qualified. Operation Housekeeping is a bounded organizational campaign before U-09B. Mappo 0.4.0 will not release until the entire New World operation is complete.

## Start here

| Area | Current source |
| --- | --- |
| New World native engine | [src/native](src/native/) |
| Public JavaScript API | [0.33.0 reference](docs/api/0.33.0/reference.md), [manifest](docs/api/0.33.0/manifest.json), [changelog](docs/api/CHANGELOG.md) |
| Development | [Active plans](docs/plans/README.md), [agent instructions](AGENTS.md), [Fireproof](docs/plans/0.4x/operation-fireproof.md) |
| Repository organization | [Operation Housekeeping](docs/plans/0.4x/operation-housekeeping.md) |
| Documentation | [Documentation index](docs/README.md) |
| Latest qualified checkpoint | [Native Preview artifact](https://github.com/xbwtyz/Mappo/actions/runs/47018614927/artifacts/15677638031), [Scout](https://github.com/xbwtyz/Mappo/actions/runs/47018615106) |

## Native development builds (primary)

Build MappoStudio from the repository root with `npm --prefix src/native run build`, then `npm --prefix src/native run verify`. Open `artifacts/native-preview/mappo-new-world.html` directly in Firefox or Chromium. The native package is private, dependency-free and versioned independently of the historical root package. Hosted GitHub qualification remains authoritative; these commands are build entrypoints, not a request to duplicate CI locally.

The native build is isolated from the legacy runtime. The hosted Native Preview workflow builds and tests a dependency-free standalone HTML file in Firefox and Chromium; open the extracted HTML locally. The artifact link above identifies a qualified checkpoint and may expire. Use the current exact-head artifact for later candidates. The legacy root `index.html`, `package.json` and `dist/` are not the native preview distribution. No automatic migration of Schema 11 or older saves is authorized.

Current native development supports reviewed geometry transformations, polygon and frontage editing, road/junction operations, access lifecycle, authority, undo/redo, native archives and an immutable public API. Capability and target restrictions remain documented in the API reference. The native editor is unfinished.

## Historical Mappo

Existing main, tags, published releases, Git history, legacy research and historical build links remain intact. Legacy maintenance is frozen in the pinned archive; remaining legacy build/test plumbing exists solely for the still-operative shared and production gates. Do not extend legacy runtime or save compatibility. Further legacy deletion is deferred until those gates are deliberately replaced.

- [Legacy main baseline and README](https://github.com/xbwtyz/Mappo/blob/66fbd5bf43e93c5724e9fe5e3dc7a1a8b41fa8f9/README.md)
- [Published releases](https://github.com/xbwtyz/Mappo/releases)
- [Existing Pages deployment](https://xbwtyz.github.io/Mappo/) — not the New World preview
- [Historical documentation](docs/history/README.md)

The proposed independent repository transfer has been superseded by in-place organization. No merge, tag, release or Pages deployment is authorized by this change.
