# Open Kingdom — Developer Charter / Royal Library

Owner approved 2026-12-01: “that sounds like a good plan intergrate it”, following the proposal for an API reference, quickstart, integration/modding guide, executable examples, machine-readable API specification, release documentation and an interactive playground.

## Scheduling amendment
This expands the existing Developer Charter operation (after API Unification, before Royal Coronation). It does not reorder Road Dominion or authorize release. During Royal Renaissance, add the interactive API playground to the UI scope before 0.4.0 release. This amendment is incorporated into the active Native Foundation checkpoint with Unification B1. The in-flight Unification A2 candidate 4bcec8a3d24ec9335258723fd9ec3c8bb5db6b59 is deliberately not modified by this documentation-only recording.

## Developer Charter deliverables
| Deliverable | Acceptance |
| --- | --- |
| API Reference | Enumerate every supported public namespace, method, request/response, capability, units, limits, error/diagnostic codes, revision-bound references, consent, events and version compatibility; identify unsupported operations explicitly. |
| Developer Quickstart | Executable offline JavaScript examples covering generate/read, review/apply/cancel, undo/redo, land/road/building operations, permissions and native archive import/export. |
| Modding and Integration Guide | Supported same-page integrations, capability negotiation, safe lifecycle patterns, error handling, extension boundaries and declarative mod roadmap. No promise of executable mod runtime or unavailable capabilities. |
| Machine-readable contract | Versioned JSON API manifest describing callable methods, request/response schemas, capabilities, errors and representative examples. Use JSON Schema where appropriate, not pretend the local JavaScript API is an HTTP service. Human and machine-readable documents must agree with actual runtime. |
| Documentation qualification | Run examples against the real public facade; verify capability and version parity, valid and invalid input, consent, staleness, atomicity, archive limits and observable results. Use targeted existing Scout and Native Preview qualification; keep review-ready/main gates unchanged. |

## Standing API documentation discipline
Every future public capability or contract change must update the human reference, machine-readable manifest, compatibility/changelog record and executable example or regression test in the same bounded implementation batch. Record API versions separately from app and schema versions. Identify breaking changes and supported version/capability checks. Do not claim semantic versioning guarantees that have not been ratified; document the actual pre-1.0 compatibility policy. Qualification should detect drift between runtime, manifest and examples, without creating unnecessary heavy CI jobs. Documentation-only edits need not change runtime API version.

## Royal Renaissance — interactive API playground
Provide an offline, discoverable playground using an isolated disposable test world, curated runnable examples, editable structured request inputs, response/diagnostic inspection and review/explicit Apply/cancel. Preserve the user's accepted city, history, permissions and archive; no implicit execution of arbitrary untrusted code or executable mod loader. Include clear reset and copy-example controls. Reuse the public facade and actual contracts; demonstrate mounted isolation, error handling and offline behavior in Firefox and Chromium. Exact implementation design belongs to the Renaissance admission pass.

## Release
Publish browsable API reference, quickstart, integration guide and machine-readable manifest alongside the application on GitHub Pages at the 0.4.0 release, subject to separate explicit publishing/deployment authorization and guarded qualification. Keep offline single-HTML app independent of network documentation. Preserve versioned documentation for published API releases.

No schema migration, new engine, elevated API authority, executable mod runtime, merge, release, deployment or CI-policy expansion is authorized by this planning amendment.

## Owner-approved Renaissance scheduling amendment

Royal Renaissance now follows Crossroads Revisited A2/A3 junction welding, before remaining advanced topology and Royal Road Crusade. Open Kingdom expansion follows the road crusade, subject to separate contract approval. The editor redesign is a usability blocker, not cosmetic polish; preserve the existing transaction/API/authority boundary. Retain the isolated API playground and Royal Context commitments. See the active Native Foundation checkpoint for the superseding sequence. No release or executable mod authorization.

## Renaissance usable-workflow amendment

Owner approved the revised [Renaissance sequence](royal-renaissance.md) on 2026-12-01 Pacific. R2 delivers the complete first editing workflow with review/effects/refusal feedback; subsequent batches expand it. Shared action availability unifies toolbar, inspector and the existing context menu. Preserve every existing capability through the [R0 parity census](../../development/checkpoints/royal-renaissance-r0-census.md). The API playground remains a new, separately bounded R8b task after R8a workspace/parity; do not imply it already exists or replace it with examples that mutate the user's world. Contract/documentation discipline and separate publishing authority are unchanged.

### Post-Renaissance road priority — owner inspection finding

Prioritize [connected-road width reconciliation](connected-road-width-reconciliation.md) early in the remaining road development after owner usability acceptance. The owner encountered the explicit unsupported-capability gate for roads sharing a junction and requested documentation of the needed expansion. Preserve the public preview/apply contract and independently verified effects; update versioned API reference/manifest/compatibility and executable evidence together when the capability is actually expanded, not before. No new version, implementation, publication or executable mod authorization from this documentation change.
