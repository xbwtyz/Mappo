# RS-01 · The Keeper’s Promise

On 2026-12-11 the owner ratified the [balanced Royal Stewardship contract](../../plans/0.4x/royal-stewardship/README.md), including O1 and O3. Authorization covers RS-01, one branch update after the preceding qualification finishes, and CI. RS-02 and later work, merge and release remain outside this decision.

## Correction after the first qualification

The first RS-01 candidate at [527852d](https://github.com/xbwtyz/Mappo/commit/527852d5b8e61ab205cec0d4a61ca90448592311) [failed qualification](https://github.com/xbwtyz/Mappo/actions/runs/48890301816). The original evidence below describes that candidate. The [corrected build record](../metrics/royal-stewardship-rs01-reopen.json) links the replacement build to that parent. Check GitHub Actions on the commit introducing the corrected record before acceptance.

On the first candidate the same 4,396,278-byte waterfront file opened from startup but returned RESOURCE_EXHAUSTED after Generate, before showing a decision. Both Chromium and Firefox retained the generated city. The file SHA-256 was `f5248c847a8bad66dc87418fd80d8da3bac0ddafea5477f8a2ee4b4516bcd518`.

The editor now uses the host’s indexed validation for the incoming archive and for canonical comparisons after edits or Undo. Each operation receives a fresh meter and an independent index scope. The check before the dialog cannot publish a city or authorize an import. Open decodes the file again on confirmation. The same protection applies to recovery. Work limits, format, API, worker counts and deadlines are unchanged.

Artwork panels previously intercepted the modal buttons. The dialog now handles only its own buttons before panel handlers see the click. A focused input finishes its outstanding change event before the file read begins. New input during the read still invalidates it. Existing Canvas and Palette journeys now explicitly choose discard when intentionally switching cities. The cumulative 2K waterfront test requires a visible decision after the road split and reports the editor’s status on refusal.

### Reproduce the correction

Run these focused checks from the repository root with the development browser dependencies installed.

```sh
npm run build
npm run verify
node scripts/development/royal-stewardship-rs01-2k.mjs
node scripts/development/royal-stewardship-rs01.mjs
```

In Chromium 141 and Firefox 153, the file opened from startup and after generation. After adding a lake across a road, Cancel preserved the 2,048 buildings, the new lake and one Undo. Discard restored the original file at the next revision with empty history. The small-city, delayed read, recovery and cross-browser checks also passed. The historical build and renderer controls remain pinned separately.

A separate attempt to disconnect access on the first served building of this 2K fixture reached a geometry work limit on the parent as well. It occurs during the edit before Open. That issue is outside the replacement correction. The tested lake operation is the same one used by the retained waterfront journey.

## Original RS-01 implementation

The baseline was PR #165 at `140d75657c3f3bff67e53f6ce03ada2ee9612a6c`. In Chromium and Firefox with recovery off, select building 49 in First Living City, focus the map, press ArrowRight and E, then Generate. Before RS-01, x went from 10 to 11 and back to 10 in a new world. Undo went from one entry to zero without a question.

The [build record](../metrics/royal-stewardship-rs01-candidate.json) binds both HTML digests, the reference renderer build, browser versions and affected IDs. The candidate commit is the PR commit introducing that record. Use its full SHA when checking GitHub Actions.

| Request | Before publication | On success |
|---|---|---|
| Startup | No prior city | Clean session |
| Generate or playground | Existing busy guards, seed check, decision for unprotected content | New session, unprotected even without edits |
| Open | Newest read only, byte and UTF-8 checks, detached decode before asking to discard | New clean file baseline |
| Restore latest, previous or fallback | Existing checkbox and busy guards, decision, reread and compare generation, source and bytes | Unprotected recovered city, checkbox reset |
| Public generation or import | Existing explicit replacement contract and synchronous admission | Existing API result and history reset |

Camera and workspace changes do not count. The clean marker retains the session and immutable document. Comparison runs only at a replacement boundary. Physical records use canonical bytes so ordering after Undo does not manufacture a change. Other authored domains, including visual work, participate separately. An outstanding read can be abandoned after intervening input. Retry Open if that happens.

Cancel, Escape, closing the dialog and Save a copy leave the city in place. Save reports the accepted revision and warns about pending work. A download never establishes a clean baseline. The host still validates before publication. Only successful replacement resets history and discards the old scene’s pending scatter work. No format, API version, capacity or recovery storage changes.

## Local checks

Run from the repository root with the development browser dependencies and both browsers installed.

```sh
npm run build
npm run verify
node scripts/development/royal-stewardship-rs01.mjs
node scripts/development/native-browser-scout.mjs
node --test tests/native-{preview,public-api,reality-check,workbench,fireproof}.test.js
node --import ./scripts/development/native-current-tests.mjs --test tests/native-{public-api,reality-check,workbench,world-archive}.test.js
node --test tests/native-browser-tiers.test.js
node --test tests/native-{current-engine,palette-rp10}.test.js
```

The build and verification matched. The three focused Node groups passed 253/253, 210/210 and 17/17 respectively. They overlap. Local Chromium used the installed 141 headless shell. Firefox was 153. The standalone scenario also runs before Scout publishes evidence. Historical journeys explicitly choose discard when intentionally switching fixtures.

| Scene | Observed in both browsers |
|---|---|
| Q01 | Zoom and Undo back to startup allowed replacement. Save during Review downloaded x=10 and left Apply usable. After Apply, Cancel and Save a copy retained x=11, the selection and one Undo. Undo restored x=10. Roads-only Escape retained the city. |
| Q02 | Invalid JSON and an out-of-range seed preserved the prior snapshot. Delayed Open lost to Undo and to a newer file. A missing checkpoint at confirmation refused Restore. Explicit discard cleared both stacks. A subsequent Generate asked again. Unavailable storage, dialog close and API Undo did not permit accidental replacement. |
| Q12 | Opened the downloaded city, disconnected access, added and moved a lake, assigned artwork and painted scatter. Cancel preserved the accepted state. Export, Undo, Redo and a second export matched across project, artwork and scatter. Each browser reopened the other’s download with matching domains and a populated canvas. Separately, a new scatter draft survived Cancel and cleared on deliberate discard. |

The cross-browser comparison checks authored data and canvas output, without claiming pixel identity. Protected opens pay for detached validation before the ordinary host admission. A cancelled download cannot be detected reliably.

## Verification limits and rollback

An additional experiment forcing the current loader onto all of native-preview.test.js failed the camera stroke-count and compiled 1024-copy parity assertions. The same two assertions failed on the untouched parent under that loader. The regular preview suite passed. Preserve those controls and check the standard CI lanes on the pushed SHA. Local results alone do not establish batch acceptance.

If a replacement bypass or lost draft appears, hold the batch and retain the failing archive and action sequence. Revert the RS-01 commit as a unit to restore the prior UI, browser journeys and seal pointers. That rollback reintroduces the original single-click loss risk. No save migration is required.

## Retained Canvas recovery journeys

[The corrected candidate](https://github.com/xbwtyz/Mappo/actions/runs/48892797354/job/150363599455) stopped in Chromium at the RCV-09C1 latest-checkpoint assertion. The test had untracked the preset, clicked Restore and immediately compared state while the replacement dialog was awaiting a choice. The recovery consent checkbox alone no longer completes a dirty-city restore.

Use the existing clickReplacingCity helper for both latest and previous in RCV-09C1, C2, B2, B3, B4 and C3A. Keep the original state comparisons and the dedicated RS-01 cancel and discard tests. All six law journeys passed locally in each of Chromium and Firefox on the unchanged 2,127,249-byte preview. Hosted confirmation remains separate.

### Coverage of the second correction

The failed run produced four failure reports. Both engines stopped in U08 (RCV-09C1 law) and AU09 (RCV-09C2 supplement). Each read state after clicking Restore latest without completing the dirty-city confirmation. The other four affected recovery cases are TB09, SP09, BT09 and CT09. Check those in the supplement group. Passing the law group alone covers only U08.

The retained tests choose Discard and continue when asked, then compare the latest and previous checkpoint contents separately. The product, the recovery consent checkbox and the dedicated tests for declining replacement are unchanged.

Local verification reached all six recovery witnesses in Chromium and Firefox, including 24 latest and previous checkpoint comparisons. The unchanged HTML digest is affbf279d2959077d7bd6dbf9cc11439fcbedbc3eaf757915846b6b5368c194b.
