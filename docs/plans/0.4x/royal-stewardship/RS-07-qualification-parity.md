# RS-07 | Prove which code and behavior the tests cover

**III. The Proving Ground** · [Approved 2026-12-11](../../../development/reports/royal-stewardship-rs07.md)
**Entry** — Plan early. Integrate after I and II and before RS-08.
**Findings** — A3, T3
**Qualification scenes** — Q05 Q11 Q12

Read the [shared contract and evidence rules](README.md) before work. This guide follows PR #165 at `f66633a8`. Recheck the live branch before relying on symbols or fixture results. All paths below start at the repository root.

## Where to look first

- [`scripts/development/native-playable.mjs`](../../../../scripts/development/native-playable.mjs) and [`scripts/development/native-standalone.mjs`](../../../../scripts/development/native-standalone.mjs) — currentEngineInventory, buildPlayable, buildNativePreviewGraph and verifyNativePreview.
- [`scripts/development/native-current-test-loader.mjs`](../../../../scripts/development/native-current-test-loader.mjs) and [`scripts/development/native-current-tests.mjs`](../../../../scripts/development/native-current-tests.mjs) — compare loader-based imports with direct Node imports.
- [`scripts/development/native-current-evidence.mjs`](../../../../scripts/development/native-current-evidence.mjs), [`scripts/development/native-successor-regression.mjs`](../../../../scripts/development/native-successor-regression.mjs) and [`.github/workflows/native-successor.yml`](../../../../.github/workflows/native-successor.yml) — follow plan, worker, upload and aggregation. Start with [`tests/native-successor-regression.test.js`](../../../../tests/native-successor-regression.test.js).

## The mistake to avoid

A test importing a file under src/native may load the outer implementation when run directly. The current test loader can redirect that same import to Engine F. The standalone build resolves by manifest and joins sources. You cannot establish parity by reading the import statement alone. Likewise a tier named Grand need not include every Scout journey.

## Work in this order

1. Pick a small case with an independent expected result. Use the missing water declaration from RS-04 and an unrelated legal city. Run the case through direct imports, the actual registered loader and the mounted artifact. Capture resolved module path, content hash, any adapter, returned result and accepted state after refusal. Mark historical controls explicitly.
2. Trace the builder from preview-app.js through the current manifest. Compare every resolved runtime dependency with the expected source. Record any loader shim, including the special geometry wrapper. Check declared names and collisions before concatenation. Do not mistake an intentional wrapper for a byte-identical implementation.
3. Enumerate actual required scenarios by feature and browser. Read currentBrowserLanes for each tier and the corresponding reducer. At entry Scout included 23 current browser lanes while Grand used separate core and large coverage. Compute which required claims lack evidence in each tier. A lane count is not a behavior inventory.
4. Define one evidence row per claim, browser and build. Include required input digest, operation, positive witness, refusal witness, expected output, observed result, run, attempt, scenario, tier and reason if absent. A required row with no evidence remains missing. Prevent a second copy of a passing row from replacing another row.
5. In disposable test data remove one required scenario, alter a source hash, swap an engine, mix attempts and provide a historical-only result. Each must fail for the expected reason. Test declared omissions separately. Do not mutate hosted artifacts or simulate passed remote checks.
6. Verify HTML identity with two clean builds, startup offline, public API discovery and current handbook links. Keep frozen prior builds intact. If a new gate requires a workflow change, document the exact routing impact and obtain the applicable authorization first.

## Example of one usable row

For “failed file Open keeps the city,” the witness must capture the original document ID, accepted content digest and Undo count, submit a malformed file, record the refusal and compare all three values afterward. A rendered alert alone cannot establish that the city survived.

**Hand off to RS-08** an inventory of what the timing harness actually executes. If Node and the mounted artifact disagree, isolate resolution, initialization order and input normalization before changing a test expectation.

## Contract acceptance checklist

- Map each required behavior to active source, compiled HTML, historical comparison, browser, test, tier and omission. Identify which results Scout and Grand each supply. Require the necessary union for the claim being made.
- **Exit test.** A deliberately mismatched artifact, omitted required behavior, wrong graph and old-only passing result cannot receive current-build credit. Exercise a missing binding or duplicate symbol in a disposable build fixture. Verify reproducible HTML, fresh offline startup, API handbook closure and rollback identity. Keep the existing compiler unless separately authorized.

## Required scene checks

| Scene | Action | Required observation |
|---|---|---|
| Q05 · Exchange | Load domain variants, transfer both ways between browsers, compare prior accepted fixtures | Content, dependencies, identity and versions remain intelligible and lossless. |
| Q11 · Boundaries | Exact and over-limit records, history eviction, archive and artwork ceilings | Valid controls pass. Invalid inputs refuse without partial publication. |
| Q12 · Continuous session | Open, edit access, move water, alter artwork, paint, cancel replacement, export, Undo/Redo and reopen in the other browser | No restart between editing steps. Verify accepted state, pending work, protection, restored content and final appearance. |

## Hand back the result

Record baseline and candidate SHA, HTML digest, browser versions, fixture, exact actions, expected and observed outcomes, refusal details and affected IDs where applicable. Attach the focused test command and result, retained regressions, remaining risks and applicable CI status. Do not count a skipped test as a pass. If a mandatory check fails, preserve the smallest failing case, isolate the change and leave the batch open. Never weaken an existing test to hide the failure.

[All batches](README.md) · Previous [RS-06](RS-06-roads-and-limits.md) · Next [RS-08](RS-08-benchmark-baseline.md)
