# RS-01 | Protect a city before replacing it

**I. The Keeper’s Promise** · Implementation authorized 2026-12-11 · [Evidence](../../../development/reports/royal-stewardship-rs01.md)
**Entry** — First batch. O1 and O3 ratified.
**Findings** — D1, E2
**Qualification scenes** — Q01 Q02 Q12

Read the [shared contract and evidence rules](README.md) before work. This guide follows PR #165 at `f66633a8`. Recheck the live branch before relying on symbols or fixture results. All paths below start at the repository root.

## Where to look first

- [`src/native/preview-app.js`](../../../../src/native/preview-app.js) — trace generate, requestPublicGenerate, requestPublicOpen, restoreRecovery, clearReview, openRequest and the nw-open and nw-save handlers.
- [`src/native/public-api.js`](../../../../src/native/public-api.js) — locate explicit replace permission for generate and importArchive.
- [`src/native/engine/preview-host.js`](../../../../src/native/engine/preview-host.js) — inspect stage, open, generate and the assignment that clears both history stacks.
- [`tests/native-preview.test.js`](../../../../tests/native-preview.test.js) and [`tests/native-public-api.test.js`](../../../../tests/native-public-api.test.js) — find existing replacement and rejection expectations. Preserve API callers with explicit permission.

## What goes wrong

An artist moves a house, commits it and clicks Generate to try a different seed. The button supplies replacement consent on their behalf. The host correctly starts a new history for the new world. The prior unsaved city is now gone. Protect the decision before calling the host. Do not join the Undo histories of two cities.

## Reproduce before editing

Use a fresh offline profile with recovery disabled. In the default scene open the selection picker, choose building 49 if present, focus the map, press ArrowRight, then E. Record its ID, transform, document ID, revision and Undo count. Click Generate without exporting. The audited build changed the world and disabled Undo without a decision. If numbering changed, choose a movable served building and record the actual ID.

## Work in this order

1. Make a table of every replacement entry point, including roads-only generation, local restore and file Open. Mark actions already blocked by a live gesture or Review. Keep those guards. Find early calls to clearReview or cancelGesture that could destroy the very state being protected.
2. Separate the clean starting scene, an unchanged opened file, a user-generated city, edits to an accepted document, and unapplied work. Use a stable session identity and accepted content marker. A revision counter by itself cannot tell whether Undo restored original content. Panning or zooming must not mark authored content dirty.
3. Put the decision in front of replacement. Name the current city and requested action. Default focus to Cancel. Offer Save a copy and Discard and continue. Escape, dialog close and cancelling the file picker keep the old world. After Save a copy return to the existing city. Announce “Download prepared for revision 12. Pending edits were excluded.” Use the actual revision. Do not treat requesting a download as evidence of disk durability.
4. Bind consent to the exact operation, source session, revision, draft state and read request. Validate input using the existing isolated admission path. After each asynchronous boundary check the request is still newest and consent still applies. If the city changed, abandon the stale request or ask again. Consume permission once. Restore's existing checkbox is not permanent permission.
5. Publish only after successful admission. Only then reset selection, tools and history for the new city. Keep the old state on error. The programmatic API retains its explicit permission contract. Avoid making synchronous API callers wait on a UI dialog.

## Test the branches

| Action | Evidence required |
|---|---|
| Untouched startup, pan only, then Generate | No needless dirty-work prompt. |
| Edited city, Save a copy, cancel | Download contains the accepted revision. Old selection and Undo still work. |
| Review in progress, Save | Read the actual downloaded file. Proposed coordinates are absent and the pending review remains usable. |
| Open A slowly, open B quickly, finish A | Only the newest authorized request can publish. Repeat with an intervening edit. |
| Invalid bytes, failed generation or inaccessible restore | No history reset, blank canvas or lost drawing. |
| Deliberate discard and successful replacement | New city and clean stacks exactly once. Reusing the old permission fails. |

**Stop if** changing the public API or treating an unverified export as a durable copy seems necessary. Report the failing route and preserve existing safeguards.

## Contract acceptance checklist

- Define changed work using the accepted content and pending user work. Camera motion alone cannot trigger a discard prompt. A clean, untouched starting scene should remain easy to replace. A new user-generated city without a confirmed copy is unprotected.
- Route Generate, valid Open, Restore and any equivalent replacement through one decision. Offer **Save a copy**, **Discard and continue** and **Cancel**. Escape and closing the prompt cancel. Save a copy leaves the current city open. A download request cannot prove a write reached disk. Explicit confirmation is still required to abandon unprotected work.
- Preserve the API's explicit replacement permission. Prevent UI code from manufacturing consent for a user action. Bind delayed reads and confirmations to the source session and requested replacement. Recheck after a newer edit or selection of another file. Do not rely on a browser close prompt.
- **Exit test.** In both browsers, make a keyboard edit, Apply, then Generate without a previous export. Cancel preserves the edit, history, selection and draft. Test failed Open, two overlapping file reads, delayed Restore, explicit discard, Save during Review and immediate Undo. Only a valid authorized replacement clears the old stacks. Demonstrate with recovery off and unavailable.

## Required scene checks

| Scene | Action | Required observation |
|---|---|---|
| Q01 · Fresh session | Keyboard move, Apply, Generate, Cancel, Save, explicit discard | Old content and history remain until the authorized replacement succeeds. |
| Q02 · Competing operations | Malformed Open, overlapping reads, delayed Restore, new edit while waiting | No stale confirmation or delayed completion can overwrite newer work. |
| Q12 · Continuous session | Open, edit access, move water, alter artwork, paint, cancel replacement, export, Undo/Redo and reopen in the other browser | No restart between editing steps. Verify accepted state, pending work, protection, restored content and final appearance. |

## Hand back the result

Record baseline and candidate SHA, HTML digest, browser versions, fixture, exact actions, expected and observed outcomes, refusal details and affected IDs where applicable. Attach the focused test command and result, retained regressions, remaining risks and applicable CI status. Do not count a skipped test as a pass. If a mandatory check fails, preserve the smallest failing case, isolate the change and leave the batch open. Never weaken an existing test to hide the failure.

[All batches](README.md) · Next [RS-02](RS-02-recovery-status.md)
