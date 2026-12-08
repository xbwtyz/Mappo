# Royal Waters RW-01 — staged laws and portable admission foundation

Owner authorized RW-01 only on 2026-12-07 Pacific, after approving the revised Royal Waters contract. Baseline e91c238faf05071e8c3a172b794b4e2d4656cea2, branch feature/new-world-native-foundation, draft PR165. This batch implements the detached data/geometry foundation. RW-02 editor authoring, RW-03 crossing transactions and RW-04 host/adoption/history integration are not active.

## Boundary

`src/native/waters/` imports the maintained F validators. It is not a competing engine, accepted-world publisher, solver, or alternate host. Existing native readers and the playable standalone remain unchanged and continue refusing format2 before adoption. A foundation receipt says `validationOnly:true`; it cannot authorize Apply or bypass permissions. No public API capability is advertised yet. No water toolbar, accepted water import or bridge editing is claimed.

## Exact staged records

| Record | Geometry | Payload |
| --- | --- | --- |
| waterBody | Existing `{kind:"area",z:0,polygons:[{outer,holes}]}` | `{waterKind:"river"|"lake"|"ocean",name}` |
| bridgeSpan | `{kind:"carrierIntervals",intervals:[{carrierId,fromDistance,toDistance}]}` | `{name,deckWidth}` |

Both retain existing `id`, `origin`, allocation and policy envelopes, count within the shared 9,216 entities, and use existing geometry/path bounds. Names are nonblank Unicode strings up to256 characters. Width is positive, at least the existing0.01m geometry floor and at most the existing coordinate bound. Stations are finite nonnegative metres measured from the current carrier start; reversed intervals are supported and equal stations refuse. Stations must lie within the actual carrier length. No automatic scaling/clamping when a carrier changes length.

The first chain validator supports road-to-road intervals joined at an explicit shared, dry junction. A standalone pedestrian/access-path span is supported. Mixed road/path multi-carrier chains require a precise provider-port continuity adapter before activation; geometric coincidence alone refuses. Typed administrative relations involving water/bridge records also remain unsupported in this staging slice, while direct rules and locks on their identities survive validation. These are explicit integration debts, not silently granted permissions.

## Geometry

The river construction helper accepts a polyline and width, returns a validated area polygon only, and retains no competing authoritative centreline. It uses flat end caps and miter joins; a bend consuming more than an adjacent segment refuses with guidance to widen the bend or reduce width. Reversals, self-intersections, invalid output and existing path/vertex/coordinate-bound exhaustion refuse. Two bank vertices per route point must fit the existing128-vertex ring cap. This is the construction foundation; visible drawing belongs to RW-02.

Road/path and bridge deck footprints use swept discs with round caps/joins, consistent with the existing physical road-corridor model. Dry abutments and supported chain joins require their complete round cap to be dry at deck width. This geometric cap is not an added numerical setback. Existing exact binary64/dyadic predicates distinguish positive-area overlap from boundary tangency; no new epsilon weakens topology. Water bodies remain independent even when overlapping; a hole in one does not erase another body's wet area.

The read-only physical pass checks building overlap, junction footprints, full-width unbridged corridor gaps, deck width and building obstruction, carrier identity/stations, dry abutments and chain continuity. It is not a complete future authority/transition/deck-versus-infrastructure verifier. Carrier lifecycle remapping, explicit effects/consent, protected infrastructure transitions and atomic crossing construction must be integrated and independently verified in RW-03/04 before accepted editing is enabled.

## Shared portable foundation

Format2 retains `format:"mappo-project"` and Schema12, adding `requiredDomains:["mappo.waters/1"]` to the existing envelope. Unsupported, missing or duplicate required domains refuse. It needs no Assets definitions, packs or UI. Optional extension metadata is not yet admitted.

The staged scanner preserves native strict UTF8, escaped duplicate-key rejection, dangerous-key rejection, finite numbers with negative-zero rejection, Unicode validation and existing byte/depth/token/value caps. Object input is copied through descriptors without invoking getters; hidden fields, symbols, sparse arrays, cycles and nonplain objects refuse. Writer sizes and copy work are charged before unbounded output can accumulate. Format1 Schema12 reading delegates to the existing native reader; no old-schema migration or lossy downgrade.

For original-law verification, a private projection represents new records as nonphysical conceptual regions while retaining IDs, allocation, policies and every original record. Unsupported relations to projected new identities are rejected first. The ordinary complete F structure, geometry, relationship and envelope validators then run in a fresh indexed admission scope on the same meter, followed by the new physical water laws on the actual records. The projection is never returned, persisted or adopted. No prior receipt or caller-supplied proof is trusted. RW-02/04 must consolidate the staging scanner/adapter with the active admission path rather than maintain two competing accepted-world grammars.

## Evidence and remaining acceptance

Fourteen focused water tests cover all water kinds, holes/overlaps, shoreline contact, full-width and cap/bend analytical controls, pedestrian and road spans, dry shared-junction chains, malformed references, dry anchors, shortening without clamp, corruption/accessor/budget rejection, old-reader refusal and accepted-host immutability. A real connected fixture with2,048 buildings,8,192 entities including one authored lake and8,448 relationships passes fresh staged admission at4,806,933 of6,000,000 work units. This is one read-only admission sample, not a browser-edit latency measurement or a completed cumulative water session.

The existing standalone remains SHA256 `d5ad48f7db4be38825ab3924858fb433d045b7d32a3e19e43895ac9b588aed7c`,1,192,964 bytes. Existing archived laws, frozen hashes, active F, Schema12, all tests, budgets and timeouts are preserved. New tests are explicitly registered, their scheduling weight is labeled an estimate, and the reproducible scheduling proposal is regenerated.

Use existing push routing without an added full marker or manual workflow request. Admission/inventory changes may trigger the existing automatic sensitive escalation. Hosted qualification remains pending until exact-head evidence is retrieved; do not wait for hosted CI or claim RW-02–05 completion.
