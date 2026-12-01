# Open Kingdom — Native group translation API 0.4.0

Development capability for Mappo 0.4.0-dev, Schema 12. API version is separate from application and save schema versions. This is a local request-only integration surface, not an executable mod loader or permission escalation mechanism.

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

The call creates a visible review, not an accepted edit. The user must inspect affected records and commit through E or Apply. Cancel discards the review. No API Apply exists. Read APIs and events remain unchanged.

## Request contract

- operation: group-translate; targetIds: at least two unique existing supported root IDs; parcels, buildings, straight roads and junctions. Unknown, duplicate or unsupported roots reject the entire request. Canonical ordering is independent of selection order.
- dx and dy: finite metres, each within ±100, not both zero. No rotation, resize or inferred parcel ownership movement.
- allowClearance: optional boolean, defaults false; allows bounded eligible footprint-obstruction retirement only after preservation strategies refuse. Mounted parcel-only groups cannot opt in. Selected roots and required companions are protected. No reconstruction flag or other fields accepted.

## Review and authority

The detached frozen summary contains baseRevision, canonical intent, strategy, exact affected-record effects, work, allowClearance and requiresConsent. It contains no private render plan, host reference, mutable project or commitment token. One shared recovery treasury; no per-root budget refill. All effects undergo independent verification and exact consent; Apply cold-reconstructs the reviewed strategy, validates bytes and commits atomically. An accepted group transaction produces one undo entry and one worldChanged notice. A preview alone publishes no worldChanged notice. Requests while a pointer gesture is active refuse.

## Modularity and compatibility

Integrations should feature-detect capabilities rather than infer support from app version. Existing world.read, edit.requestReview, road/junction lifecycle, road split and events.worldChanged remain supported. Use the public facade, not internal candidate builders or canvas state. Internal recovery and verification modules are deliberately not a public ABI. Executable extension loading, arbitrary mutation, external network access, group rotation, reconstruction and older-schema migration remain outside this capability. This document describes the candidate until exact-head qualification.
