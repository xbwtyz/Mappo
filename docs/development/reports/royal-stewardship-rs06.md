# RS-06 · Road contact and record limits

The owner approved G2/G4 under O5 on draft [PR #165](https://github.com/Onyxiadust/Mappo/pull/165), including a branch push and complete native qualification. [RS-05](https://github.com/Onyxiadust/Mappo/actions/runs/48936646230) passed 33/33 at f4946627fc2f852b4497b2357d1f77144040456a. The baseline HTML has SHA-256 fcd47b839c2499ef5b7d456758196b4200dcf03685a97d1aecc4ce309b601053.

Q07 covers moved and widened roads, shared junctions, split, exact contact, clearance, crossing, consent, Undo and reopening. Q11 covers independently valid counts on each side of the two limits and existing archive, history and artwork controls. The risks are extra work, misleading junction warnings and stale advice. Keep city admission, allocation, edit budgets, API 0.72.0, Schema 12, historical guides and CI deadlines unchanged. Roll back by reverting the batch as a unit and verifying the frozen RS-05 build. No migration is needed.

## Q07 · Review and widening

Use the [two-road fixture](../../../scripts/development/royal-stewardship-rs06-city.mjs). The IDs use the namespace of 32 lowercase b characters. Road #3 runs from (0,0) to (100,0). Road #6 runs from (0,10) to (100,10). Both are public, ordinary and 4 m wide. Move #6 by (0,−9) with clearance and reconstruction off. On the entry build the move succeeded without explaining the overlap. The candidate names both roads in Review. Only #4, #5 and #6 appear in consent. Apply, Undo, Redo, save and reopen retain the expected geometry. Select #6 in Road shape and enter 4.01 m. Both builds refuse with `GEOMETRIC_CONFLICT` on #6 and #3, preserving the city and history. The new explanation recommends more separation or keeping the width.

The advisory uses the verified proposal and the existing full-width contact validator, including junction degree and local polyline exceptions. It inspects roads affected directly or through their endpoints. At most one example is shown. It never writes to the document or public effects. The optional lookup uses the remaining Review allowance up to 100,000 units, without replenishment. If it stops early, Review explicitly reports an incomplete check. A permitted edit stays available.

| Case | Current contact warning | Observed result on both builds |
| --- | --- | --- |
| 5 m apart | None | Move and widening pass |
| 4 m plus 10⁻¹² m | None | Move passes. The additional width would reach the other road and is refused. |
| 4 m exactly and 4 m minus 10⁻¹² m | Touch or overlap | Move passes. Widening is refused. |
| 1 m apart | Touch or overlap | Move passes. Widening is refused. |
| Interior point (50,6), move by (0,−3) | Touch or overlap | Move passes. Widening is refused. |
| Same bend, move by (0,−7) | No accepted review | NO_VERIFIED_CANDIDATE with an intersection conflict |
| Split at 50 m, then widen the retained road | None | Split and widening pass at the shared junction |

Comparing the eight cases against a separate checkout of the entry build gave matching effects, decisions, refusal IDs and accepted projects, including Undo, Redo and reopen. The comparison normalized object key order only. The 1 m example increased Review from 879 to 924 units. The bend added 58 units and the split added 131. In the retained 2,048-building city, two individual searches among 767 roads used 29,466 and 29,524 units. Supplying all roads to the advisory alone reached the 100,000-unit cap. This stress input makes no claim about group edit admission.

## Q11 · Capacity

The current reference had 4,096 entities and 8,192 relations in its table and 4,608 entities in three other places. API 0.72.0 already published the correct numeric limits in its manifest. The tests compare all 19 numeric ceiling rows, replication and retirement examples, the current handbook and actual structural, image and visual constants. The handbook now uses the running API version. Historical guides remain untouched.

- Structural admission accepted 9,216 distinct junctions and refused 9,217 for entity count. Separately, 160 junctions with 64 distinct region memberships each passed structural and relationship validation. An additional link from junction 161 failed for relation count at 10,241. These are record tests. Neither assumes a maximum-size city can perform arbitrary edits.
- A valid archive padded with JSON whitespace to 20 MiB reopened. One more byte refused without replacing an edited city or its history. Retained checks also cover 32-entry history eviction, visual record accounting, image limits and invalid artwork packs.

## Reproduction and evidence

Run the following at the published SHA with the repository browser dependencies. [The candidate record](../metrics/royal-stewardship-rs06-candidate.json) pins the 2,144,442-byte HTML and paired renderer reference. The commit containing that record is the candidate. Confirm the exact source and CI conclusion on [PR #165](https://github.com/Onyxiadust/Mappo/pull/165). Local success alone does not qualify the push.

```sh
npm run build
npm run verify
node --test tests/native-{world-road-edit,world-road-rotation,world-crossroads,preview-diagnostics,public-api-roads}.test.js
node --test tests/native-imagery.test.js
node --test --test-name-pattern='^RS-06|^RCV-08D rule variant|^RCV-09A pack preparation|^RP-09 offline starter|^Royal Two Thousand: approved9216' tests/native-{palette,workbench,world-structure}.test.js
node --test --test-name-pattern='^Default F is the exact qualified candidate|^RP-10 renderer parity requires immutable reference|^RP-10 history boundary|^Royal Library: versioned manifest|^Open Kingdom: native archive import|^(Push routing|Ordinary push routing|Completed batches|Completed campaigns|Swift Messenger scopes)' tests/native-{current-engine,palette-rp10,public-api,browser-tiers}.test.js
node scripts/development/royal-stewardship-rs06.mjs
```

Local automated checks passed 111 road and diagnostic tests, 60 imagery tests, seven capacity and handbook tests and ten routing, contract and reference checks with no skips. A duplicate binding in the new rollback test was corrected and the frozen chain passed on rerun. Chromium 141.0.7390.37 and Firefox 153.0 passed the offline browser journey and 16 retained RP-10 rendering comparisons each at DPR 1 and 2. The local run used the installed Chromium executable.

## Nested test inventory correction

[The first qualification](https://github.com/Onyxiadust/Mappo/actions/runs/48939636201/job/150521295949) at c547c284fe5f65da05e549668d2e772e5eb040fa reported 61 tests, 61 passes, zero failures and zero skips inside shard 2. Its outer assertion still expected the 59 cases preceding the two RS-06 structure checks. Shard 12 passed separately, including the new road and boundary cases. The corrected outer check requires exactly 61 tests and 61 passes with zero failures or skips. Reproduce with `node --test tests/native-current-laws.test.js`. The correction changes only that assertion and this record. The application digest and the 31 worker assignments are unchanged.
