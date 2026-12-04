# Open Kingdom — Native group translation and commitment API 0.8.0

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

## Structured diagnostics (0.7.0 candidate)

Feature-detect `edit.structuredDiagnostics` and `Mappo.diagnosticVersion === 1`. `Mappo.diagnosticCodes` is a frozen code inventory. Existing API methods and consent semantics are unchanged.

```js
try {
  Mappo.edit.preview({operation:'translate',targetId,dx:1,dy:0});
} catch (error) {
  if (error.diagnostic?.version === 1) {
    const {code,category,message,affectedRecordIds,recoverability,work} = error.diagnostic;
    console.log(code,category,message,affectedRecordIds,recoverability,work);
    console.log(error.diagnosticCauses ?? []);
  } else {
    throw error; // unexpected failure is not a normal refusal
  }
}
```

Payload: version, code, category, message (maximum 1000 characters), affectedRecordIds (maximum 32 unique native addresses), recoverability, optional geometryRefs (validated whole-record references only) and work (spent/budget). The fifteen stable v1 codes are INVALID_INPUT, UNSUPPORTED_CAPABILITY, GEOMETRIC_CONFLICT, RELATIONSHIP_CONFLICT, AUTHORITY_RESTRICTION, RESOURCE_EXHAUSTED, STALE_REVIEW, CONSENT_REQUIRED, INTERNAL_VERIFICATION_DEFECT, CANDIDATE_UNSUPPORTED, CANDIDATE_UNAVAILABLE, MOVE_STATION_CONFLICT, MOVE_ALTERNATE_CONFLICT, OPTIONAL_RECONSTRUCTION_CAP, NO_VERIFIED_CANDIDATE. Recoverability describes evidence, never permission to bypass review. Actual resource faults and independent verification defects must not be treated as ordinary candidate refusals. Unexpected plain errors remain errors.

A terminal candidate failure can additionally carry a frozen `diagnosticCauses` array (up to 16 genuine strategy diagnostics); causes are individual rejected strategy evidence, not all necessary global blockers. `edit.lastAttempt()` includes diagnostic/diagnosticCauses for dispatched typed failures, plus the existing actual work snapshot; pre-dispatch rejection leaves that historical record unchanged. The thrown error is the evidence for the particular rejected request. Successful dispatch replaces attempt evidence; generation/reset clear it.

Mounted API reporting and editor host failures share one read-only diagnostic presentation. Before-dispatch errors do not invalidate an otherwise valid pending review or consume consent. Map highlights show accepted locations only, never inferred failed-destination geometry; the aggregate ID cap is enforced. Relationship records without drawable geometry are counted but not guessed. A reviewed retirement is distinct from an error and never implies automatic approval. Focus changes camera only. No executable mod loader or new mutation authority.

API 0.7.0 is additive; existing API 0.6.0 history above is retained. Candidate qualification is pending.


## Rotation API 0.8.0 candidate

Feature-detect `edit.rotate` and `edit.rotationClearance`. Rotation shares existing reviewed Apply, history, world snapshots and structured errors.

```js
const review = Mappo.edit.preview({
  operation: 'rotate', targetIds: [parcelId], angleDegrees: 90,
  allowClearance: false
});
Mappo.edit.apply(review.reviewId, review.effects.map(effect => effect.id));
```

`targetIds` contains one or more distinct supported parcel, building, road or junction IDs. A single junction requires a future custom pivot. Angles are finite degrees within ±360, normalized to [−180, 180). Zero/full-turn requests refuse. Positive angles turn counterclockwise in world coordinates. Pivot is the centre of selected accepted geometry bounds. Custom pivots are scheduled for RE-11. Optional `allowClearance` is strictly boolean and defaults false. Opt-in can retire eligible generated/reconstructed obstructions after preservation attempts fail, and exact retirement effects require explicit consent. Existing origin, authority, lock, dependency and computational limits apply.

