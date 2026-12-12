# RS-02 · The Keeper’s Promise

The owner authorized [RS-02](../../plans/0.4x/royal-stewardship/RS-02-recovery-status.md) for draft PR [#165](https://github.com/Onyxiadust/Mappo/pull/165), including the existing branch publication and full hosted qualification. O2 keeps recovery opt-in with a 1 MiB UTF-8 payload per generation. Royal Express is paused. No new persistence format, changed limits, CI scheduling, merge, release or later batch.

## Entry and test plan

Parent `e49e70b76d34927b493a446c301351546b08568b` passed [qualification](https://github.com/Onyxiadust/Mappo/actions/runs/48917969945). Offline HTML SHA-256 was `affbf279d2959077d7bd6dbf9cc11439fcbedbc3eaf757915846b6b5368c194b`. Chromium reproduced D2 using unstyled RCV-01 cities named Harbor 100, Harbor 1000 and Harbor 2000. Open each in turn, enable recovery on the first, wait over 750 ms, compare both raw keys and download each accepted city. The 214,194-byte archive succeeded. At 2,136,702 and 4,296,091 bytes the same generic failure left Harbor 100 intact without identifying it. All three portable downloads succeeded.

Check Q02 replacement races, Q03 recovery and Q11 byte boundaries, storage faults and retained controls. Principal risks are stale queued writes, misleading protection after storage loss, and confusing a generation with an editor revision. Revert this batch as a unit to restore the old display and writer. Neither direction requires conversion or clearing browser storage.

## Correction after the first qualification

The first RS-02 commit [4eb3abe](https://github.com/Onyxiadust/Mappo/commit/4eb3abed579b7537c163749c7123e02c2e1c1191) failed [run 48923086023](https://github.com/Onyxiadust/Mappo/actions/runs/48923086023). Of 33 jobs, 23 passed, two Node jobs and seven browser jobs failed, and combined evidence correctly failed. The correction changes verification only. The executable is byte-identical.

- **Build identity.** The current-build and renderer-parity checks still compared the RS-02 UI against the RS-01 reopen hashes. Rebuild the last qualified RS-01 UI and its renderer reference directly from e49e70b and check both historical digests. Check the current UI and reference against their separate RS-02 digests. The reference still uses unmodified renderer 2493d16. Both failing Node tests passed locally.
- **Restore timing.** The old test waited for the active revision number anywhere in the status. That number appears immediately while a write is queued. Unchecking recovery then cancels the pending save. TB09 reproduced the wrong restored lighting intensity (0 instead of 0.37) and roof profile (auto instead of gabled) in Chromium. Six Canvas journeys now capture the intended revision then require a confirmed save for that exact revision and generation before proceeding. Every latest and previous comparison remains in place. There is no fixed sleep or longer deadline.

Local replays passed the six affected recovery cases in both Chromium and Firefox (12 of 12). U08, AU09 and TB09 ran in their normal groups. SP09, BT09 and CT09 also ran as isolated recovery cases, including their original comparisons and frozen-reader checks. These results cover the changed cases only. The hosted run still has to qualify every group. A separate check rejected queued, stale, wrong-generation, numeric-prefix and unconfirmed status messages.

Reproduce the build checks with the following command.

```sh
node --test --test-name-pattern='^Default F is the exact qualified candidate|^RP-10 renderer parity requires immutable reference' tests/native-current-engine.test.js tests/native-palette-rp10.test.js
```

## Implementation and handoff

The first commit introduced the runtime. The corrective commit adds the [RS-02 hashes](../metrics/royal-stewardship-rs02-candidate.json) and fixes verification. To identify the corrected candidate for [hosted checks](https://github.com/Onyxiadust/Mappo/pull/165/checks), run the following command on the PR branch.

```sh
git log -1 --diff-filter=A --format=%H -- docs/development/metrics/royal-stewardship-rs02-candidate.json
```

The MappoStudio 0.4.0-dev offline build is 2,132,459 bytes with SHA-256 `a47a4012e65b6af3dbc610ab25aeac2ed96588140d23ceae6e1fd5f3b02d8901`. Schema 12, API 0.72.0, the legacy recovery record and the prefixed two-slot format are unchanged.

In **Advanced tools**, expand **Royal Intelligence — diagnostics and recovery** and find **Local crash recovery**. Check the active revision and which generation protects it. The panel lists both verified cities when available. Revision and UTC time describe writes verified in this tab. Reopening reports unknown values for metadata absent from storage. Enabling checkpoints preserves existing records until the next accepted edit. Recovery covers accepted work only.

The writer in `preview-intelligence.js` validates the UTF-8 payload, inspects both slots and checks the exact stored value after the single alternate-slot write. The editor in `preview-app.js` verifies that the newest decoded generation contains the requested bytes. A failed read cannot authorize a write. The 750 ms timer belongs to one session and revision. Pending restore decisions pause writes that could evict the chosen city. A successful restore leaves both slots untouched. A failure keeps a warning and **Save current city** in the header even with the panel closed. This button uses the ordinary portable Save command.

## Reproduction

Use the repository's browser dependencies. Local checks used the available Chromium 141.0.7390.37 headless shell and Firefox 153.0 offline. The following commands cover the focused checks. The Chromium executable path was supplied locally to Playwright.

```sh
npm run build
npm run verify
node --test --test-name-pattern='RP-10 archive and combined|RP-10 decoded pixel|RP-10 history boundary|recovery slot|Royal Vault|RS-02 checks|RCV-09A pack preparation' tests/native-{palette-rp10,public-api,public-api-roads,workbench}.test.js
node --test --test-name-pattern='^(Push routing|Ordinary push routing|Completed batches|Completed campaigns|Swift Messenger scopes)' tests/native-browser-tiers.test.js
node scripts/development/royal-stewardship-rs02.mjs
node scripts/development/royal-stewardship-rs01.mjs
node scripts/development/royal-stewardship-rs01-2k.mjs
```

Inputs are the UTF-8 JSON serializations of the unstyled RCV-01 fixtures after naming them. Compare the accepted project from each actual download in a new indexed editor host. Camera and saved time can differ.

| Buildings | Input SHA-256 | Expected local result |
|---|---|---|
| 100 | `94846b7d93986929302e2a43681e352aa575f999faa9c6c74dce173f5e168c93` | Revision 2 protected by generation 1 |
| 1,000 | `79026495c1340864e9516f901b98f84676746a3377da6f8d7ca29c1652e9685a` | Visible size refusal, Harbor 100 retained |
| 2,000 | `141885c01c51a7180bbfb0186c4d693774d7e15aa1c67d422989508ec1bc1e31` | Same refusal, both raw keys unchanged |

## Findings during development

- A silent no-op storage write previously passed as a success. The new direct test failed first and now rejects the unverified result.
- When a selected checkpoint disappeared during confirmation, a resumed timer initially erased the refusal message. RS-01 caught this. The correction retains the refusal while the accepted city stays unchanged.
- The original test comparator exhausted the 6,000,000-unit geometry budget on a large download. The harness now reopens the file and compares projects using the editor's indexed reader and canonical comparison. No work allowance changed.
- Firefox retained both checkbox values on reload while the editor had reset recovery. A focused reproduction verified that opt-in and replacement consent now reset together. Both are asserted on reload.

## Local results and remaining qualification

All eight focused Node controls and five push-routing checks passed. Independently decoded UTF-8 archives named 港湾 · Île were accepted at 1,048,575 and 1,048,576 bytes. The valid 1,048,577-byte input was refused before storage. Prefix parsing, legacy reads, an absent previous record, equal generations, corruption, interrupted writes, denied reads, quota and ignored writes were covered. Retained history eviction, archive, pixel and artwork budgets passed.

Both browsers passed all three named scenes above. Each browser downloaded 214,227, 2,136,719 and 4,296,091 bytes respectively with exact project matches. Island superseded a queued city and cleared the earlier size warning. Each browser closed and reopened a disposable profile, restored Harbor 100 and Island without rewriting either slot, and kept the selected generation through a delayed decision. Quota errors kept the pair. Disable and Clear cancelled queued writes. Page exit flushed the active revision. A damaged newest slot fell back to Island. Two damaged records preserved the current snapshot and history on refusal. Inaccessible storage remained distinguishable from an empty store.

Both RS-01 suites passed, including malformed and overlapping reads, stale recovery, cross-browser exchange and the waterfront fixture `f5248c847a8bad66dc87418fd80d8da3bac0ddafea5477f8a2ee4b4516bcd518` with lake `e:00000000000000000000000000000002:16704`. No focused case was skipped. The existing hosted Scout journey now also asserts generation identity and damage reporting. The separate large-city browser script is a focused local reproduction.

Full hosted qualification on the published commit remains the acceptance gate. Keep the existing 16 logical Node shards in eight jobs and 23 browser jobs. No worker or timeout changes. Hosted duration and cost remain unknown at publication. Storage can still be cleared externally, and the two keys do not provide transactional locking across simultaneous writers. Large cities still require manual Save.
