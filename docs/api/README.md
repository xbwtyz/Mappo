# Royal Library — Mappo developer documentation

Current development contract: **API 0.50.0**, native **Schema 12**, application **0.4.0-dev**. This is the versioned development documentation, not a public release or deployment.

| Resource | Purpose |
|---|---|
| [Royal Reference](0.50.0/reference.md) | All 26 public methods, 70 canonical edit request variants, 73 capabilities and 15 diagnostic codes. |
| [Royal Lexicon](0.50.0/manifest.json) | Machine-readable canonical request schemas and response inventory. |
| [Royal Handbook](0.50.0/quickstart.md) | Five runnable tutorials with explicit replacement and edit consent. |
| [Royal Workshop](0.50.0/integration.md) | Trusted same-page integration, error handling and extension limitations. |
| [Royal Archives](CHANGELOG.md) | API version history, compatibility policy and maintenance requirements. |

## Compatibility and qualification

Pin the exact documented pre-1.0 API version; discover required capabilities before use. Do not infer compatibility from the app version, schema version or a compatible-looking version number. No promise of stable 1.0 semantics has been made.

The existing Scout suite checks manifest/runtime inventory, canonical admission variants, representative response shapes and executable tutorial blocks against the actual facade/native host. Browser qualification separately exercises the mounted adapter. The manifest is not a complete geometric validator or a promise that every syntactically valid request is feasible. No executable mod loader, schema migration, or public HTTP service is shipped.

Published versions will retain their own documentation directories. The interactive playground is planned for Royal Renaissance. GitHub Pages publication requires explicit release/deployment approval.
