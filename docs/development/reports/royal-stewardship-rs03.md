# RS-03 · Keep unfinished scatter work

The owner authorized [RS-03](../../plans/0.4x/royal-stewardship/RS-03-retain-drafts.md) on PR [#165](https://github.com/Onyxiadust/Mappo/pull/165) with a branch push and full hosted qualification. Entry `b734daf1a88b213380d4b82cfe5b9f4919250dd4` passed [33/33 jobs](https://github.com/Onyxiadust/Mappo/actions/runs/48925664131). The starting HTML digest is `a47a4012e65b6af3dbc610ab25aeac2ed96588140d23ceae6e1fd5f3b02d8901`.

Scope covers the Visual detail editor, review coordination and regression checks. Exercise Q01, Q04 and Q12 in both desktop engines with the existing preset and theme controls. Risks include stale review ownership, overwritten sources, lost masks, silent prop substitutions and carrying drafts across worlds. Keep Schema 12, API 0.72.0, save formats, work limits, history ceilings and the full Scout schedule unchanged. Rollback consists of reverting the batch as a unit. No storage conversion, RS-04, merge or release.

## Using Visual detail

Close the panel to work on the city. When you return after an edit, choose **Revalidate and review**, inspect the preview, then **Apply reviewed detail**. Cancel review or press Escape during a review to go back to the drawing. E finishes a polygon. **Discard draft and reload saved sources** explicitly drops the pending Visual detail changes. Save downloads the accepted city only. A draft lives in this tab until it is applied, discarded, or the city is replaced. It is not a crash backup.

If a stamp disappears, choose a replacement or undo its removal. If saved scatter sources have changed, undo the conflicting edit or discard the draft. This is conservative even for different sources because the preview replaces the whole collection. RS-03 does not automatically merge collections.

## Reproduction and correction

In the opening city create grove-1 named Cedar with density 0.55. Paint a five-point stroke of radius 6 m, stop and hide the panel. Move building 49 with Right Arrow, apply, then open Visual detail and click Review distribution. In Chromium and Firefox the parent retained one source without the move but showed zero after the stale review. The parent set its submission flag before the host returned a receipt. A repaint could then interpret the higher revision as an accepted scatter edit.

The editor now holds an immutable base view for the drawing and a separate receipt bound to the exact host review. Same-city edits invalidate the receipt. The drawing keeps its key, settings, shape and overlay. Explicit revalidation checks the collection and prop destinations before requesting a normal metered preview against the current revision. Only a matching successful Apply with the expected accepted scatter content replaces a dirty draft. The editor also resets on a new session, including when the same file is opened again.

## Evidence

The [build record](../metrics/royal-stewardship-rs03-candidate.json) identifies HTML SHA-256 `156c6ac6d029cdc57f5a22a3bba6d6d6dfdbb364d5b5a3b47b295b95a96505f5` (2,136,614 bytes). The commit introducing that record is the candidate. Check its [hosted results](https://github.com/Onyxiadust/Mappo/pull/165/checks) before acceptance. Keep the previous RS-02 reader and renderer-reference hashes independently reproducible. The hosted worker layout remains 16 logical Node shards in eight jobs plus 23 browser jobs.

The local offline runs used Chromium 141.0.7390.37 and Firefox 153.0. Playwright used the locally available Chromium headless shell. Run these checks from the repository root.

```sh
npm run build
npm run verify
node --test --test-name-pattern='^Default F is the exact qualified candidate|^RP-10 renderer parity requires immutable reference|^RCV-07 |^RCV-09B[34] |^(Push routing|Ordinary push routing|Completed batches|Completed campaigns|Swift Messenger scopes)' tests/native-{current-engine,palette-rp10,workbench,browser-tiers}.test.js
node scripts/development/royal-stewardship-rs03.mjs
node scripts/development/royal-stewardship-rs01.mjs
```

| Case | Local observation |
|---|---|
| Q01 and Q04 | The stale and invalid reviews retained grove-1 and disabled Apply. Cancel, Escape and a superseding API review preserved the draft. Confirmed Generate cleared it. An actual Save while pending excluded the new source. |
| Paint and preset | In each engine every point matched the control after revalidation. One Apply added exactly one history entry. Undo removed the painting and Redo restored it. The imported Mixed woodland preset kept its variants and density. |
| Conflict and missing stamp | An external rename remained intact. After Undo the retained draft could be reviewed. Removal of decorative stamp `e:bbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbb:7` blocked the preview until an explicit replacement was selected. |
| RCV-07 and RCV-09B3/B4 | Mounted scatter checks and both groups of four law cases passed in both engines. Cancel kept the overlay. Discard removed it. Theme Skip, Add empty, explicit prop mapping, separate paint history, unchanged sibling sources and conversion replay were exercised. |
| Q12 | In one session per browser, Open, disconnect access, add and move a lake, change artwork, hide and finish a polygon, cancel Generate, Save, Apply, Undo, Redo and transfer the save. The other browser reopened equal project, scatter and artwork records and rendered a nonempty canvas. |

The RCV-07 fixture digest was `3694bc4945f70da48acc6a230c3ef1e0ecd616c9b7ceffb33d5e171817b66f35`. The serialized preset digest was `a5de21b7b91ee315289a4640a14c98e8eee0570f452fa7a77221468b165fa8b2`. Q12 used building 49 and lake 189 in each fresh namespace. The focused script prints their complete IDs and brush points for each run. Comparisons use the control from the same browser because their viewport layouts differ.

All 31 focused Node checks passed with no skips. Both RS-01 and RS-03 browser journeys completed in both engines. The existing RCV-07 hosted witness now verifies the drawing after canceling a preview and after an unrelated city edit. RCV-09B4 additionally compares every sibling source. Full hosted qualification remains pending on publication. No additional worker was introduced.
