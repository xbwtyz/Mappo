# RS-03 | Retain scatter drawings when the city changes

**I. The Keeper’s Promise** · Implementation authorized 2026-12-11 · [Evidence](../../../development/reports/royal-stewardship-rs03.md)
**Entry** — RS-01 decision model defined. Preserve RCV-09B4.
**Findings** — E1, E2
**Qualification scenes** — Q01 Q04 Q12

Read the [shared contract and evidence rules](README.md) before work. This guide follows PR #165 at `f66633a8`. Recheck the live branch before relying on symbols or fixture results. All paths below start at the repository root.

## Where to look first

- [`src/native/preview-scatter-editor.js`](../../../../src/native/preview-scatter-editor.js) — inspect submitted, dirty, base, pendingReceipt, pendingMasks, load, sync and Review.
- [`src/native/preview-app.js`](../../../../src/native/preview-app.js) — trace the editor callbacks, clearReview, Apply and Undo.
- [`src/native/preview-theme-editor.js`](../../../../src/native/preview-theme-editor.js) and [`scripts/development/royal-canvas-rcv09b4.mjs`](../../../../scripts/development/royal-canvas-rcv09b4.mjs) — preserve Skip, Add empty and explicit prop mapping. Retain the earlier preset cases in [`scripts/development/royal-canvas-rcv09b3.mjs`](../../../../scripts/development/royal-canvas-rcv09b3.mjs).

## Reproduce the lost drawing

Create a scatter source, Paint on the map, Stop drawing and close the panel. Move an unrelated building with the keyboard and Apply. Reopen Visual detail. Record source count, mask points, selected key and settings. Click Review. In the audited case the panel reported saved sources loaded and the new source disappeared. First repeat with no building movement to prove the draft itself is valid.

## Work in this order

1. Trace when the editor marks a submission and when sync calls load. Look for a failed request being mistaken for a completed Apply. Capture a test that checks the drawing's actual points, not just the status text.
2. Give the draft an owner identified by document, base revision and tool. Track draft data separately from the temporary review receipt. A click is an attempt. Attach a receipt only after a successful preview. Clear it on refusal without clearing the drawing.
3. Use the transition table below. A hidden panel still owns its draft. When document identity differs, prevent transfer into the new world. For a changed revision of the same document, retain the draft, detect removed references and offer explicit revalidation. Never overwrite edits to the same source by simply replacing the base revision.
4. On successful Apply verify that the accepted source corresponds to this receipt before loading accepted state. Release listeners and overlays only for that owner. Keep the ordinary finish-shape shortcut separate from Review and Apply.
5. Repeat with a scatter-preset1 draft and a theme2 Add empty source. Theme Apply creates the empty source exactly once. Painting it belongs to a subsequent edit. Skip must create nothing. Undo those two steps in reverse and check a different source remains unchanged.

| Event | Expected draft state |
|---|---|
| Close and reopen panel | Same source, masks and settings. |
| Invalid or stale Review | Drawing retained, Apply unavailable for that stale receipt, actionable message. |
| Cancel the review only | Return to the editable draft. Preserve any existing explicit discard command as a separate action. |
| Explicit discard or confirmed reload | Remove only the chosen pending work. |
| Accept the matching review | Exactly one history step. No leftover drawing over the accepted result. |

**Failure rule.** If two edits conflict, surface the conflict and preserve the draft for a user choice. Do not invent a merge policy or silently change a missing prop to a built-in tree.

## Contract acceptance checklist

- Separate drawing, submitted review, accepted edit, stale draft and explicit discard. Keep E as finish-drawing where that is the current workflow. Closing a panel must not impersonate Apply or Cancel.
- **Exit test.** Paint, close the panel, move a building, reopen, attempt stale Review and recover the original drawing. Revalidate against the current base before resubmission. Verify successful Apply once, refusal, Escape, Undo, Redo, Save while pending and a combined-theme draft if available. No silent duplicate source or lost brush settings.

## Required scene checks

| Scene | Action | Required observation |
|---|---|---|
| Q01 · Fresh session | Keyboard move, Apply, Generate, Cancel, Save, explicit discard | Old content and history remain until the authorized replacement succeeds. |
| Q04 · Draft | Paint, switch tools, mutate base, submit stale Review, recover and Apply | Drawing survives refusal. One accepted source and one reversible edit. |
| Q12 · Continuous session | Open, edit access, move water, alter artwork, paint, cancel replacement, export, Undo/Redo and reopen in the other browser | No restart between editing steps. Verify accepted state, pending work, protection, restored content and final appearance. |

## Hand back the result

Record baseline and candidate SHA, HTML digest, browser versions, fixture, exact actions, expected and observed outcomes, refusal details and affected IDs where applicable. Attach the focused test command and result, retained regressions, remaining risks and applicable CI status. Do not count a skipped test as a pass. If a mandatory check fails, preserve the smallest failing case, isolate the change and leave the batch open. Never weaken an existing test to hide the failure.

[All batches](README.md) · Previous [RS-02](RS-02-recovery-status.md) · Next [RS-04](RS-04-archive-domains.md)
