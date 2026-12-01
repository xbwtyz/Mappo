# Operation Open Kingdom — API and moddability charter

Owner-approved architectural direction, 2026-11-30 (Pacific). The owner agreed to establish the API contract now before building further breadth, then explicitly requested that the choices about API and modding be documented. This charter supplements D90, D97 and D106 of the Schema 12 constitution; it does not silently change the 113 historical decision rows, broaden permissions, authorize a new persistent schema shape, or approve arbitrary executable plugins. The native implementation is on draft PR #165. No legacy-save compatibility or migration.

## Standing design requirements
- Modular, dependency-free source remains the canonical implementation; deterministic offline single HTML remains the playable distribution. New capabilities must be designed with a typed programmatic entry point and documented input/output/ownership/error contracts; do not hard-wire essential behavior exclusively to DOM handlers.
- One authoritative native world, one host, one transaction coordinator and shared metered recovery budget. UI and external commands converge on the same intent, permission, review, independent validation, commit and history path. Never expose a writable accepted world, raw host, privileged mutator, allocator, worker receipt or bypass API. No parallel accepted representation.
- API contract version is independent of application, world schema and archive versions. Initial public API 0.1.0 is experimental, with capabilities discovery; pre-1.0 changes are documented, not promised stable. Version supported commands and data contracts explicitly; do not promise Schema 12 record shapes forever. When promoting a stable API, define compatibility/deprecation policy, test old supported calls, and document breaking changes. This API compatibility objective does not reinstate old-save migration.
- Public read data and events are detached immutable snapshots/notices. Commands are typed, bounded, validated and consent-bound. Mod extensions never imply authority to change policies or bypass protections. Events after accepted transitions only; no event as proof of authority.
- Offline by default; local JavaScript API is not an HTTP service, remote automation endpoint or security sandbox. Trusted code with page privileges can interact with the DOM; do not describe the facade as isolating malicious code. No automatic execution of imported code or untrusted script loaders.

## Roadmap and approval boundaries
| Phase | Deliverable | Scope and admission |
|---|---|---|
| OK-1 | Versioned public API foundation | Qualified at a57b2558797d92c7b4a7d26203270b3489dd1039; local read, review request and accepted-world notices. |
| OK-2 | Editing and generation capability expansion | Progress alongside Road Dominion and subsequent native domains; expose reviewed typed commands, not arbitrary direct Apply. Separate bounded implementation scope for each addition. |
| OK-3 | Namespaced extension data | D90 already calls for typed/namespaced safe round-trip metadata, optional opaque data vs required semantics; reject unsupported required capabilities. Exact persistent registry/shape, resource limits and round-trip semantics require explicit data-contract approval before coding. No executable data. |
| OK-4 | Custom settlement generator registration | Prefer bounded declarative generator definitions and validated detached candidate output, deterministic seeds, explicit capabilities and shared budget/identity checks. No bypass of host adoption. Executable generators require separate trust/permission approval. |
| OK-5 | Custom assets/style packs | Declarative assets and styles, explicit namespace/version/dependencies, bounded validated portable data and offline packaging. No arbitrary script injection or runtime network dependency. Scope/specification review before implementation. |
| OK-6 | Controlled executable mod support | Desirable future option, NOT authorized by this charter. D90 excludes arbitrary executable plugins. An explicit constitutional amendment and threat model must precede any executable extension runtime: trust boundaries, isolation, capability grants/revocation, resource limits, determinism, failure containment and no authority escalation. Same-page JS is trusted; API alone is not isolation. |
| OK-7 | Developer documentation and examples | Maintain API reference, capabilities, supported commands, version changes, declarative mod examples and safe integration recipes as functionality qualifies. |

Open Kingdom runs alongside feature development, not as a detached research marathon or a prerequisite to finish all modding before the next road feature. Prioritize a real API seam for new engine work. Extend API coverage for supported user operations incrementally; keep UI-only diagnostics private where appropriate. Road Dominion continues after OK-1; existing recovery/CI budgets and release gates remain unchanged.

