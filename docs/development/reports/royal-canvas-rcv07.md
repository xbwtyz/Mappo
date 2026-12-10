# Royal Canvas RCV-07 — The Living Forest

Implemented on the native development branch under the owner's exact persistent-format approval. Local evidence is recorded below; exact published-source hosted qualification and owner visual review remain separate. PR165 stays draft. No merge, release, deployment, RCV05 roads, RCV08 or RCV09 work is included.

## User-visible result

Before this batch, ground, water and buildings had procedural presentation, but there was no saved vegetation/prop distribution. The **Visual detail** tool now paints brush or polygon distributions of oak, pine, shrubs, rocks and existing decorative stamps. Sources have seed, density, cell spacing, weighted variants, scale/rotation ranges, physical clearances, protected-area exclusion and custom exclusion masks. Ordered erasing removes coverage. Inspection can hide a stable visual instance or restore hidden instances. Every edit uses Review, Apply or Cancel and ordinary Undo/Redo.

Vegetation and props are visual detail. Ordinary building/road picking, snapping, collision and access remain physical. Physical display hides scatter; the Vegetation and props checkbox hides its appearance without deleting sources. **Convert using stamp** explicitly places an existing decorative stamp using the normal physical placement pipeline, with its original visual instance suppressed in the same atomic history entry. Placement refusal changes neither layer.

## Persistence and architecture

There is still one portable `.mappo.json` city file. Nonempty scatter sources use owner-approved envelope3, scatter1 and `mappo.canvas-scatter/1`. Physical Schema12 and Palette1 are unchanged. Current-schema envelopes1/2 remain supported; no schema11 migration was introduced. The independently frozen RCV06 build refuses the new envelope atomically (its closed-root parser reports INVALID_INPUT). Save/Open preserves exact sources, suppressions and derived identities. Removing the final source can return to envelope1/2 where the remaining document permits it.

Engine F now contains46 sealed modules. The new validator/evaluator implements the pinned `grid-jitter-1` stream, deterministic within-source spacing and conservative full-canopy/imagery bounds. Stamp imagery uses the existing resource and warp renderer, not per-instance copied resources. Source edits share the accepted document and physical project; instances are derived and never accepted entities. Normal physical edits reevaluate exclusions and retain source references. Stamp retirement cannot orphan a scatter reference.

Source Review reports source/operation/variant/suppression counts, instances, source bytes, incremental archive bytes, estimated history bytes and charged work. Apply independently validates the complete portable document. Conversion independently rechecks the source instance, physical placement and source suppression. Replay retains monotone physical allocation.

## Local verification

- Palette and scatter suite:57 passed,0 failed/skipped/TODO, including12 new RCV07 cases.
- Retained API, editor, imagery, water and preview suites:335 passed,0 failed/skipped/TODO.
- Archive, history/capacity, workbench and routing suites:61 passed,0 failed/skipped/TODO, including an adversarial same-run receipt case.
- Both offline browsers: actual brush paint, polygon erase, custom exclusion, hide/restore, explicit physical conversion, cancellation/refusal, normal picking, Undo/Redo, single-file Save/Open and frozen old-reader refusal.
- Additive rendering probe: exact Node/browser derived rows, stable camera/DPR2 redraws, Physical view parity, built-in and shared illustrated stamp rendering, and the full8192-instance ceiling in both engines.
- The ceiling fixture stores 20664 archive bytes and 19969 history bytes for 97 accepted source records; its derived rows serialize to 1799742 bytes (a representation-size observation, not a JS heap estimate). It adds0 raster bytes. Undo/Redo each stay below4M work. Both browser ceiling Reviews use under767000/2M and Applies under776000/4M.
- Historical engine and RP10 suites:19 distinct cases passed across focused runs. The final frozen-tree rerun passed4/4 checks with0 failures/skips/TODO. A prior long run correctly detected concurrent runtime editing through its exact HTML comparison; that intermediate failure was resolved by freezing the runtime and rerunning, with no guard change. Total distinct targeted Node cases:472.
- Historical candidate/reference seals are preserved through frozen RCV06 builders. New current candidate/reference digests live in the RCV07 candidate file.
- Retained illustrated stamp and RCV02/03/04/06 browser witnesses plus32 RP10 pixel comparisons are retained. See the final checkpoint for completion state and actual observations.

These are local development checks, not a claim that the unpushed tree has earned exact-source hosted qualification. Browser timings are observations under local contention; no timing target or optimization acceptance is asserted.

## Preserved limits and bounds

No existing application or CI limit was increased. Review2M, Apply/history4M, independent6M, shared9216 physical+appearance records,10240 physical relationships,20MiB archive,4194304 decoded pixels and32-entry/16MiB history remain. The proposed new bounds are qualified ceilings, not guaranteed usable capacity for every combination of city complexity and masks:64 sources,512 operations,8 variants/source,128 custom masks,4096 suppressions,131072 evaluated cells,4096 instances/source and8192 total. Work/count excess refuses atomically; there is no silent truncation.

