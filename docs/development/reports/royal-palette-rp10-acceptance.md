# Royal Palette RP-10 acceptance record

Status: implementation and automated qualification complete; documentation closeout complete. Owner hands-on visual acceptance is not recorded. This record grants no Canvas implementation, merge, release or deployment authority.

Qualified source: `df437fd612e4b5e331d45034ef4a09bf359e6f08` on [draft PR #165](https://github.com/xbwtyz/Mappo/pull/165). Schema 12, API 0.62.0, Engine F, development version 0.4.0-dev. The standalone remains offline and self-contained.

## Verified hosted result

[Native Qualification 48600887892, attempt 1](https://github.com/xbwtyz/Mappo/actions/runs/48600887892): **41/41 required jobs passed**, covering the planner, 16 Node shards, all 13 retained browser lanes, 10 dedicated RP-10 browser lanes and the independent combined gate. Run wall time was **803 seconds (13m 23s)** from creation to final update, including queue/setup/aggregation. The longest browser job was **684 seconds (11m 24s)** against the unchanged 900-second deadline.

[Fast Change Checks](https://github.com/xbwtyz/Mappo/actions/runs/48600887872) and [Security Sentinel](https://github.com/xbwtyz/Mappo/actions/runs/48600887946) also passed on that source. The combined artifact verifies **1,223 Node tests across 105 files**, assigned once across 16 shards. This is the configured native qualification scope, not a release gate or a claim to the archived/full experimental corpus.

| Approved requirement | Verified result | Status |
| --- | --- | --- |
| Eight cumulative source journeys, two browsers | Two 13-building and six 2,048-building sessions; 30 accepted actions each | Passed |
| Four cross-city actions per journey | 32 accepted destination transactions, independent copies and preserved preinstalled collection | Passed |
| Full source and destination history | 272 Undo and 272 Redo traversals | Passed |
| Portable source and destination recovery | Actual downloads, independent admission and reopen checks | Passed |
| Separate resource-pressure coverage | Four profiles per browser; approved expected-positive edits and safe refusals | Passed |
| Invalid, stale and unauthorized operations | 13 supplement negatives per browser plus primary cancellation/interruption checkpoints | Passed |
| Sixteen material slots | 192 differential slot probes across the two browsers and six DPR/zoom combinations each | Passed |
| Existing-renderer correction | 32 exact same-browser original/corrected render comparisons, including large edges, warp and selection | Passed |
| Styled physical continuation | Four separately counted road/bank edits with history/recovery and unchanged Palette data | Passed |
| Every retained native witness | All 16 Node shards and 13 original browser lanes retained and passed | Passed |
| Owner artistic/readability acceptance | No owner hands-on result supplied | Not recorded |

## Source/destination scene coverage

Times below include each harness journey and its recovery/export continuation. They are absolute observations, not FPS or a controlled speedup comparison.

| Browser / scene | Source buildings | Source / destination actions | Undo / Redo | Journey seconds |
| --- | ---: | ---: | ---: | ---: | ---: |
| chromium / village | 13 | 30 / 4 | 34 / 34 | 26.40 |
| chromium / connected | 2,048 | 30 / 4 | 34 / 34 | 214.96 |
| chromium / sparse | 2,048 | 30 / 4 | 34 / 34 | 224.77 |
| chromium / irregular | 2,048 | 30 / 4 | 34 / 34 | 209.35 |
| firefox / village | 13 | 30 / 4 | 34 / 34 | 27.25 |
| firefox / connected | 2,048 | 30 / 4 | 34 / 34 | 140.35 |
| firefox / sparse | 2,048 | 30 / 4 | 34 / 34 | 173.82 |
| firefox / irregular | 2,048 | 30 / 4 | 34 / 34 | 178.37 |

Totals are **240 source + 32 destination = 272 accepted transactions**, with 272 Undo and 272 Redo traversals. Pressure and physical supplement operations are reported separately and do not inflate that total. Each destination has 13 buildings.

## Work and resource headroom

| Measurement | Highest observed primary/destination value | Unchanged allowance |
| --- | ---: | ---: |
| Review work | 38,798 | 2,000,000 |
| Apply work | 3,411,371 | 4,000,000 |
| Independent admission work | 2,839,967 | 6,000,000 |
| Primary archive bytes | 4,559,390 | 20,971,520 |
| Primary combined decoded pixels | 23,552 | 4,194,304 |
| Primary combined accounted records | 8,295 | 9,216 |
| Primary relationships | 8,448 | 10,240 |

Stage work and engine timings come from the verified exact-source independent Node mirror. Browser host durations and trusted input-to-canvas/two-rAF opportunities are separate measurements. Five samples per input category/session are retained; their p95 is low confidence. No compositor timing, device GPU performance or new product latency promise is inferred.

| Pressure profile, each browser | Achieved load | Result |
| --- | --- | --- |
| Editable images | 1,500,000 Palette pixels + 512 physical pixels; 8,028,813 archive bytes | Edit, history and recovery passed |
| High-pixel profile | 3,407,872 total decoded pixels, exactly 81.25% of shared ceiling | Open/recovery and atomic edit refusal passed, as owner approved |
| Near archive | 19,504,443 bytes, approximately 93.0% of 20 MiB | Admission/recovery and safe edit refusal passed |
| Near records | 8,472 combined records, approximately 91.9% of 9,216 | Remaining-headroom edit, history and recovery passed |

The shared image budget does not imply automatic cross-domain resource deduplication. Physical building/stamp sharing is checked separately; collection-local Palette ownership is counted explicitly. Generic browser refusal-status text was overwritten by the Save observation in the pressure harness; it is not used to attribute a particular diagnostic. Specific work/history exhaustion causes are supported by the separate Node preflight, while the browser receipts establish refusal and unchanged accepted state/history.

## User-facing outcome

The final campaign verifies Palette's existing material, regional/object override, paint/erase, collection update and exchange workflows together on cumulative cities. Its bounded runtime correction avoids ordinary fully offscreen drawing while preserving visible pixels, full physical picking/validation, artwork/warp, water composition and selection overlays. It introduces no new artwork style or Canvas campaign feature.

## Failure record and remaining limitations

The first hosted source failed both supplement jobs because unscoped `git show` could not read the original renderer in the browser container's differently owned checkout. The combined gate correctly rejected that run. The correction trusts only the exact repository root for that command; a focused ownership-mismatch regression reproduces the refusal and verifies the pinned original bytes. The corrected exact-source rerun above passed all jobs. Historical prototype timings, canceled attempts and earlier-source successes are not accepted as this run's evidence.

The detailed prototype/oracle corrections remain in the checkpoint. Tight road bends can still show outgoing-segment overlap seams in directional textures; repeat scale is preserved. Mixed junction material resolution remains deterministic rather than promising a seamless arbitrary blend. High pixel/archive loads can be admitted and recovered while editing still refuses within existing work/history budgets. The existing 32-entry/16 MiB history policy remains; infinite Undo or history persistence through Save/Open is not promised. No schema-11 migration, animated rendering, procedural roofs, scattering, expanded allowance or GPU backend was added.

Owner visual acceptance remains separate from automated evidence. No claim is made that the owner personally checked screenshots or this build. A concise optional review checklist is: inspect a material seam and bridge junction; compare regional/object overrides; paint and erase around a hole; inspect custom courtyard artwork; try Undo/Redo and Save/Open. This is an acceptance note, not another implementation/test campaign or new permission request.

## Evidence and qualified artifact

- [Frozen hosted receipts and combined evidence](../metrics/royal-palette-rp10-qualified-evidence.json): all eight primary receipts, both supplements and the combined Node/browser result.
- [CI job timings and artifact index](../metrics/royal-palette-rp10-qualified-ci.json): all 41 exact-source jobs and their outcomes.
- [Measurement summary](royal-palette-rp10-summary.json), [scene table](royal-palette-rp10-summary.md), and [work-headroom chart](royal-palette-rp10-summary.html).
- [Updated checkpoint](../checkpoints/royal-palette-rp10.json), preserving the first failed run and local failure/correction ledger.
- Qualified standalone: SHA256 `19fefc4aee8c4effa492d006c0e68fe6223476f628c2182675482fb6dad7c884`, **1,571,410 bytes**. Verified directly from each downloaded browser artifact and against a fresh deterministic build; no edited HTML.
- Original screenshots and standalone copies remain in the [qualified run's artifacts](https://github.com/xbwtyz/Mappo/actions/runs/48600887892). GitHub artifact retention is finite; raw JSON receipts are frozen in this repository, and the standalone is reconstructable from the pinned source. A local byte-identical review copy is `artifacts/native-preview/MappoStudio-Royal-Palette-df437fd6.html`.

Documentation commits after this record preserve the distinction between the qualified source above and a later documentation-only branch head. They do not transfer full qualification to an unrelated implementation.

Next implementation boundary: Royal Canvas RCV-01 requires its separate authorization. Its contract is approved, but no Canvas batch starts through this closeout. No merge, release or deployment was performed.
