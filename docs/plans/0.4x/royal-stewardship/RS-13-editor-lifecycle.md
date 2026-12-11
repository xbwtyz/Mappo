# RS-13 | Give drafts one owner and commits one authority

**V. The Workshop** · Implementation proposal, no authority to start
**Entry** — I–IV integrated. Coordinate with RS-12 before changing shared imports.
**Findings** — A2
**Qualification scenes** — Q01 Q02 Q04 Q12

Read the [shared contract and evidence rules](README.md) before work. This guide follows PR #165 at `f66633a8`. Recheck the live branch before relying on symbols or fixture results. All paths below start at the repository root.

## Where to look first

- [`src/native/preview-app.js`](../../../../src/native/preview-app.js) — mount, selection, public callbacks, keyboard dispatch, clearReview, Apply, recovery and panel sync.
- [`src/native/preview-scatter-editor.js`](../../../../src/native/preview-scatter-editor.js) and [`src/native/preview-theme-editor.js`](../../../../src/native/preview-theme-editor.js) — distinguish temporary mapping, painted draft and accepted sources.
- [`src/native/engine/preview-host.js`](../../../../src/native/engine/preview-host.js) — nwCreateEditorHost, NW_EDITOR_PIPELINE, prepare, pending, replay and applyMove. Check [`src/native/public-api.js`](../../../../src/native/public-api.js) for public ownership and [`tests/native-public-api-editor-profile.test.js`](../../../../tests/native-public-api-editor-profile.test.js) for production restrictions.

## Purpose

RS-01 and RS-03 corrected user-visible problems. This is a later behavior-preserving extraction. Avoid rewriting those fixes while moving them. The UI decides what the user is trying to do. The host alone decides whether a validated change becomes the next accepted world.

## Work in this order

1. Record each entry point for Generate, Open, Restore and scatter Review. For each list who owns the accepted world, document token, pending request, drawing, receipt, overlays and error. Write a transition table covering start, edit, close, reopen, review success, refusal, commit, cancel, stale base and world replacement.
2. Capture event traces before extraction. Include document identity, revision, draft owner, receipt identity, consent IDs, preview count, commit count and Undo depth. A camera-only event should perform no commit. One Apply must increase the appropriate history exactly once.
3. Move only the replacement coordination behind a narrow interface first. Pass explicit dependencies for obtaining the current view, presenting a decision, preparing a download and invoking an authorized operation. Keep DOM-specific work in the adapter. Avoid copying the project or maintaining another authoritative dirty flag in each panel.
4. Run the RS-01 sequence before touching a second area. Then apply the same ownership rules to the scatter panel. Separate drawing data, rendering overlays and review receipt lifetime. Handle a stale receipt without reloading away the drawing. Do not centralize all unrelated busy checks into one lock.
5. Compare the production factory with experimental options. Keep one explicit production profile. Preserve rejection of unauthorized options, the independent reference paths and capability limits. Avoid adding a user toggle for experiments. If physically separating research paths would change the verified build contract, isolate that change for a later decision.
6. Open and close the panel repeatedly, then exercise a single shortcut. Test Escape from a modal, typing in a text input, holding movement keys, losing pointer capture, switching tools, keyboard Undo and API edits while a panel is hidden. Verify no duplicate listener effects, stolen input or double commit. Restore focus to the initiating control after dismissal.

**Failure rule.** Compare pre- and post-extraction traces. Any change in accepted content, effects, refusal authority, history, keyboard meaning or pending work needs a separate explanation. Back out the implicated extraction before moving another tool. Line count alone is not a success metric.

## Contract acceptance checklist

- Extract the replacement command and one draft lifecycle first. Isolate research configuration from the production profile without losing differential tests. Keep one commit authority and avoid adding new user-facing modes.
- **Exit test.** Verify one event produces one intended action across repeat panel openings, lost pointer capture, input focus, keyboard shortcuts, invalid Apply, API interleaving and cancellation. Compare prior and new outcomes, verify no material performance regression and rerun I–IV controls. Expansion to other tools requires evidence of the same problem.

## Required scene checks

| Scene | Action | Required observation |
|---|---|---|
| Q01 · Fresh session | Keyboard move, Apply, Generate, Cancel, Save, explicit discard | Old content and history remain until the authorized replacement succeeds. |
| Q02 · Competing operations | Malformed Open, overlapping reads, delayed Restore, new edit while waiting | No stale confirmation or delayed completion can overwrite newer work. |
| Q04 · Draft | Paint, switch tools, mutate base, submit stale Review, recover and Apply | Drawing survives refusal. One accepted source and one reversible edit. |
| Q12 · Continuous session | Open, edit access, move water, alter artwork, paint, cancel replacement, export, Undo/Redo and reopen in the other browser | No restart between editing steps. Verify accepted state, pending work, protection, restored content and final appearance. |

## Hand back the result

Record baseline and candidate SHA, HTML digest, browser versions, fixture, exact actions, expected and observed outcomes, refusal details and affected IDs where applicable. Attach the focused test command and result, retained regressions, remaining risks and applicable CI status. Do not count a skipped test as a pass. If a mandatory check fails, preserve the smallest failing case, isolate the change and leave the batch open. Never weaken an existing test to hide the failure.

[All batches](README.md) · Previous [RS-12](RS-12-geometry-dependencies.md) · Next [RS-14](RS-14-final-qualification.md)
