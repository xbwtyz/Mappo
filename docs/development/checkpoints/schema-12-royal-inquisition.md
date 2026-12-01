# RE-8B1 — Royal Inquisition / boundary and lifecycle propagation

Owner continuation “all green” after RE-8A exact f6a3a014a22de1c4242f7e01d2ba4e5fa187cfcb qualified: [Fast Checks](https://github.com/xbwtyz/Mappo/actions/runs/46594669907) 18/18, [Native Preview](https://github.com/xbwtyz/Mappo/actions/runs/46594669914) and [Draft CI](https://github.com/xbwtyz/Mappo/actions/runs/46594677536) passed. Qualified artifact 15460533097. PR165 draft. No merge or publishing authority.

## Implementation
- Explicit typed errors at public facade and host-owned throw sites, plus group request/inventory and road/junction lifecycle sites. Retain original readable messages; no runtime parsing to assign codes. Known road conflict IDs come directly from checked records; no geometry inferred. Road independent delta assertions use internal-defect code.
- Existing API review/apply catch paths keep throwing the same error, add an immutable diagnostic to lastAttempt only when a genuine typed error exists, and keep legacy message and actual work evidence. Pre-dispatch validation/consent failures still throw without replacing the previous dispatched attempt; no semantics change. Plain/unconverted exceptions propagate unchanged, no fabricated diagnostic.
- API 0.6.0 stays during staged partial implementation; diagnostic payload version 1 is explicit. Document/advertise complete support in RE-8D after propagation is qualified.
- Focused tests cover typed input/unsupported/consent/stale failures, actual geometric evidence, atomicity and untyped failure identity.

## Remaining RE-8B
The coordinator and lower-level movement/access/clearance/geometry/relationship/authority/structure/reconstruction producers are intentionally not migrated here. Their existing pattern-based routing remains in effect. Audit explicit throw sites and catch distinctions, including optional reconstruction cap versus global resource exhaustion and independent verification defects; replace in a coherent next batch without changing strategy order or ceilings. Do not label all errors from a module as ordinary candidate refusals. No claim of complete API/editor diagnostic parity. No visual changes; RE-8C remains separate. Road Dominion paused.

## Qualification
Use exact-head native isolated Fast Checks with Scout, offline Native Preview and Draft CI. No Grand tournament or local duplicate CI. Frozen baseline, schema, authority, accepted-city and commit safeguards unchanged. Candidate evidence pending. Roll back the isolated batch by revert if necessary; preserve earlier evidence.