Mounted numeric rotation uses the same host. The inspector has an angle input, separate clearance opt-in and Preview rotation button. The reviewed geometry appears on the map. Apply or E commits once. Editing the angle or clearance option, changing selection, canceling or history traversal invalidates the review. Quarter-turn building entrances are qualified in focused host tests. Oblique projected entrances can still refuse strict full-width corridor validation. Numeric and API rotation are introduced here. Pointer rotation handles follow RE-11.


## RE-9G — Mounted numeric rotation and public API 0.8.0

Owner continued “yesssss finally i can interact with ROTATION!. All green!” after F `7ff9b4b451f9a9b8d6c40b2532f854141554a5fa` qualified Fast Checks 46606769764 (18/18, 308 tests, 114 seconds), Native Preview 46606769734 (91 seconds) and Draft CI 46606779076. Artifact 15467030649.

The inspector adds an angle input, explicit rotation-clearance checkbox and Preview rotation button. Single and group selections use the same native rotation host, render the reviewed result, and commit via existing Apply/E with one history action. Input and selection changes invalidate reviews. Rotation commit keeps group selection and reports its own status. The clearance checkbox resets on selection changes. Capability eligibility is separate from the narrower straight-road group translation UI.

API 0.8.0 adds edit.rotate and edit.rotationClearance. Strict rotate requests normalize target IDs/angle before dispatch and preserve existing pending-review semantics for malformed input. Existing Apply, exact consent, diagnostics, events and history cover rotation. No pointer rotation gesture is introduced. Numeric input and public requests are the interaction entry points in G. Tests cover actual offline mounted single rotation, independently expected coordinates, E/undo/redo, API group rotation, stale angle-edited reviews and capability/error contracts. Tournament harness version expectation is maintained without launching a tournament. Qualify isolated Fast Checks Scout, Native Preview in both browsers and Draft CI. RE-9H follows with focused rotational qualification. Oblique entrance limitations remain explicit. Revert G to roll back.

## RE-9G1 — Fresh-city quarter-turn access correction

Owner reported a 90-degree building turn in a new city highlighting its access route and refusing with no verified preservation candidate. G source `b2f9eb1c45e707fd252a40d0d1e781edf83df187` had passed Fast Checks 46607598067 (18/18, 309 tests, 113 seconds), Native Preview 46607598060 (81 seconds) and Draft CI 46607607459, artifact 15465948833. Its mounted rotation tests exercised parcels and groups, and the building tests used a side-road fixture. This missed ordinary generated-building quarter turns.

The direction-aware access station kernel rejected entrances parallel to their provider road because their initial departure has zero approach toward that road. Admit a deterministic right-angle bend for this case. Derive the existing physical side from the entrance location and extend the first segment by twice the path radius plus one metre before turning perpendicularly toward the road. The full world validator remains authoritative for building, road, station, width and path clearance. Existing cardinal translation calls retain prior admission. No new work allowance, contact tolerance or authority exception.

Regression tests exercise ±90-degree first-building turns in fresh small, medium and large seed-42 cities, original-provider retention and exact history. The offline browser suite performs the owner's fresh default-city +90-degree interaction through numeric controls and E. The earlier side-road fixture now expects successful same-provider preservation. The alternate-road fixture turns the road clockwise to keep its original-side mismatch and exercise reassignment. The existing deliberate functional-building refusal uses 180 degrees. Qualification pending exact-head Fast Checks Scout, Native Preview and Draft CI. Other rotations may still refuse for actual obstruction or unsupported route geometry. Revert G1 to roll back.

### G1 corrective fixture follow-up

First G1 source `b4003695cff32b282466b39fc617fcfccdb0cc66` passed the new ordinary-building quarter-turn host regressions. Fast Checks 46608671991 identified an unintended test edit in the existing decorative-building success case, whose request had also changed to 180 degrees while its expected orientation stayed 90 degrees. Restore the success request to 90 degrees. Keep the deliberate functional-building refusal at 180 degrees. Application correction unchanged. Requalify the new exact head.

## RE-9G2 — Repeated and full-circle functional building rotation

