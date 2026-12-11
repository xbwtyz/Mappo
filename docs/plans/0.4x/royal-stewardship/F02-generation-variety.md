# F02 | Separate seed variety from generator redesign

**Deferred follow-up** · Deferred proposal, outside RS-01–14
**Entry** — Separate product decision after stability work.
**Findings** — G3
**Qualification scenes** — Dedicated seed comparison below

Read the [shared contract and evidence rules](README.md) before work. This guide follows PR #165 at `f66633a8`. Recheck the live branch before relying on symbols or fixture results. All paths below start at the repository root.

## Where to look first

- [`src/native/engine/town-generator.js`](../../../../src/native/engine/town-generator.js) — NW_GENERATOR_VERSION, NW_TOWN_PRESETS, nwGenRandom and nwGenerateTown.
- [`src/native/engine/preview-host.js`](../../../../src/native/engine/preview-host.js) — namespace creation and generate. [`tests/native-town-generator.test.js`](../../../../tests/native-town-generator.test.js) contains historical controls. Verify the loader selected for each run.

## Question to answer

If two cities have different entrance locations but identical streets and repeating building sizes, the seed changed the data without changing much of the visible layout. Decide whether the owner wants better building variation, new street patterns or both. Those are different projects.

## Establish a reproducible baseline

1. Run city mode at the large preset for seeds 0 through 31. Hold the project name, world namespace and allocation namespace fixed in the isolated generator test. Repeat each seed twice and compare canonical outputs. Do not use randomly assigned IDs or timestamps as evidence of variety.
2. Count distinct complete projects, distinct geometry for ordered road, junction and parcel records, and ordered (building width, height) sequences. Compare adjacent pairs, repeated four-house groups and width-to-height correlations. Save representative images with identical zoom and appearance. Run roads-only separately because its bends use different inputs.
3. The audit found 32 distinct projects, one street-and-parcel layout and four full size sequences. Inspect the low bits used for modulo choices and the number of random draws per building. Changing a selection method can change every later draw in the sequence.
4. Preserve version-1 reference outputs for small, medium, large and roads-only. If authorized later, propose a versioned appearance-variety experiment with fixed stable streams for independent attributes. Do not silently change old seeds. Keep native saves authoritative rather than regenerating accepted geometry on Open.
5. Before implementing a new layout grammar, ask for representative visual goals, street connectivity, parcel access, density, water interaction and generation time targets. A more varied set of house heights cannot satisfy an organic-network request.

**Decision.** Present version-1 repeatability, variation counts, distribution and visual comparisons, invalid geometry or access failures and cost. Agree on quantitative improvement before adopting a new algorithm. Preserve all prior reference outputs. This proposal confers no authority to change generator version, defaults or saved projects.

[All batches](README.md)
