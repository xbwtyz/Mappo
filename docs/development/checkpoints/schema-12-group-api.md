# Open Kingdom — Native group translation and commitment API 0.6.0

Development capability for Mappo 0.4.0-dev, Schema 12. API version is separate from application and save schema versions. This is a local integration surface for trusted same-page callers, not an executable mod loader or permission escalation mechanism. Owner explicitly authorized programmatic commitment before the Royal Procession tournament.

## Capability discovery

```js
if (window.Mappo.capabilities.includes('edit.groupTranslate')) {
  const ids = Mappo.world.getEntities('parcel').slice(0, 2).map(e => e.id);
  const review = Mappo.edit.preview({
    operation: 'group-translate', targetIds: ids, dx: 2, dy: -1,
    allowClearance: false
  });
  console.log(review.strategy, review.effects, review.requiresConsent);
}
```

The call creates a visible review, not an accepted edit. Commit through E or Apply in the UI, or explicitly approve every reviewed effect through the API. Read APIs and events remain unchanged.

```js
const review = Mappo.edit.preview({operation:'group-translate',targetIds:ids,dx:2,dy:-1});
const receipt = Mappo.edit.apply(review.reviewId, review.effects.map(e => e.id));
Mappo.edit.undo();
Mappo.edit.redo();
```

## Request contract

- operation: group-translate; targetIds: at least two unique existing supported root IDs; parcels, buildings, straight roads and junctions. Unknown, duplicate or unsupported roots reject the entire request. Canonical ordering is independent of selection order.
- dx and dy: finite metres, each within ±100, not both zero. No rotation, resize or inferred parcel ownership movement.
- allowClearance: optional boolean, defaults false; allows bounded eligible footprint-obstruction retirement only after preservation strategies refuse. Mounted parcel-only groups cannot opt in. Selected roots and required companions are protected. No reconstruction flag or other fields accepted except optional directOnly, a boolean defaulting false. directOnly:true prohibits recovery and cannot be combined with allowClearance:true.

## Review and authority

The detached frozen summary contains baseRevision, canonical intent, strategy, exact affected-record effects, work, allowClearance and requiresConsent. It additionally contains an opaque reviewId; no private render plan, host reference, mutable project or private host review is exposed. One shared recovery treasury; no per-root budget refill. All effects undergo independent verification and exact consent; Apply cold-reconstructs the reviewed strategy, validates bytes and commits atomically. An accepted group transaction produces one undo entry and one worldChanged notice. A preview alone publishes no worldChanged notice. Requests while a pointer gesture is active refuse.

## Modularity and compatibility

Integrations should feature-detect capabilities rather than infer support from app version. Existing world.read, edit.requestReview, road/junction lifecycle, road split and events.worldChanged remain supported. Use the public facade, not internal candidate builders or canvas state. Internal recovery and verification modules are deliberately not a public ABI. Executable extension loading, arbitrary mutation, external network access, group rotation, reconstruction and older-schema migration remain outside this capability. This document describes the candidate until exact-head qualification.

## Public commitment lifecycle (0.5.0 candidate)

- Feature-detect edit.applyReviewed, edit.cancelReview and edit.history.
- edit.apply(reviewId, approvedIds) accepts the exact ordered record IDs from review.effects, including retire/create effects. No implicit approval or partial commit; malformed consent rejects before dispatch. The handle is single-use on dispatch, tied to the current private review and accepted base; a newer review, cancellation, world replacement, UI commit or history traversal invalidates it. An unknown/stale handle cannot cancel a newer review. No recovery rediscovery at Apply.
- edit.cancel(reviewId) cancels only the corresponding current review, without history or world change. edit.history() returns frozen counts and limits. edit.undo() / edit.redo() use the existing atomic host replay, invalidating pending reviews and publishing one notice only on success.
- Successful Apply returns a detached frozen receipt with reason, baseRevision, revision, worldId, exact effects, history and measured Review/Apply work. History operations return revision/history receipts. Errors throw; no success receipt on refusal. Existing descriptive errors remain; structured engine diagnostics are scheduled for RE-8.
- These calls intentionally grant trusted scripts running in the Mappo page authority to request and approve changes, including explicitly opted-in eligible clearance. They do not sandbox untrusted scripts; loading third-party executable mods is not authorized. No direct mutation, policy escalation, raw host access or new recovery permission. Do not invoke untrusted code in the page.
- Tournament API preparation continues with world setup/reset and direct-only comparison selection, after this commitment batch qualifies. No tournament launched in F4A.

## API-only tournament readiness (0.6.0 candidate)

- world.generate({preset,seed,name,replace:true}) requires explicit replacement permission, creates a fresh deterministic seeded city with new identity/session and clears history/reviews. world.reset({replace:true}) regenerates the most recent successful API generation spec with fresh identities; callers must reacquire object IDs. Both return detached receipts and emit generate notices. Invalid inputs refuse without replacing the accepted world.
- edit.preview group-translate supports directOnly:true for unassisted baseline, default false for preservation; allowClearance:true enables full eligible recovery. Parcel-only groups use identical preservation/full semantics because clearance is unavailable. Direct-only uses the same bounded coordinator lease and independently verified direct plan, never alternative discovery. Mounted Coordinate recovery automatically checkbox now controls direct-only group previews; default remains recovery on.
- Review summaries expose actual strategy attempts and work. edit.lastAttempt() returns the last dispatched Review/Apply outcome with stage, baseRevision, success, actual meter snapshot (or null if no new host meter), and bounded descriptive refusal message when available. Malformed requests rejected before dispatch do not replace that evidence. This is not the RE-8 error taxonomy. Generation/reset clear attempt evidence. Successful Apply receipts retain both measured host shares.
- All tournament generation, reads, previews, explicit effect consent, Apply, undo/redo and resets must use the public facade. Independent external result assertions may read public snapshots; no direct coordinator submissions or simulated UI input in tournament cases.