Owner confirmed the failure occurred on another turn after the first success. Actual causes included endpoint projection mismatch, no same-provider station, and full-width entrance face disagreement. Owner explicitly required the full 360-degree orientation range. G1 qualified source `882a874dec75e6e1be6cc163d675038611e094b1` passed Fast Checks 46608952007 (18/18, 310 tests, 114 seconds), Native Preview 46608952231 (85 seconds), Draft CI 46608960344, artifact 15466953424.

Direct route endpoints now derive from the final named-port projection. Direction-aware route construction supports a bounded two-bend bypass using the actual consumer footprint bounds, road frame and path radius. Original provider and authority remain checked. A rotated consumer doorway is independently validated against its authoritative local footprint, named port and outward face normal. World endpoint equality remains exact. The first departure must match the projected normal within an explicit bound of 128 binary64 input-coordinate ulps. Only the validation witness is represented in the local frame. Stored footprints and paths remain unchanged by validation. Full-width local cap, consumer return collisions, all unrelated building/road collisions and road-station checks still apply. This numerical model is an explicit projection-witness extension replacing world-collinearity assumptions for rotated consumer entrances.

Focused regressions cover four successive quarter turns, every ten-degree heading, irregular repeated angles, exact port contact, independent world validation, history and a forged departure. Browser coverage performs four quarter turns and noncardinal turns through mounted controls in both engines. These sampled headings demonstrate the general construction and do not exhaust all real-number orientations or promise recovery through physical obstructions. Candidate paths remain bounded and can refuse when no verified route fits. Qualification pending exact-head Fast Checks Scout, Native Preview and Draft CI. Revert G2 to roll back.

## RE-9H — Focused public API rotational qualification

Owner continuation “lets continue, ,all green” after G2 `a4bfd67778ccde1ad6b922a2b79af56319921c88` passed Fast Checks 46610529322 (18/18, 313 tests, 121 seconds), Native Preview 46610529316 (92 seconds), Draft CI 46610536935. Playable artifact 15469000228. The subsequent documentation-only source a34c0f767a30da42107a41214f616b7c1d4e6155 records the owner-selected polygon front requirement for RE-11.

Freeze a focused 144-trial public API cohort. Worlds are small/42, medium/2026 and large/42. Selection types are two parcels, first building, last building, first building plus its service road, all roads and two junctions. Angles are 15°, 90°, −135° and 180°. Each browser executes all 72 combinations. All setup, requests, exact effect approval, Apply and history use the public facade. The existing offline Native Preview runs Firefox and Chromium. No new workflow or Grand tournament.

Accepted cases must preserve every ID and allocation, perform no lifecycle effects with clearance disabled, meet the requested world-coordinate rotation and building orientation around an independently calculated selection pivot, pass an external complete relationship validator on the public snapshot, and restore exact undo/redo contents. Check existing Review/Apply allowances. Refused cases must preserve the entire snapshot and empty history, provide typed attempt evidence and avoid internal defects, exhaustion or input/consent/stale errors. All parcel cases and the small/42 first-building 90° owner regression must qualify. Other safe refusals are measured outcomes. Existing separate authorization, protection, clearance, repeat-turn and malformed/stale-review tests continue to run. Archive complete per-case outcomes, genuine causes and observed time/work in rotation-qualification.json. Do not claim every physical rotation can succeed or treat a safe refusal as an engine defect.

Qualification pending. Inspect all outcomes and cross-browser agreement before closing RE-9. Application code is unchanged in H. Revert H to remove the diagnostic cohort while retaining preceding runtime work. Resizing RE-10 follows the qualified rotational milestone.

## RE-9H1 — Movement continuity after rotated access repair

Owner reported road rotation followed by repeated movement failures with the access error “only existing straight or one-bend exclusive route supported”. H source `b177cd2752668a2e9e9d5d05253fbdc620db0345` qualified Fast Checks 46612373954 (18/18, 313 tests, 122 seconds), Native Preview 46612373944 (144 API rotation trials, 133 seconds) and Draft CI 46612383794. Artifact 15469536372. Both browsers accepted 42/72 rotational trials and safely refused 30/72 with identical outcomes.

