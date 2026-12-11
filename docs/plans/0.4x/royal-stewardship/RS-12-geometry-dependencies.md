# RS-12 | Remove rendering dependencies from shared geometry

**V. The Workshop** · Implementation proposal, no authority to start
**Entry** — Integrated I–IV behavior and timing evidence.
**Findings** — A1
**Qualification scenes** — Q05 Q06 Q09 Q10

Read the [shared contract and evidence rules](README.md) before work. This guide follows PR #165 at `f66633a8`. Recheck the live branch before relying on symbols or fixture results. All paths below start at the repository root.

## Where to look first

- [`scripts/development/native-playable.mjs`](../../../../scripts/development/native-playable.mjs) and [`scripts/development/native-standalone.mjs`](../../../../scripts/development/native-standalone.mjs) — reproduce the real module selection.
- [`src/native/engine/world-scatter.js`](../../../../src/native/engine/world-scatter.js), [`src/native/engine/preview-renderer.js`](../../../../src/native/engine/preview-renderer.js) and [`src/native/engine/world-structure.js`](../../../../src/native/engine/world-structure.js) — projection, mesh construction and bounds.
- [`src/native/engine/world-water.js`](../../../../src/native/engine/world-water.js), [`src/native/engine/world-archive.js`](../../../../src/native/engine/world-archive.js), [`src/native/engine/world-geometry.js`](../../../../src/native/engine/world-geometry.js) and [`src/native/engine/world-relationships.js`](../../../../src/native/engine/world-relationships.js) — inspect the reverse imports. Check [`src/native/engine/manifest.json`](../../../../src/native/engine/manifest.json) and [`tests/native-current-engine.test.js`](../../../../tests/native-current-engine.test.js) before changing module membership.

## What the cycle means

Two modules belong to the same strongly connected component when each can reach the other by following imports. The audit found 23 mutually reachable modules. For example the archive needs scatter validation, scatter needs a mesh builder from the renderer, the renderer needs water, and water imports archive limits. A change to drawing can therefore affect code that only wants to validate a save.

## Measure before moving code

1. Start at preview-app.js. Apply the same file resolution rules as buildPlayable for every relative import before recording the edge. Collapse duplicate edges and visit each selected path once. Do not include the frozen rollback tree as live code.
2. Compute reachability from each module or use a standard strongly connected components algorithm. Group modules with mutual reachability. Save sorted members and directed edges, including imports from domain code into preview modules. At the audit head there were 110 reachable modules, 607 directed pairs and one group of 23. Recalculate at entry.
3. Identify the smallest reverse dependency whose removal changes the graph. Recompute on a disposable graph with that edge removed before changing source. Record the predicted result. A traversal's count of back edges does not equal the number of connected groups.

## Extraction sequence

1. Reuse the pure projection behavior established by RS-05. Separate mesh construction and coordinate math from canvas creation, painting, caches and DOM access. Keep operations, rounding, error classifications, deterministic ordering and meter charges unchanged. Prefer an appropriate existing independent module where one exists.
2. Move consumers to the same mathematical definition without making a pure helper import the renderer indirectly. Check standalone concatenation for duplicate declarations. Keep compatibility exports only where needed and verify they do not recreate the cycle.
3. Examine the water-to-archive dependency for a shared limit. Move only a genuinely common constant to a lower-level authority. Preserve exact values. Re-run graph and behavioral checks after each cut. Leave broader orchestration alone unless separately justified.
4. If a new module is necessary, identify manifest hashes, active inventory counts, loader mappings, metadata and tests affected before editing. Follow the maintained graph registration process. Do not edit a frozen reference or relax a seal merely to make the build run.
5. Compare live graph, input digests, admission outcomes, IDs, canonical files, water contacts, scatter pixels, work counts and replay. Exercise pure scatter evaluation without a DOM or renderer import. Build and open the real HTML in both browsers.

**Acceptance nuance.** If earlier work already shrank the audited cycle, name the earlier change and demonstrate that its gain survives. Otherwise require a smaller mutually reachable group. Reducing the module count by merging large files, moving paths or excluding files from measurement earns no credit.

## Contract acceptance checklist

- Move pure projection helpers and shared limits toward dependency-free modules. Separate validation orchestration from low-level geometry where evidence supports it. Preserve the public API and single-file behavior.
- **Exit test.** Recompute the active import graph against the audit's 23-module mutually dependent group and the actual entry baseline. Require a smaller group than entry, or demonstrate that earlier batches already achieved the reduction and preserve it. Scatter math must run without importing a renderer. No new domain-to-view imports. Compare admission decisions, canonical saves, seeded placements, pixels and both browser builds. Merely renaming or combining files earns no credit.

## Required scene checks

| Scene | Action | Required observation |
|---|---|---|
| Q05 · Exchange | Load domain variants, transfer both ways between browsers, compare prior accepted fixtures | Content, dependencies, identity and versions remain intelligible and lossless. |
| Q06 · Warped stamp | Pan, rotate, zoom, exclude, save, reopen, undo and redo | Conservative bounds, no edge disappearance, no unexplained rearrangement. |
| Q09 · Connected 2K | Direct and coordinated move, zero/three/four/five distant lakes, 11 waterfront actions | Distinguish externally composed inputs from ordinary user sequences. Preserve true refusals. |
| Q10 · Illustrated 2K | Functional access, bridges, water, scoped imagery, warped roof, painted ground, scatter, fitted/local cameras | Exercise cross-system behavior, startup, save, replay, navigation, hit tests and memory. |

## Hand back the result

Record baseline and candidate SHA, HTML digest, browser versions, fixture, exact actions, expected and observed outcomes, refusal details and affected IDs where applicable. Attach the focused test command and result, retained regressions, remaining risks and applicable CI status. Do not count a skipped test as a pass. If a mandatory check fails, preserve the smallest failing case, isolate the change and leave the batch open. Never weaken an existing test to hide the failure.

[All batches](README.md) · Previous [RS-11](RS-11-navigation-and-memory.md) · Next [RS-13](RS-13-editor-lifecycle.md)