The existing16 Node shards and23 browser lanes remain. RCV07 is additive in both current API lanes and mandatory in the aggregate with exact source/build/run/attempt/input/producer matching. Native qualification wall caps remain30minutes; planner/aggregate5minutes and RP10 journey900seconds remain. No workflow YAML or lane count changed.

## Limits and follow-up

This is static Canvas2D detail. Overlapping independently painted sources may intentionally overlap; spacing is within one source. Conservative circle bounds and full containment in one paint operation can omit valid candidates near joins, irregular masks or large imagery overhangs. Local-priority thinning does not promise maximal packing. Physical edits currently reevaluate the bounded full distribution, so dense cities or complex sources can hit unchanged work limits before count ceilings. Source caches hold bounded derived rows tied to immutable source/project identity; no new raster cache or physical resource ownership is added.

Seeds/cell sizes with hidden identities require a separately reviewed suppression reset before replacement. Names are freely editable. Source key changes are replacement operations. New format saves require this build or a future compatible reader; keep a portable backup when trying the draft. Style-pack scatter exchange, animation/GPU and later batches remain deferred.

Next action: inspect exact-source hosted qualification, then review the visual workflow with the owner before proposing another batch.

## Hosted qualification correction

Run48667778264 passed all16 Node shards but both current API browser lanes stopped at the frozen RCV06 history reader: Git refused the container-owned checkout. The failure occurred before the old-reader refusal check completed. The shared frozen-build helper now explicitly scopes Git trust to the resolved repository and working directory on each read, including historical renderer substitution. It changes neither global Git configuration nor CI limits/workflows. The existing ownership regression now reconstructs both exact RCV06 sealed builds from an unrelated cwd with simulated mismatched ownership and no global configuration; it also proves unscoped Git still refuses afterwards.

Standalone HTML remains byte-identical, so the previously delivered RCV07 copy does not need replacement. Both real browser journeys are rerun under the same ownership simulation. Complete qualification must run on the corrected source, retaining39 workers and all same-run/source gates; earlier successful shards cannot substitute for that exact-source gate.

## Drawn polygon winding correction

A reported five-corner polygon had signed area -507.392464m². The UI retained clockwise click order, while unchanged mask geometry admission requires a counterclockwise outer ring. The editor now copies and normalizes drawn outer rings before validating and appending paint, erase or custom-exclusion polygons. This changes no corner positions, physical geometry, save grammar, work/record limits or import admission rule. Invalid/crossing/degenerate/out-of-bounds/over-limit polygons still refuse.

The exact reported polygon reproduces the original error against the attached90-entity save; normalization passes Review/Apply/Undo/Redo/Save/Open without changing its physical project. The private save is not committed. A focused regression retains only the reported five vertices, checks both directions and unchanged caller coordinates, and proves malformed masks still refuse. The mandatory browser witness now draws clockwise and checks canonical accepted winding; both supported browsers pass. Original RCV07 candidate/reference seals remain immutable and recoverable through frozen builders; current UI candidate/reference identities are additive fields in the existing seal.

## Owner-approved drawing controls

The owner explicitly selected filled live polygon previews with a cursor-following segment, E finishing drawing without Review/Apply, persistent pending paint areas, and north-up built-in pines everywhere. The polygon preview now shows its tentative filled area while the cursor moves. E, Enter and Finish shape finish the clicked outline only; Review and Apply remain separate. Pending brush/polygon paint, erase and custom-exclusion overlays remain after release and Stop drawing. Multiple pending areas remain visible together, in world coordinates. Apply and reload clear them; Cancel returns to accepted sources and clears the local draft. Ordinary Close hides the panel/overlays and retains its unfinished local draft for reopening.

Built-in pine rendering ignores the saved derived angle and points north in existing and newly loaded groves. Its rotation controls display disabled0 with a north-up explanation. Other built-ins and custom stamps retain their rotation. Existing source angle ranges and the deterministic grid-jitter-1 stream, instance IDs/positions, physical conversion rules and portable save grammar are unchanged. This is a presentation/tool change, not a schema migration.

Additive browser evidence checks actual pixels after brush release and a second stroke, preserved earlier areas, clearing on Cancel, live cursor-following polygon pictures, E not opening Review or applying, and disabled pine versus enabled oak rotation controls. The rendering probe requires nonempty pine output and identical pine pixels with stored fixed angles0/90/233. Existing gestures, conversion, replay, save/recovery, ceiling and DPR checks remain mandatory. Original RCV07 and polygon-correction seals remain frozen; new current-UI seal identities are additive.