Root cause is operation composition. Rotation can create valid four-point, two-bend routes, while single, road and group translation paths and verifiers retained the older three-point/cardinal-only assumptions. Movement now accepts the bounded route family already produced by rotation. Expanded movement uses the shared direction-aware station/route kernel against the current accepted consumer pose and staged road geometry, deriving exact named-port entry and consumer bounds. Existing two/three-point cardinal callers retain their established kernel. Road repair routes with four points or oblique departures use the shared kernel and original authority checks. Road delta admission verifies preserved entrance, bounded point count and departure direction with the existing projection-roundoff model. Group delta admission reconstructs expanded routes from original binding plus actual final consumer/road geometry and actual reviewed station, without candidate builder or provider discovery. Full independent world validation, source/destination authority, cold replay, exact effects, budgets and atomic history remain operative.

Regressions compose road rotation with repeated building movement, road movement, junction movement, group movement, oblique building rotation and subsequent movement. Include route locks and undo/redo. Browser tests exercise the owner's sequence through numeric movement controls, E and public API operations, then independently validate resulting geometry. Qualification pending Fast Checks Scout, Native Preview and Draft CI. Revert H1 to roll back.

## RE-9H2 — Prefer simpler valid access routes

Owner screenshot shows buildings facing a slightly angled road with unnecessary two-corner access paths. H1 `4f6533e672a78aeac8cbd528da976cb5231627b3` qualified Fast Checks 46613737501 (18/18, 317 tests, 105 seconds), Native Preview 46613737504 (138 seconds), Draft CI 46613752915, artifact 15470040883. H1's movement fix is retained.

The bounds-based directional route constructor previously used a two-bend bypass even when a valid one-bend doorway-to-road connection existed. Before the bypass, construct the established one-bend candidate for entrances facing toward the road. A dedicated exclusive-route check reuses the full relationship validator's named-port, full-width consumer cap, return-path, physical road station, unrelated-building and unrelated-road predicates against the staged records. It is a local candidate check and grants no commit authority. Genuine local collision/relationship refusal falls through to the bounded bypass, while internal errors and resource exhaustion escape. Straight aligned routes retain their two-point representation. Full candidate/world validation and independent commit checks remain mandatory.

Tests assert three-point access after slight road rotation and building movement, two-point access after straight alignment returns, and four-point bypass retention when an entrance faces away. The movement-continuity fixture now deliberately turns its building away to preserve coverage of two-bend input routes. Browser continuity expects the simpler three-point route for the screenshot's ordinary facing placement. Requalify all current native checks and dual-browser rotation trials. This preference is bounded and does not claim global shortest-path optimality. Revert H2 to roll back.


### RE-9H2 corrective candidate — simplicity is a preference

Owner clarified that bends are acceptable; prefer the fewest necessary within the bounded eligible route family. H2 source `fb95fa71065df6c6e4743be10770b0ac3c314480` passed Native Preview 46615098914 and Draft CI 46615115728, but Fast Checks 46615099016 shard 5 failed at native-world-access-route-simplicity.test.js:16 (expected two points after inverse road rotation, actual three). Do not weaken that regression. Source inspection identifies exact vector equality as a plausible cause of unnecessary bends following floating-point inverse rotations. Before constructing a bend in the expanded directional kernel, try a straight ray when the existing road approach dot threshold admits consideration. Construct its endpoint along the actual entrance direction, project the station, and use the existing exclusive-route validator. Only genuine geometry/relationship refusal falls through; internal defects and exhaustion propagate. The existing full-world validation and independent commit gates remain unchanged. No new tolerance, rounding of accepted geometry, global optimality claim, provider priority change or budget increase. Preserve the one-bend and necessary two-bend regressions, assert initial straight route and exact undo/redo of the restored route. Exact-head qualification pending; the prior failure's root cause is not confirmed until the regression passes. Revert this corrective commit to roll back.