## Qualified API 0.1.0 reference
- `window.Mappo.apiVersion`, `schemaVersion`, `capabilities`: immutable contract discovery.
- `Mappo.world.getSnapshot()`: detached frozen {revision, project}; `getEntities(kind?)`: detached frozen array; `getEntity(id)`: frozen record or null.
- `Mappo.edit.preview({operation:'translate',targetId,dx,dy,allowClearance?,allowReconstruction?})`: requests mounted coordinated review, both flags false by default; finite nonzero displacement up to 100 m per axis. Exact effects, intent, strategy, work, baseRevision and requiresConsent returned as frozen summary; user confirms through UI. No public Apply. Existing host authority and fresh independent Apply validation remain mandatory. Only supported target kinds/options.
- `Mappo.events.on('worldChanged', callback)`: unsubscribe function; immutable notices after generate/open/apply/undo/redo, microtask delivery, max 64 distinct callbacks, isolated callback exceptions, no notices on preview/cancel/refusal. Consumers re-read current snapshot.

Example (trusted local Firefox/Chromium console):
```js
const road = Mappo.world.getEntities('road')[0];
const stop = Mappo.events.on('worldChanged', notice => console.log(notice));
Mappo.edit.preview({operation:'translate', targetId:road.id, dx:0, dy:1});
// Inspect exact effects in Mappo and explicitly confirm in UI.
// Call stop() to unsubscribe.
```

Qualification: [Fast Checks 46565849619](https://github.com/xbwtyz/Mappo/actions/runs/46565849619) 113 s, [Native Preview 46565849594](https://github.com/xbwtyz/Mappo/actions/runs/46565849594) 72 s, CI 46565857134 success, exact a57b2558797d92c7b4a7d26203270b3489dd1039. Node and mounted browser coverage for frozen detached snapshots, normalized review, no direct Apply, exact UI consent, event delivery/cancellation/unsubscribe. No broader modding functionality claimed.

## Qualification and release crosswalk
D97: mount actual public API request → same accepted host review/apply/undo/redo; preserve nonmutating previews and refusals. D90: prove namespaced typed data round-trip, resource bounds, unsupported required semantics refusal before enabling extension persistence; no silent data loss. D106: same deterministic offline compiled artifact, Firefox and Chromium, GitHub-first exact-head gates. Future executable mods require their own separately approved acceptance matrix. Keep original 96 proof IDs and full A/B/C dispositions intact; append evidence mapping rather than claiming extra proof completion. No schema/CI/release/merge/Pages changes authorized by this documentation.

## Standing supplement — Operation Living Canvas (owner approved)
The owner approved a universal live visual interaction layer before further Road Dominion breadth. Every mounted spatial mouse gesture must provide continuous visual feedback while the pointer moves, for current and future domains (buildings, parcels, roads, junctions, drawing, rotation, resizing, control points, terrain, waterways, bridges and declarative assets). Use one reusable gesture lifecycle and detached render-only geometry; do not create per-tool authoritative world copies. Show the intended geometry even when eventual acceptance is uncertain; mark it unvalidated, distinguish accepted/ghost/review states, and never suggest a green visual means engine approval. Show directly connected geometry where known, not speculative recovery outcomes. Coalesce updates with animation frames, cache immutable gesture-start inputs, keep full recovery, independent validation and policy checks out of pointermove. Release submits normalized intent to the same host review; Apply requires existing exact consent and independent verification. Escape, cancel, lost capture and stale world/selection must discard gesture state; no accepted mutations, allocations, events, save changes or history until Apply. Numeric and public API operations continue to share the authoritative transaction path. No public transient world mutator, schema or budget changes. Target responsive 60fps interaction; measure before claiming a performance guarantee. First implement pointer lifecycle and ghost rendering for existing translations, then reusable drawing/transform descriptors and snapping/measurement/diagnostics as corresponding tools mount, with Firefox/Chromium offline qualification and performance evidence. Do not claim unsupported actions are implemented. Resume Road Dominion RD-4 after the bounded side quest qualifies. Existing 113 decisions and proof IDs remain intact.

[Living Canvas charter](schema-12-living-canvas.md) (see docs/development/checkpoints/schema-12-living-canvas.md).
