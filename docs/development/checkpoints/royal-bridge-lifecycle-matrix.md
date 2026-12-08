# Royal Bridge Lifecycle Matrix — completed local qualification

Owner authorization: build the systematic lifecycle matrix and fix reproduced defects; preserve every existing test and limit; push without waiting for CI. Implementation base: `ebff0b5dbbcf5aa4b5f427cad42414e434cc10e6`. Hosted qualification is pending for this candidate, not inherited from the green parent.

## What changes for the player

Continuous bridges survive supported road split/merge/weld edits without a second remap trying to resolve retired carriers. New or changed exact terminal anchors remain valid through browser Save/Open and subsequent edits. Moving carriers or water repeatedly into and out of wet coverage continues to create and retire automatic spans; continuing customized spans retain their identity and payload. No new tool, schema, API method or user workflow is introduced.

The first defect was shared lifecycle logic: an explicit guarded topology remap was followed by generic terminal normalization against retired source carriers. Only bridge IDs actually remapped by that same invocation skip this second interpretation. Source/destination guards, automatic completion and independent final-city admission still run.

The second defect was exact terminal representation. Validation now recognizes the canonical segment-length sum alongside the two existing exact sums. Newly written or changed terminal anchors use a deterministic direct-square-root sum for browser portability. Unchanged anchors and interior metre stations retain their exact values. Automatic coverage reads these exact endpoint witnesses consistently. There is no tolerance band, clamping or percentage scaling.

## Evidence

| Witness | Local result |
| --- | --- |
| Node lifecycle scenarios | 224/224; 672 accepted edits; 80 expected refusals |
| Frozen parent topology cohort | 8/24 passed; 16 reproduced merge/weld failures |
| Corrected topology cohort | 24/24 passed |
| Chromium visible matrix | 60 scenes; 176 accepted edits; 22 expected refusals |
| Firefox visible matrix | 60 scenes; 176 accepted edits; 22 expected refusals |
| Focused Node regression | 109/109: 14 new registrations plus all 95 existing Waters tests |
| Frozen build and gate controls | 4/4 |
| Retained browser journeys | Water Usability, Waters Lifecycle and Group Bridge passed in both browsers |
| Retained admitted 2K Waterfront | Both browsers passed; Chromium 112,540 ms, Firefox 104,694 ms |

The full Node cross product has 24 road fixtures: one/two/three carriers, forward/reverse interval direction, 0/37-degree orientation, and 4/8 m widths. Rotated fixtures use distant fractional coordinates. Eight corresponding free-path variants exercise interior bends and protected companions. Scenarios cover carrier/water cycles, terminal length changes, shared junction movement, split/merge/create/weld, overlapping water, locks and undersized decks. Matrix input and per-family work measurements are in [results](../metrics/royal-bridge-lifecycle-results.json).

Browser coverage selects representative correlated direction/angle/width cases for each carrier count; it is not the full 24-fixture cross product. Its 60 scenes include actual mounted numeric fields, buttons, mouse selection, Shift group selection and path-point editing. Fixture import is setup, not a player action. Each scenario accumulates edits without resetting; all accepted history is undone/redone before actual downloaded Save/Open. Node API actions are not counted as visible gestures.

Review immutability, Cancel/re-review, unique dependent effects, exact history, independent archive admission and separate-host reopening are checked. Logical Undo comparison excludes consumed allocation counters only; final Redo and canonical reopened projects are exact. Unrelated authored dry bridge, decoration and relationships are preserved. Merge can retire the original carrier according to its existing identity policy; unrelated carriers and expected topology counts remain checked.

Browser receipts bind ordered scenes, step counts, recovery, work limits, input/build/source/run/attempt/engine identities; missing or forged evidence refuses. New evidence is appended to the existing current-law workers and required by the exact same-run aggregate. All prior producers remain. Existing wet T/X junction witnesses remain; this matrix is not an exhaustive branching-network proof.

Chromium and Firefox matrix harness durations were 85,608 and 124,010 ms. These and 2K durations include harness overhead and are not input latency, engine latency or frame-rate measurements. A Firefox 2K attempt was interrupted by a blocked background-update request; a fresh run with browser background updates disabled passed unchanged editing assertions. No sandbox change was used.

## Reproduction and boundary

```bash
npm run build
node scripts/development/royal-bridge-lifecycle-matrix.mjs
node --test tests/native-bridge-lifecycle-matrix.test.js tests/native-waters.test.js
node scripts/development/royal-bridge-matrix-browser.mjs chromium
node scripts/development/royal-bridge-matrix-browser.mjs firefox
```

Completed campaign qualification uses `[native-batch]`. Existing 16 Node shards, 13 browser lanes, browser max-parallel 13 and ten-minute browser timeouts remain unchanged. The new Node file has an explicit conservative local timing estimate; existing measurements are preserved and the balanced proposal is regenerated. No hosted result is claimed until independently observed. No Grand, merge, release, deployment, main/archive change or history rewriting.

F remains the sole maintained engine, Schema 12/API 0.48.0/application 0.4.0-dev, with the offline single HTML distribution. Review 2M, Apply/replay 4M, preparation 6M, search 1.4M plus 600k reserve, history 32 entries/16 MiB, archive 20 MiB, entities 9,216 and relations 10,240 remain unchanged. Historical seals and rectangle contender remain intact. Known unsupported network-wide repairs retain truthful refusals; passing this bounded matrix does not establish every possible water/road configuration.
