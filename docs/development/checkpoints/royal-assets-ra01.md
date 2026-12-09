# RA-01 — The Royal Collection

Owner approved refreshing the contract and implementing capture, naming and stamping, with city Save/Open and Undo/Redo included. Additional owner requirement: a right-side panel showing all stored stamps visually. RA-02 detach/customization/management and RA-03 standalone exchange remain later batches. No image importer, generic extension metadata, release or deployment is included.

## Verified baseline

Draft PR165 remains on `feature/new-world-native-foundation`, parent `ec9668722844d146d1c23c6c78c955cd7fb60127`. Independently verified complete success for [Native Qualification48189165393](https://github.com/xbwtyz/Mappo/actions/runs/48189165393), Fast48189165412 and Sentinel48189165443. Preview48189165377 skipped; it is not acceptance evidence. Parent standalone remains frozen at SHA256 `ca8148fe7278282d2370f30223f5b9e506ee439ad6e06049554bdb022f23d053`.

## Player-visible changes

| Before | RA-01 |
| --- | --- |
| Reuse geometry through the current clipboard | Capture a supported decorative building as a named, persistent stamp |
| No saved visual collection | Open **Stamps** for a right-side panel with named SVG footprint thumbnails, holes and multipart pieces |
| Placement tied to the transient clipboard | Choose a stored thumbnail, set its angle and click the map to review a new instance |
| No reusable definition graph in the city | Definitions and attached copies survive city Save/Open and exact Undo/Redo |

Capture preserves the source building and all its relationships/policies. A definition has its own identity and name, identity local pose, validated polygons and height. Definitions consume the unchanged entity allowance but are absent from spatial occupancy, map bounds, hit testing and map rendering. Each placement has an independent building identity and pose with concrete authoritative geometry and a definition reference. The position uses the captured local origin. A continuing attached instance must match the definition polygons and height exactly; move and rotate remain ordinary edits, while shape changes refuse explicitly until RA-02 detach exists. No propagation or silent detach.

API0.49.0 adds `world.getAssetDefinitions` and strict `asset-capture` / `asset-instantiate` reviewed requests. The versioned manifest, reference and handbook cover all retained APIs plus these additions. Existing tests retain their scenarios/assertions, with live API version and manifest paths advanced, and canonical request inventory extended for the new operations. Historical0.48 documentation and runtime seals remain unchanged.

The already-shipped format2 foundation is reused with required domain `mappo.assets/1`. It can appear alone or after the existing Waters domains; prior water/bridge domain ordering and prerequisites remain. Unsupported/missing required domains, malformed geometry, duplicate identities, wrong-kind/missing references and materialization disagreement reject atomically. Format1 cannot carry assets. Schema12 remains unchanged, with no older-schema migration, external resource or executable content.

## Local evidence

| Witness | Result |
| --- | --- |
| New Collection Node tests | 12/12 |
| Retained focused API, editor, road, territory and Waters tests | 275/275 |
| Chromium actual mounted Collection journey | Passed: 2 captures, 3 placements, canceled capture/placement, all history, panel reopen and downloaded Save/Open |
| Firefox actual mounted Collection journey | Same journey passed |
| Admitted large-city Node lifecycle | 2,048 existing buildings + 1 decorative source; capture, placement, exact Undo/Redo and fresh full archive admission passed |
| Capacity accounting | 9,216 definitions fit the existing structural inventory; a 9,217th refuses |

The mounted journeys use actual controls, real map clicks, exact snapshots and independent admission after each accepted edit. Fixture setup is not a player action. No city reset occurs between the successive captures and placements. Two definitions deliberately capture the same source under distinct names/IDs, proving all stored records appear separately; three instances share the first definition. Courtyard holes and separate footprint pieces are asserted in both materialized geometry and the thumbnail path. Browser receipt validation rejects missing/duplicate steps, foreign build identity, false recovery, network access and exceeded work. Measurements in the [results](../metrics/royal-assets-ra01-results.json) are whole harness durations, not user-facing latency claims.

The initial large-city implementation exceeded Review work because its independent verifier reconstructed and revalidated an entire expected city. The corrected verifier independently reconstructs the new record, verifies reservation and the exact complete delta while preserving every old record, then validates the actual final city under the same original laws. No limit or law is weakened. Fresh independent large-city admission uses the existing exact-law geometry index/relationship-grid mode used by the retained 2K producers, without candidate-owned receipts.

All prior browser producers remain. Collection evidence is appended to current-law Chromium/Firefox and required by the same-run aggregate. All Node tests remain registered, including the new file with a conservative local scheduling estimate. Completed RA-01 uses `[native-batch]`; all existing shard counts, parallelism, timeouts and limits remain unchanged. Hosted exact-head qualification is pending and will not be awaited. No Grand or retirement.

## Reproduce

```bash
npm run build
node --test tests/native-assets.test.js
node scripts/development/royal-assets-browser.mjs chromium
node scripts/development/royal-assets-browser.mjs firefox
```

F remains the sole maintained engine with 44 modules; rectangle contender, rollback and all historical controls remain. Review2M, Apply/replay4M, preparation6M, search1.4M plus600k reserve, history32 entries/16MiB, archive20MiB, entities9,216 and relations10,240 remain unchanged. Offline single-file HTML remains the distribution. No main/archive change, merge, release, publication, deployment or history rewriting.
