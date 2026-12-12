# RS-04 · The Honest Map

The owner approved RS-04 on PR #165 after [RS-03 qualified 33/33](https://github.com/Onyxiadust/Mappo/actions/runs/48928506661). Baseline ae7cb4bad6088cd2d3bf2e40f6ea72962a0b24d2, HTML SHA-256 156c6ac6d029cdc57f5a22a3bba6d6d6dfdbb364d5b5a3b47b295b95a96505f5. Scope covers D3, O4 and Q02/Q05/Q11. Preserve Schema 12, API and envelope versions. No migration, asset rewrites, CI tuning, merge or release. Revert the single batch commit to roll back. Corrected exports already work on the baseline as shown by A.

## Decision before activation

On separate active hosts, add lake e:00000000000000000000000000000002:909 to the 100-building styled RCV-01 fixture. Keep its allocation mark, elevations and ordered square coordinates identical. A opened and saved with water declared. B opened and saved with the lake intact but water undeclared. C failed with UNSUPPORTED_CAPABILITY. The reproducible input fingerprints below use compact JSON before any canonical writing.

| Case | First declaration | Bytes | SHA-256 |
|---|---|---:|---|
| A | waters | 264576 | d5df7f784421d60e4c3d0fc7f751e22e3783a2e2ceed16763a89945fab0fd483 |
| B | palette-city | 264559 | fa13e1138e1487d2549e0aaa20f65140b502c6917c30dd18b30fb1dd1b1dcf00 |
| C | unknown | 264577 | c14a9155bfbee5d602effa01f205a3dc94124f4fef4323131be5bb9a4dbf3ffc |

Normalize B only after all other checks pass. Prepend mappo.waters/1 on a detached envelope, report the addition on Open and independently apply the rule on export. Preserve the input and all existing refusal paths. Risks include accidentally accepting malformed dependencies, silently changing saved content, extra work on large worlds and growth by 17 bytes on compact output. Retain all size limits.

## Ordered capability rules

Read down and left to right within a row. Names use mappo.NAME/1. Minimum means required with content and permitted without it. Exact means present if and only if the named content is present. Existing project, link and metadata validation also applies.

| Order | Name | First format | Rule |
|---|---|---:|---|
| — | No declarations | 1 | Only plain content. Any requiredDomains field is forbidden. Formats 2–8 require a nonempty, unique, ordered list. |
| 1 | waters | 2 | Minimum for a water body. Only this omission on previously supported input is recoverable. |
| 2–3 | bridges, bridge-appearance | 2 | Minimum for spans and their appearance respectively. Even surplus appearance requires bridges and bridges require waters. |
| 4–7 | assets, functional-assets, asset-scale, asset-frontage | 2 | Minimum for definitions or instances, functional definitions, scale and frontage respectively. |
| 8–10 | imagery, image-placement, shared-imagery | 2 | Minimum for inline imagery, placement and resource or reference respectively. |
| 11–15 | palette-city, palette-scopes, palette-paint, palette-brush, palette-updates | 2 | Exact for palette and its scoped styles, fills, strokes and local update resources. Subfeatures require a palette. |
| 16 | image-warp | 2 | Exact for warp on an image placement. |
| 17 | canvas-scatter | 3 | Exact for nonempty scatter. Mandatory in 3. |
| 18 | canvas-appearance | 4 | Exact for nonempty canvas. Mandatory in 4. |
| 19 | canvas-artwork | 5 | Exact for catalogue. Mandatory in 5 and 6. |
| 20 | canvas-matching | 6 | Exact for matching with valid catalogue references. Mandatory in 6. |
| 21 | canvas-preset-updates | 7 | Exact for preset tracking. Mandatory in 7. Validate combined metadata in 8. |
| 22 | canvas-artwork-updates | 8 | Mandatory and exclusive to 8. |

## Result

