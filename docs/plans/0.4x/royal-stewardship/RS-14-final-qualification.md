# RS-14 | Qualify the combined candidate independently

**Final qualification** · Independent assessment only, no product fixes
**Entry** — All authorized implementation batches integrated. Owner authorizes this assessment separately.
**Findings** — All 20 findings, including deferred dispositions
**Qualification scenes** — Q01 Q02 Q03 Q04 Q05 Q06 Q07 Q08 Q09 Q10 Q11 Q12

Read the [shared contract and evidence rules](README.md) before work. This guide follows PR #165 at `f66633a8`. Recheck the live branch before relying on symbols or fixture results. All paths below start at the repository root.

## Where to look first

- [`scripts/development/native-playable.mjs`](../../../../scripts/development/native-playable.mjs), [`scripts/development/native-current-evidence.mjs`](../../../../scripts/development/native-current-evidence.mjs) and [`scripts/development/native-successor-regression.mjs`](../../../../scripts/development/native-successor-regression.mjs) — build identity, required cases and evidence joins.
- [`.github/workflows/native-successor.yml`](../../../../.github/workflows/native-successor.yml) and [`.github/workflows/native-fast.yml`](../../../../.github/workflows/native-fast.yml) — inspect actual routing and run outcomes. Use the shared index for the audit mapping, sections on timing and approval boundaries.

## Independence rule

Do not implement a correction, change a test, edit a fixture, expand a budget or approve a release here. Read the acceptance criteria before looking at the candidate result. Treat a missing witness as missing. A previous green SHA can provide comparison evidence only.

## Runbook

1. Record the PR, head SHA, clean worktree, version, API, archive formats, dependency inventory and exact receipt sources. Obtain the distributable built from that candidate. Compute its byte count and SHA-256 independently and compare with a clean build. Stop the decision if the candidate moves during review.
2. Use RS-07 to list every required behavior and where it is demonstrated. Check workflow identity, attempts, worker inventories, scenario presence, omitted cases, artifact digests and actual outcomes. Keep Firefox and Chromium separate. Do not request an expensive or publication workflow solely because a tier name sounds comprehensive.
3. Execute the original failures first on the unchanged artifact. Capture real downloads, history state and visible status. Repeat both valid and rejected cases. For the replacement blocker do a no-prior-export trial before any Save test.
4. Run Q12 without restarting between tools. Open an illustrated connected city, move a served building, edit a crossing, alter a roof, add an empty theme source, paint, attempt a stale review, recover the draft, cancel replacement and export. Inspect Undo and Redo. Open the exported file in the other browser and compare the project and visual domains. Repeat in the reverse direction. An inability to create the agreed scene is a reportable result.
5. Repeat RS-08 with the original hardware, settings, fixture identifiers and clock boundaries. Report cold and warm samples, work headroom, refusals, p95 and applicable variance. Identify machine changes instead of comparing unlike timings. Check both normal and reduced display quality.
6. Recompute the import graph and inspect unbundled versus delivered behavior. Verify the current handbook, API examples, portable offline start, lack of unexpected network requirements, recovery continuity and unchanged legacy exclusions.
7. Produce the decision table below for every finding. Include build identity, artifacts, action to reproduce, named owner decision for any exception and what would reopen it. Include a short smoke test the owner can repeat from the offline HTML without developer tools.

| Disposition | Minimum evidence |
|---|---|
| Verified closed | The original failure now passes and a nearby invalid control is still rejected. |
| Mitigated with limit | Remaining restriction, visible warning, supported range and tested fallback. |
| Deferred by owner | Specific recorded owner choice, consequence and revisit trigger. |
| Superseded | Changed prerequisite documented with a replacement behavioral witness. |
| Unresolved | Failing or absent evidence and the batch responsible for follow-up. |

## Decision rules

D1 must be verified closed. Block on silent corruption, unapproved destruction, unauthorized recovery strategies or weakened mandatory tests. Report 2K editability, smooth navigation, recovery coverage and stable exchange separately. A narrower claim needs an explicit owner decision. Never turn a missing or failing operation into a pass.

## Owner smoke check

1. Open the exact offline file in Firefox. Commit one building movement, click Generate and cancel. Undo and redo the original movement.
2. Start a painted area, leave the tool, edit another object, then reopen the draft. Confirm the drawing survives a rejected review. Finish the edit explicitly.
3. Download the city, open it in Chromium and check the same building, painted area and artwork. Confirm the saved city is present even though the previous browser's Undo history is not.
4. Try the supplied large waterfront fixture at Fit and close zoom. Move a lake away from a crossing, inspect the road, Undo and reopen. Report any pause, confusing warning or missing artwork alongside the measured result.

Return a short decision with the supported scope, blockers, omissions, comparison to RS-08 and the exact build hash. If a correction is needed, reopen its owning batch and reassess the changed candidate. This assessment never authorizes publishing the application.

## Required scene checks

| Scene | Action | Required observation |
|---|---|---|
| Q01 · Fresh session | Keyboard move, Apply, Generate, Cancel, Save, explicit discard | Old content and history remain until the authorized replacement succeeds. |
| Q02 · Competing operations | Malformed Open, overlapping reads, delayed Restore, new edit while waiting | No stale confirmation or delayed completion can overwrite newer work. |
| Q03 · Recovery | Boundary bytes, quota failure, interrupted write and previous restore | Visible protected identity, accurate status and usable manual backup. |
| Q04 · Draft | Paint, switch tools, mutate base, submit stale Review, recover and Apply | Drawing survives refusal. One accepted source and one reversible edit. |
| Q05 · Exchange | Load domain variants, transfer both ways between browsers, compare prior accepted fixtures | Content, dependencies, identity and versions remain intelligible and lossless. |
| Q06 · Warped stamp | Pan, rotate, zoom, exclude, save, reopen, undo and redo | Conservative bounds, no edge disappearance, no unexplained rearrangement. |
| Q07 · Road policy | Overlap, widen, split, shared junction, genuine conflict | The warning, permitted action and refusal describe the same policy. |
| Q08 · Sparse 2K | Long connectors, move, copy, split, rotate, restore | Report success by operation, effects, budget use and latency. |
| Q09 · Connected 2K | Direct and coordinated move, zero/three/four/five distant lakes, 11 waterfront actions | Distinguish externally composed inputs from ordinary user sequences. Preserve true refusals. |
| Q10 · Illustrated 2K | Functional access, bridges, water, scoped imagery, warped roof, painted ground, scatter, fitted/local cameras | Exercise cross-system behavior, startup, save, replay, navigation, hit tests and memory. |
| Q11 · Boundaries | Exact and over-limit records, history eviction, archive and artwork ceilings | Valid controls pass. Invalid inputs refuse without partial publication. |
| Q12 · Continuous session | Open, edit access, move water, alter artwork, paint, cancel replacement, export, Undo/Redo and reopen in the other browser | No restart between editing steps. Verify accepted state, pending work, protection, restored content and final appearance. |

[All batches](README.md) · Previous [RS-13](RS-13-editor-lifecycle.md)
