# RE-03 · The Swift Messenger

The owner approved RE-03 after [RE-02 qualified](https://github.com/xbwtyz/Mappo/actions/runs/48900149917). This change affects draft feedback on PR #165 only. The application, release permissions, worker limits, timeouts and completed-batch tests are unchanged.

## Which checks run

The existing Git comparison, unit-test catalog and escalation rules run first. A new browser decision applies only after the push already qualifies for fast feedback. The browser and final jobs independently reconstruct the route from the checkout and compare it to the saved plan for this commit, run and attempt.

| Change | Browser work |
|---|---|
| Reviewed documentation or eligible test-only change | No browser job, as before |
| Up to three distinct reviewed UI profiles, all changed runtime files mapped | Common offline checks plus the union of the selected feature checks in Chromium and Firefox |
| More than three profiles or any unmapped runtime file on the fast route | Retain the original broad Scout |
| Completed batch, activation, release, sensitive integration or incomplete change comparison | Retain complete qualification |

The [mapping](../../../scripts/development/native-fast-scope.mjs) covers 32 modules in 20 profiles. Three profiles is a conservative initial scope limit, not a timing guarantee. For example, changing both preferences and tools runs controls once. A water change adds the water journey. A change to the app shell keeps the broad Scout. New modules receive no automatic exemption.

## What a focused pass proves

Both offline browsers open the exact compiled HTML. Each must render a generated city and expose the published API. The test performs a real download, checks saved content, previews and cancels a move, applies a move, checks undo and redo, opens the saved city and rejects invalid data without altering the city. It runs the existing representative rotation check. Network requests and page errors fail the core checks.

Controls also test selection changes, stale review refusal and shortcut rebinding. Other profiles reuse the existing feature producers and validators. For the versioned Canvas groups this selects the law journey. Full qualification continues to include the other groups. The fast verifier checks the ordered engine and feature pairs, validates the payloads and rejects incomplete or mismatched evidence. Fast results carry no qualification, activation or release credit.

The Node reporter now records repository-relative test paths. An unrelated file outside the checkout retains its parent path and fails the selected-file comparison. This allows an independent verifier in another checkout to read the report.

## Verification and limitations

The isolated ordinary push passed 211 selected Node checks across eight files. The local Node step took 76 seconds, the concurrent browser command 24 seconds. The third checkout accepted both reports and recorded qualification as false. Paths outside the repository remained rejected. These are local step times, not hosted turnaround.

- Exercise the actual plan, Node, browser and verification commands in separate local worktrees. Use a disposable ordinary diff touching the tools, palette and water modules. The probe adds a newline to each file to exercise routing without changing behavior. These edits are absent from the PR.
- Check the fallback route, the explicit completion markers and sensitive paths. Reject a stale route, missing engine, omitted or duplicate profile, altered manifest, foreign attempt, invalid rotation or false qualification credit.
- Replay the 19 existing feature profiles against the matching RE-02 artifacts for both engines. Exercise the new controls journey directly. A replay validates report compatibility only.
- The RE-03 push itself must take the completed route. Measure hosted fast turnaround on subsequent ordinary UI pushes. The 2–4 minute target includes runner setup, Node checks, browser work and final verification. Local browser time alone cannot establish that target.

Revert RE-03 as a unit to return fast browser work to the original Scout. RE-02 assignments are independent.
