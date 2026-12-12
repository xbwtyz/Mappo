# RS-05 · Warped stamps and exclusions

Owner approval on draft [PR #165](https://github.com/Onyxiadust/Mappo/pull/165) covers R1 and Q05/Q06/Q10. [RS-04](https://github.com/Onyxiadust/Mappo/actions/runs/48931457259) passed 33/33 at b6be52921be7621a9bf658bb54d2815f39ea8609. Baseline HTML SHA-256 553b19d1d99b292fd9c7ad32475f5f344d441c31d102118643c342c66bc285c8. Keep Schema 12, budgets, offline distribution, camera orientation and the existing qualification schedule. Royal Express remains paused.

## Compatibility decision before activation

The audit fixture reproduced on that commit. Chromium 141.0.7390.37 and Firefox 153.0 both changed opaque white at (256,56) to transparent at (256,496). The same point lies 10 m above forest-west:42:-3:0. A new half-metre exclusion at (−60.4,28.359) left that stamp in place after Apply and reopen.

The image frame maps (u,v) to (12u, 2.5 + 12v). The four source controls map to a rectangle from (−3,0) to (3,6). Their common translation in the normalized frame is +0.25 on V. The full image corners therefore land at (±6,−0.5) and (±6,11.5). Maximum distance is √168.25 ≈ 12.971122 m. The legacy reflection instead gives √78.25 ≈ 8.845903 m. Rotation preserves distance, scale multiplies it, and the camera reverses world Y just once.

A trial substituting the forward projection globally would have removed eight of twelve stamps from each preserved grove through stricter paint containment, obstacle clearance and spacing. Under the common prefix forest-west:42: the removed cells were -3:0, -1:0, 0:-2, 1:-2, 1:3, 2:-2, 3:2 and 4:-2. The survivors were -2:1, -1:2, 2:0 and 3:3. No new IDs appeared. The original first stamp already failed paint containment in that trial, so a separate fresh exclusion must target a surviving stamp.

The owner chose corrected placement for new sources only. Retain grid-jitter-1 for existing sources, including edits. New sources use grid-jitter-2. Correct visibility for both. A prior build can reject a city containing a new source. Save a separate copy before sharing with older builds. To roll back the application revert this batch as a unit. Preserve any newer files for a compatible reader. Never relabel a source to force old code to open it.

## What changed

The forward image-frame projection is shared by mesh screen bounds and stamp distance calculations. Footprint vertices and the projected mesh bound the stamp about its pivot. A circle safely includes clipped and translucent images and can leave extra clearance around transparent borders. Offscreen stamps are still culled. Inspection on the canvas uses visible extent. The API reports the placement radius used by the source.

An existing source keeps its placement algorithm. The editor labels it and refuses in-place version changes. New keys, including empty sources made from presets and themes, use the new rules. Both Review and Apply determine the version against the accepted document. An illustrated building in a mixed city gets a shared search area and a separate clearance test for each version. The [API notes](../../api/0.72.0/reference.md) explain the unchanged settings-only sampler and the saved source field.

## Evidence

The commit introducing the [build record](../metrics/royal-stewardship-rs05-candidate.json) is the candidate. The offline HTML is 2,140,829 bytes, SHA-256 `fcd47b839c2499ef5b7d456758196b4200dcf03685a97d1aecc4ce309b601053`. The previous preview and renderer comparison remain pinned. [Hosted results](https://github.com/Onyxiadust/Mappo/pull/165/checks) are pending at publication.

- **Q05** · Retained the [original](../../../tests/fixtures/royal-stewardship/rs05-original.json) and [masked](../../../tests/fixtures/royal-stewardship/rs05-masked.json) archives saved by the baseline host. Both replayed byte for byte with a fixed clock. The 12 complete derived rows retained SHA-256 `44cc413abd9d24aaffaf6c01ea270f8e07e7a3d8ee50f56db66415eccfd723c5`. A rename, one explicit suppression, adding a new source, Undo, Redo and reopening kept every unaffected old row. Both browsers exchanged actual old and new downloads in both directions, comparing all fields except save time and all derived rows.
- **Q06** · Both 512 × 512 samples at zoom 20 were RGBA (255,255,255,255) in both browsers. Middle-button panning in the standalone HTML left the point white when the pivot was 9.20 m and 9.225 m beyond the edge in Chromium and Firefox respectively. The 90° sample was white with alpha 253 both centered and panned. Test that pair for equality because the rotated triangle edge has partial coverage. Scales 0.25 and 4, zoom 5–80, clipped imagery, transparent borders and a genuinely culled control passed. Unit tests include negative determinant, skew, extreme axes, singular rejection and the unwarped case.
- **Fresh exclusion** · Four stamps survived on the new source before masking. A 0.5 m exclusion 10 m north of forest-west:42:-2:1 removed that stamp. Every surviving circle cleared the exclusion. Undo returned all four original new-source rows. Redo, Save and Open kept the exact masked result. An independent 90° test moved the exclusion west. Existing sources intentionally retain their prior exclusion behavior even when edited.
- **Q10** · The [connected fixture](../../../scripts/development/royal-stewardship-rs05-city.mjs) combines 2,048 access-required buildings, six bridges, water, scoped material, painted ground, warped roof and 26 scattered instances. It used 8,248 entities, 8,448 relations, 8,278 combined records, 8,704 pixels, 4,465,092 bytes, 51,187 history bytes over two actions and 119,608 Review / 3,477,961 Apply units for scatter. Both engines selected roof `e:00000000000000000000000000000002:72` at (13,12) zoom 4, fitted the city, zoomed, downloaded and reopened the same city and adjusted workspace.

| Engine | Reload and Open, one sample | Fit zoom | Process-tree RSS in KiB before, open, save, replay |
|---|---:|---:|---|
| Chromium 141.0.7390.37 | 2,935 ms | 0.10738 | 539032, 731908, 799504, 745932 |
| Firefox 153.0 | 2,285 ms | 0.11161 | 1106408, 1224208, 1326916, 1363436 |

Process samples include browser overhead and can count shared memory more than once. These observations establish neither a leak nor a speed guarantee. The initial camera targeted the waterfront. Opening the controls also triggered an automatic fit. The final test starts on the roof and picks it directly. Pan samples use the live camera captured via Save, since the imported workspace still describes the initial view.

## Reproduction and retained controls

```sh
npm run build && npm run verify
node --test tests/native-imagery.test.js
node --test --test-name-pattern='^RS-05|^RCV-07 |^RCV-09B[34] ' tests/native-{palette,workbench}.test.js
node --test --test-name-pattern='^Royal Library: versioned manifest' tests/native-public-api.test.js
node --test --test-name-pattern='^Default F is the exact qualified candidate|^RP-10 renderer parity requires immutable reference|^(Push routing|Ordinary push routing|Completed batches|Completed campaigns|Swift Messenger scopes)' tests/native-{current-engine,palette-rp10,browser-tiers}.test.js
node scripts/development/royal-stewardship-rs03.mjs
node scripts/development/royal-stewardship-rs05.mjs
```

The four Node runs passed 60, 40, 1 and 7 tests with zero skips. Both desktop engines passed the RS-03 journeys, mounted RCV-07, RCV-09B3/B4 law groups and all 16 RP-10 renderer comparisons per engine at DPR 1 and 2. The RS-05 mounted trip and the additional real-drag check passed in both engines. Local Playwright used the installed Chromium executable. No hosted job or deadline changed.

For RS-12 keep the independently calculated corners and legacy vectors in [the palette tests](../../../tests/native-palette.test.js) and the [browser pixel and exchange checks](../../../scripts/development/royal-stewardship-rs05.mjs) through geometry extraction.

## Frozen reader qualification correction

[Run 48934990017](https://github.com/Onyxiadust/Mappo/actions/runs/48934990017) cleared the Node catalog checks. Both browser supplements timed out in SP09 waiting for API 0.69.0 to open a city containing new placement rules. BT09 had the same assumption for API 0.70.0. Both readers reported `Scatter: unsupported algorithm` on the corresponding new city.

The [reader checks](../../../scripts/development/royal-stewardship-rs05-readers.mjs) use real [preset](../../../tests/fixtures/royal-stewardship/rs05-preset-legacy.json) and [theme](../../../tests/fixtures/royal-stewardship/rs05-theme-legacy.json) exports from b6be529. To reproduce them, run the SP09 and BT09 supplement journeys at that commit and serialize each fixed-time `latest` archive with `JSON.stringify` immediately before opening it in the frozen reader. The checks pin the resulting bytes and compare the complete legacy and newly generated documents apart from the explicitly asserted source algorithms.

For each journey the current build must reopen and re-export the legacy document unchanged. The frozen build must open that export, refuse the standalone preset or theme, then reject the new city for the exact placement error. Both refusals must preserve the loaded archive, snapshot and history. Each browser receipt requires both the successful round trip and the intact refusal. The application, format versions, test schedule and deadlines are unchanged.
