# Royal Waters RW-03 — The King's Crossings

Owner cleared the next approved gate after RW-02: editable road/pedestrian bridges and explicit atomic crossing construction. Branch `feature/new-world-native-foundation`, draft PR165. Before implementation/push, independently verified open draft PR/head `3f3e2857dbe57995c8d0a325ed9c2f9ac9eaa651` and exact-head successful Fast Change Checks47983504114, Security Sentinel47983504159 and qualification routing47983504102. The last is focused routing evidence, not fresh full-campaign qualification. Prior RW-02 browser/Node correction history remains in its checkpoint.

## Visible changes

Bridges now render above water and carriers, with a Bridge selection filter and independent visibility layer. The Bridges panel supports explicit road or pedestrian crossings, numeric metre stations/name/deck width, endpoint dragging and movement along the carrier. New road construction has two explicit dry approaches; pedestrian construction supports a bounded route. Plain road drawing never guesses a bridge. An explicit option combines ordinary road drawing with declared span dimensions.

Load an existing carrier/bridge to populate the inspector controls. Water drawing can explicitly create a declared bridge or adjust the selected bridge in the same Review/Apply. One combined crossing creates one Undo entry. Deleting a selected bridge uses the same reviewed retirement path, refusing a stranded wet carrier. Whole-world Generate/reset retains its existing explicit replacement semantics.

Blue ghosts remain unvalidated. Wet abutments, insufficient deck width, wet junctions and unrelated infrastructure conflicts refuse with implicated records. No silent demolition, access changes, automatic bridging, station scaling or clamp. The bridge editor preserves complete carrier-relative station records and bridge identity. Original road geometry/topology, carrier permissions and hard locks remain mandatory.

## Trusted construction and laws

`bridgeSpan` uses ordered `carrierIntervals` and bounded `{name,deckWidth}` payload. Metre stations use the existing road split-point representability adapter; reversed intervals are explicit. Supported chains have distinct carriers and actual dry shared road junctions. Mixed road/path chains and branch joins remain unsupported, rather than inferred from coincident coordinates. Decks use swept discs with round caps/joins, full dry end caps and explicit physical width. Buildings and unrelated roads/access paths are protected by exact footprint/corridor checks; a broader deck does not borrow its carrier's narrower envelope.

Bridge commands use the original land Review/consent/independent-delta/replay/history slots. Dedicated trusted detached stages construct the road or water root; these are never accepted worlds or public validation-waiver commands. No intermediate unbridged wet revision is adopted. Construction reserves addresses from the same allocator, adds all declared spans, then validates the complete resulting city. The verifier reconstructs from the actual accepted base, compares all world records/metadata/relationships/policies/allocation/effects and independently validates the actual supplied final city. Apply repeats the reviewed work with the existing incoming meter; no solver or per-span budget reset.

Physical bridge validation also runs in dry worlds with no water. Optimized local geometry guardians fall back when either water or bridges exist. Ordinary carrier reshape retains metre stations and derives new endpoints; invalid length, width or coverage refuses. Split/merge/weld remapping and compound retirement recovery remain RW-04. Cumulative actual2K water acceptance and per-interaction latency measurements remain RW-05; small fixtures here earn no 2K or universal latency credit.

## API and offline format

API0.46 adds `edit.bridges`, `edit.atomicCrossings` and five canonical commands: `bridge-create`, `bridge-reshape`, `bridge-retire`, `crossing-create`, `water-crossing`. Versioned manifest/reference/tutorials describe the exact records and supported limits. Previous version directories remain unchanged; executable canonical admission retains every original request and adds the five new variants.

Format1 remains plain Schema12. Format2 water-only requires `["mappo.waters/1"]`; any bridge, even a dry bridge, additionally requires `"mappo.bridges/1"`. Unsupported domains refuse before adoption. Save and history derive domains from the verified target. No old-save migration, silent downgrade or separate water/bridge save file. Historical seals remain unchanged; the preceding RW-02 standalone is reconstructed independently from exact Git history. The new seal binds the candidate build separately.

## Local evidence and remaining qualification

- 204 passing focused API/editor regression checks across six files, before the final two dedicated bridge cases were added.
- Final water/bridge suite:24 passing cases, including the original17 retained cases and seven new active-F/contract cases. Covers road and pedestrian transactions, atomic water construction, consent/history/offline domains, carrier reshape with retained stations, protections, invalid geometry, complete-delta forgery and receipt substitution.
- 23 passing scheduling/routing controls; existing measured timing rows retained and the water suite's estimated count/proposal refreshed.
- Exact/frozen standalone and aggregate controls pass. Frozen RW-02 build remains SHA256 `2e5c8555568880478677ef29003f5642440191d4fdeecb3d05a878b3fdcebea9`.
- Actual Chromium and Firefox: retained RW-02 journey still passes five cumulative Applies per engine. New RW-03 journey passes eight cumulative Applies per engine: water drawing, atomic road+bridge, atomic pedestrian+bridge, width, browser-delivered abutment drag, movement, end edit, and water+existing-bridge adjustment. Also checks wet refusal, Cancel, exact Undo/Redo and downloaded offline Save/Open without resetting between these actions.
- Actual pointer coordinates are captured in document capture phase before the editor's stopping handlers. Fresh camera frames come from mounted Save serialization. Exact station assertions use delivered coordinates, not requested Playwright coordinates.

Both bridge receipts are required alongside both existing water receipts in the current Law workers and exact same-source/run/attempt aggregate. No previous receipt is removed. All sixteen Node shards, thirteen browser workers/max-parallel13, timeouts and runtime caps stay unchanged. No full marker or manual full request; sensitive runtime/admission changes retain automatic escalation. Push without waiting for hosted CI. Exact-head hosted results remain pending and are required before broad qualification credit.

Schema12, maintained F, rectangle contender, historical renderer and frozen hashes, offline single HTML, Review2M, Apply4M, preparation6M, search/reserve, history32/16MiB, archive20MiB, entities9216 and relations10240 are unchanged. No merge, release, deployment, main/archive changes, history rewriting or Grand.