Open now explains that Mappo added the water declaration in memory and offers the user the option to save a copy. Original bytes remain unchanged. The active archive reader and writer each validate the envelope and collect the water fact during the existing metered bridge pass. The correction never changes project records, reorders the supplied list or adds a persisted diagnostic. Removing the last lake from a water-only document returns it to format 1. Undo restores format 2.

The [candidate build record](../metrics/royal-stewardship-rs04-candidate.json) identifies the commit introducing this report on [PR #165](https://github.com/Onyxiadust/Mappo/pull/165). HTML SHA-256 `553b19d1d99b292fd9c7ad32475f5f344d441c31d102118643c342c66bc285c8`, 2,137,274 bytes. The RS-03 preview and renderer comparison remain pinned to the previous commit. Local results are separate from the [hosted gate](https://github.com/Onyxiadust/Mappo/pull/165/checks), pending at publication.

| Check | Observed on the candidate |
|---|---|
| Q02 | Chromium 141.0.7390.37 and Firefox 153.0 refused C without a discard prompt and kept the same edited project, revision and history with one Undo. RS-01 overlapping reads, intervening edits, the 2K reopen and RS-02 delayed recovery passed. RS-03 drafts survived review and cross-browser replay. |
| Q05 | The raw B object encoded to the exact canonical bytes of A. Opening B reported the addition once. Both browser directions completed Save → Open → Save and a return trip for B (264,576 bytes after correction) and format 8 (29,450 bytes). Compared all parsed fields including IDs, relations, ordered polygon points, image data, workspace and tracking. Only savedAt and entity/relation record ordering were excluded. A and corrected downloads opened without a notice. |
| Versions | Valid 1–8, minimum surplus, absent and extra declarations, unknown names, duplicates, dependency order, contradictory workspace and removal with Undo/Redo were checked. Existing bridge, shared image and warp tests passed. The format 3–8 examples include scatter, appearance, catalogue, matching and both kinds of update tracking. |
| Q11 | The omitted declaration fixture padded to exactly 20 MiB opened. One more byte refused before publication. Exact 9,216 entities, 10,240 relationships and 4,194,304 pixels passed and their overflows refused. Near-limit RP-10, history eviction and catalogue ceilings passed. A compact output with insufficient room for the extra 17 bytes remains subject to the original Save ceiling. |

## Reproduction

Use [the fixture builders](../../../scripts/development/royal-stewardship-rs04-fixtures.mjs) for A/B/C and the version controls. Serialize the raw variants with JSON.stringify and UTF-8. To reproduce the original failure use the baseline host with those bytes. A is the expected corrected document for B.

```sh
npm run build && npm run verify
node --test tests/native-waters.test.js
node --import ./scripts/development/native-current-tests.mjs --test tests/native-world-archive.test.js tests/native-imagery.test.js
node --import ./scripts/development/native-current-tests.mjs --test --test-name-pattern='^Royal Two Thousand: approved9216' tests/native-world-structure.test.js
node --test --test-name-pattern='^Default F is the exact qualified candidate|^RP-10 renderer parity requires immutable reference|^RP-10 archive and combined|^RP-10 decoded pixel|^RP-10 history boundary|^RCV-09A pack preparation|^(Push routing|Ordinary push routing|Completed batches|Completed campaigns|Swift Messenger scopes)' tests/native-{current-engine,palette-rp10,workbench,browser-tiers}.test.js
for step in rs01 rs01-2k rs02 rs03 rs04; do
  node scripts/development/royal-stewardship-$step.mjs || exit 1
done
```

The four Node commands passed 99, 73, 1 and 11 checks respectively, with no skips. All five offline journeys passed in both browsers. Local Playwright needed its executable path set to the installed Chromium, including the persistent profile launch for RS-02. The initial attempt without that profile override failed before launch.

A separate diagnostic forcing every legacy import in native-waters onto the current engine yielded 98/99. The historical format 2 refusal control explicitly loads the old format 1 reader. Substituting the current reader made the same assertion fail on untouched ae7cb4b. The normal command retains the historical reader and all four RS-04 tests import the active engine directly. Those four also passed under forced substitution. No historical assertion was changed.
