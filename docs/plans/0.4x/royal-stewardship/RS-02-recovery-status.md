# RS-02 | Show which city recovery can restore

**I. The Keeper’s Promise** · Implementation authorized 2026-12-11 · [Evidence](../../../development/reports/royal-stewardship-rs02.md)
**Entry** — RS-01 replacement policy agreed. O2 ratified.
**Findings** — D2
**Qualification scenes** — Q02 Q03 Q11

Read the [shared contract and evidence rules](README.md) before work. This guide follows PR #165 at `f66633a8`. Recheck the live branch before relying on symbols or fixture results. All paths below start at the repository root.

## Where to look first

- [`src/native/preview-intelligence.js`](../../../../src/native/preview-intelligence.js) — nwCreateRecoverySlot, decode, inventory, readInfo and write.
- [`src/native/preview-app.js`](../../../../src/native/preview-app.js) — syncRecovery, scheduleRecovery, flushRecovery, restoreRecovery and pagehide.
- [`scripts/development/royal-canvas-rcv01.mjs`](../../../../scripts/development/royal-canvas-rcv01.mjs) — rcv01Fixture provides representative city sizes. Inspect [`tests/native-preview-diagnostics.test.js`](../../../../tests/native-preview-diagnostics.test.js) and [`tests/native-preview.test.js`](../../../../tests/native-preview.test.js) for surrounding coverage.

## What goes wrong

“Enabled” describes a preference. It cannot tell the artist whether closing the tab will lose today's edits. A 100-building checkpoint succeeded in the audit. A 1,000-building city exceeded the 1 MiB limit and the earlier city remained available. That retention is valuable. Keep it and identify it correctly.

## Work in this order

1. Open a 100-building fixture, turn recovery on, wait for a successful write and inspect both slots. Open 1,000 and 2,000 buildings one at a time. Wait past the debounce and verify the real stored bytes and status. Keep the successful portable downloads as controls.
2. Represent the preference, queued revision, last verified generation and latest failure separately. Display city, revision when known, last successful time when known and whether the active content is protected. If a prior session did not store the revision, say unknown. Storage generation is not editor revision.
3. Associate each scheduled write with the intended session and revision. At execution recheck identity. If superseded, discard the stale task and schedule the newest eligible state. Clear obsolete timers on disable, replacement, explicit clear and restore. Do not immediately overwrite the backup being restored.
4. Use the existing UTF-8 byte limit. Check the payload before storage and honor the slot reader's prefix rules. Keep writes to the alternate slot. Never clear the good slot to make room. A failed storage read is not proof of an empty slot. Preserve the existing distinction between missing, damaged and inaccessible data.
5. Advance the protected indicator only after a successful write and validation. Leave a persistent reason plus a portable Save action on failure. Example wording is “This city exceeds local recovery size. Last recoverable city is Harbor. Download the current city.” A later successful write clears the stale warning.

## Boundary and fault tests

Create valid archives whose UTF-8 payloads are 1,048,575, 1,048,576 and 1,048,577 bytes. A permitted whitespace suffix can isolate byte size if the parser accepts it. Confirm validity independently with the archive decoder. Include non-ASCII names. Test exact boundaries against the slot directly as ordinary Save can canonicalize padding.

Inject storage read failure, quota failure during setItem, damaged newest slot, equal generation counters and missing previous slot in a disposable store. Check that read failures produce no writes, the surviving generation restores when valid, and failed replacement cannot clear history. Reopen the browser profile and inspect what is actually recoverable.

**Do not** move to a new storage engine or expand the byte ceiling here. If making persistence claims would require new stored metadata, present a compatibility design first.

## Contract acceptance checklist

- Show whether enabled, last successful city and revision, time, and any failure reason. A retained checkpoint from another city must be distinguishable. Keep manual Save available even if recovery fails.
- Preserve latest and previous valid generations through interrupted writes, invalid content, denied storage and quota errors. A delayed write from an old city must never be reported as current protection.
- **Exit test.** Verify encoded payloads just below, at and above the actual 1 MiB boundary, plus the audit's 100-, 1,000- and 2,000-building controls. Restore both generations where available. Oversize failure is acceptable only with accurate status, safe retention and a visible backup action. This batch cannot claim large-city autosave.

## Required scene checks

| Scene | Action | Required observation |
|---|---|---|
| Q02 · Competing operations | Malformed Open, overlapping reads, delayed Restore, new edit while waiting | No stale confirmation or delayed completion can overwrite newer work. |
| Q03 · Recovery | Boundary bytes, quota failure, interrupted write and previous restore | Visible protected identity, accurate status and usable manual backup. |
| Q11 · Boundaries | Exact and over-limit records, history eviction, archive and artwork ceilings | Valid controls pass. Invalid inputs refuse without partial publication. |

## Hand back the result

Record baseline and candidate SHA, HTML digest, browser versions, fixture, exact actions, expected and observed outcomes, refusal details and affected IDs where applicable. Attach the focused test command and result, retained regressions, remaining risks and applicable CI status. Do not count a skipped test as a pass. If a mandatory check fails, preserve the smallest failing case, isolate the change and leave the batch open. Never weaken an existing test to hide the failure.

[All batches](README.md) · Previous [RS-01](RS-01-protect-world-replacement.md) · Next [RS-03](RS-03-retain-drafts.md)
