# RS-04 | Match archive declarations to actual city contents

**II. The Honest Map** · [Approved 2026-12-11](../../../development/reports/royal-stewardship-rs04.md)
**Entry** — Preservation policy from RS-01 and O4.
**Findings** — D3
**Qualification scenes** — Q02 Q05 Q11

Read the [shared contract and evidence rules](README.md) before work. This guide follows PR #165 at `f66633a8`. Recheck the live branch before relying on symbols or fixture results. All paths below start at the repository root.

## Where to look first

- [`src/native/engine/world-archive.js`](../../../../src/native/engine/world-archive.js) — nwArchiveEnvelope, nwArchiveParse, nwEncodeNativeDocument and nwDecodeNativeDocument.
- [`src/native/engine/preview-host.js`](../../../../src/native/engine/preview-host.js) — nwHostWaterDocument, nwAppearanceDocumentCapabilities, stage and save. Check [`src/native/waters/water-document.js`](../../../../src/native/waters/water-document.js) for domain names.
- [`scripts/development/royal-canvas-rcv01.mjs`](../../../../scripts/development/royal-canvas-rcv01.mjs), [`tests/native-waters.test.js`](../../../../tests/native-waters.test.js), [`tests/native-world-archive.test.js`](../../../../tests/native-world-archive.test.js) and [`docs/api/0.71.0/reference.md`](../../../../docs/api/0.71.0/reference.md). Check which graph each test actually loads.

## Why a declaration matters

A reader looks at requiredDomains to decide if it understands the file. A palette city can contain a lake without declaring water. A reader cannot safely infer support from that incomplete list. Schema 12 describes the world. Envelope versions 1–8 describe the portable document around it.

## Reproduce a one-variable failure

1. Clone the document from rcv01Fixture(100, true). Confirm formatVersion 2 and retain the valid palette fields. Add one authored waterBody using the next ID from its allocation namespace. Increment the namespace high-water mark. Use a square lake from (90000, 90000) to (90010, 90010), elevation zero, no holes.
2. Prepare three copies. Prepend mappo.waters/1 to the required domains of A. Leave the original palette declarations in B. Prepend an unknown domain in C. Open each on a separate active editor host and inspect the actual bytes after Save.
3. The audit found that A kept its lake, B kept its lake and its incomplete list, and C was refused. Check that B is the only intended change. An invalid ID or broken polygon would test another boundary.

## Work in this order

1. Write a small decision table for each supported feature and envelope. Record minimum version, dependencies, canonical order, required presence and whether a declaration without content is legal. Some entries enforce equivalence, others only require a minimum. Do not turn all of them into one equality test.
2. Inspect existing metered entity passes for bridge and imagery checks. Gather the water fact during a suitable existing pass. Keep the independent reader and writer checks. Do not let a writer silently drop an unsupported field or sort a declaration into an invalid dependency order.
3. For the known missing declaration, propose a lossless, explicitly reported normalization of the detached document where compatible. Validate everything else before accepting it. Do not modify original bytes on disk. Refuse unknown capabilities. If compatibility cannot be maintained, stop before activating a breaking rule.
4. Exercise plain, palette, water, bridge, shared image, warp, scatter, matching and update metadata combinations using valid fixtures for their respective versions. Include duplicates, unknown entries, incorrect order, deleted last feature, and contradictory content. Compare declared and actual data using independently constructed expected values.
5. Perform Save → Open → Save in both browser directions. Compare parsed fields, ordered polygon coordinates, entity and relationship identity, asset bytes and declared domains. Allow savedAt and documented canonical ordering differences only. Verify the second normalized export needs no further correction.

**Failure rule.** A new inability to read a previously valid supported file, a missing lake, an unknown domain being stripped, or a work-limit regression blocks adoption. Keep the before/after fixtures and name the exact differing field.

## Contract acceptance checklist

- Derive required capabilities from content at admission and export. Exercise every supported envelope version with valid, missing, extra known and unknown required domains. Never accept an unknown required capability by dropping its contents.
- **Exit test.** Repeat the audit's palette-format-2 lake without its water declaration. Preserve legitimate prior content and emit a correct declaration through a documented compatible route. If a lossless route cannot be proven, present the compatibility decision before changing admission. Verify malformed refusal leaves the active world intact. Exchange files both ways between browsers and compare identities, geometry, relations, assets, workspace and metadata with explicit allowances for save time and canonical ordering.

## Required scene checks

| Scene | Action | Required observation |
|---|---|---|
| Q02 · Competing operations | Malformed Open, overlapping reads, delayed Restore, new edit while waiting | No stale confirmation or delayed completion can overwrite newer work. |
| Q05 · Exchange | Load domain variants, transfer both ways between browsers, compare prior accepted fixtures | Content, dependencies, identity and versions remain intelligible and lossless. |
| Q11 · Boundaries | Exact and over-limit records, history eviction, archive and artwork ceilings | Valid controls pass. Invalid inputs refuse without partial publication. |

## Hand back the result

Record baseline and candidate SHA, HTML digest, browser versions, fixture, exact actions, expected and observed outcomes, refusal details and affected IDs where applicable. Attach the focused test command and result, retained regressions, remaining risks and applicable CI status. Do not count a skipped test as a pass. If a mandatory check fails, preserve the smallest failing case, isolate the change and leave the batch open. Never weaken an existing test to hide the failure.

[All batches](README.md) · Previous [RS-03](RS-03-retain-drafts.md) · Next [RS-05](RS-05-warped-artwork.md)
