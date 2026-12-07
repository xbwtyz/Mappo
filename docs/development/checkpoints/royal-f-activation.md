# F becomes the maintained development engine

Owner approved F activation review and then retirement of superseded maintained paths with one frozen rollback. This checkpoint records implementation; hosted exact-head qualification is pending until its combined gate passes. No merge, release, deployment or archive-ref changes.

## Ownership and identity

`src/native/engine/` is the sole maintained F graph. All 43 modules were moved byte-for-byte from `src/native/inactive-f/`; the immutable inventory retains its original inactive provenance. The normal build's separate `current-engine.json` declares `engine: royal-f`, `active: true` and binds the source, artifact, inventory and rollback hashes. There is no runtime engine selector.

| Artifact | SHA-256 |
| --- | --- |
| Default F, 1,167,489 bytes | `b0ae4b0dda9a04e82a1984988b5ce067c1cf9ca9f1569d8a3100a4cdbce4472e` |
| Frozen pre-F rollback | `84e50b8eaa7383a0816fd8419ec86daa6c26a320015f0850dde45e68fd84d2d3` |
| Historical E compiler control | `98940d4d2fe71232c552b66cffa0b04b8c68c383f0704be513e01a2b5ea59ceb` |

`npm run build`, `npm run verify` and the existing standalone CLI now select F. Root UI modules are shared. Root pre-F kernel modules remain frozen historical test support: the optimization tournaments deliberately compare independently switchable historical features. They are not the default app. The sole preserved pre-F version includes its reference source and `rollback/MappoStudio-before-F.html`; open that file directly for rollback. Do not maintain features in the reference kernel.

## Bounded retirement and coverage

The 43-module E graph and its two metadata files have been removed from the branch. `native-history-reference.mjs` loads and validates their original hashes from immutable ancestor `a3a336266f4729358dd95a8a96e72f2ed9e9c131` when historical regression tests need that control. It publishes a hash-verified graph atomically in the ignored test cache and exposes a generated link at the old test path. Parallel tests share the same module URLs, fault observer and branded diagnostic reader. This cache survives until checkout cleanup; it is neither maintained source nor a playable selector. Full Node checkouts retain the ancestor. No historical test registration was removed, skipped or weakened.

The complete current browser matrix replaces 13 superseded/duplicate worker assignments with five: general editor Scout in both browsers, one API worker per browser and one blocker worker per browser. API workers retain thirty 2K operation lifecycles, two mixed-copy viewport lifecycles and two actual Cancel/Apply/Undo/Redo control witnesses. Blocker workers retain sparse copy and exact road-width step 19 after eighteen mixed edits. Every current receipt must be active F and match the default artifact, source, run, attempt, browser, input hashes and unchanged budgets; the aggregate rejects missing or duplicate workers. General Scout now mounts F and keeps all nine editor witnesses and required rotation witnesses. Grand remains opt-in with its four existing lanes.

Historical browser producers and receipt falsification tests remain test support. Their worker assignments no longer run in current qualification. The detached rectangle contender and its experiments are untouched. Ordinary pushes retain fast change-relevant checks; completed activation batches use `[native-activation]` and the complete native suite.

Additional current coverage runs the existing geometry, relationship, structure, access and archive laws against F through a test-only resolver, separate from the original historical-control tests. The default F blocker producer is exercised end-to-end through a Node public-API protocol test; hosted Playwright qualification still supplies actual browser evidence.

## Unchanged boundaries

Review 2M; Apply and replay 4M; preparation 6M; search 1.4M plus 600k proof reserve; 9,216 entities; 10,240 relations; 32 history entries and 16 MiB; archive 20 MiB/depth 64/1.2M values/token 4,096; facts 8,192/2 MiB; numeric cache 2,048. No limit was raised. Sparse copy remains close to its 4M Apply ceiling, and 2K history can retain only one entry under the byte cap. This does not claim arbitrary 2K maps or release readiness.

## Activation adapter correction

The first activation run passed all five actual browser workers, but five Node shards failed because the archived-E adapter removed two paths still read by frozen tests and supplied a diagnostic reader from a different module instance. The correction restores those paths through the ignored archive cache and binds historical callers to the archived graph's actual diagnostic module. It does not accept unbranded diagnostic payloads or alter historical assertions. All F source modules, the default artifact and engine limits remain unchanged. The corrected exact head requires a fresh complete activation run.
