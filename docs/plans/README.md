# Mappo Development Roadmap

> **Status and planning only.** New feature implementations and merges require separate owner approval.

[Home](../../README.md) · [Published 0.2.0 notes](../releases/v0.2.0.md) · [Completed 0.2 roadmap](../history/0.2/README.md) · [Agent policy](../contributing/development-rules.md)

## Active development — MappoStudio / New World (0.4.0-dev, Schema 12)

The current development line is `feature/new-world-native-foundation` (draft PR #165), API 0.43.0 development candidate / native Schema 12. Royal Roadbuilder qualified on c93fc47b8791847db333504d8a3b1a1c188c222c; version closeout 4e1dbc6126e53373ddce59019ad9bb1c02a7b5ab qualified. [Great Reconciliation](0.4x/great-reconciliation.md) GR-5 consolidates all 118 clause dispositions; documentation qualification pending. [Royal Cartography](0.4x/royal-cartography.md) is closed and ratified; bounded optimized editor default qualified at `e0cf7bedd3bf92e779396d543ca63ca1e6fa1862`. [Royal Protection](0.4x/royal-protection.md) closed, RP-1/2 qualified at `8f3e1725eeb9eb17316d0734a40428688c6b6aad`. [Royal Lands](0.4x/royal-lands.md) closed on exact-head workflows and owner continuation. [Royal Law II](0.4x/royal-law-ii.md) RW-1A submitted. The full New World acceptance scope remains the 0.4.0 gate, not any single campaign. Owner connectivity interpretation and two-generation recovery qualified; remaining A obligations/B proofs and separate final acceptance/merge/release approvals remain open.

[Royal Renaissance](0.4x/royal-renaissance.md) · [Royal Instruments II](0.4x/royal-instruments-ii.md) · [Operation Fireproof](0.4x/operation-fireproof.md) · [Connected road width reconciliation](0.4x/connected-road-width-reconciliation.md)

The following earlier milestones and [0.2.x planning index](0.2x/README.md) are historical references, not the active roadmap.

## Mappo 0.1.0 — First stable release (historical)

**0.1.0** was prepared from the merged Dev 4f baseline. The complete 0.1 feature-development series is on `main`.

| Area | Merged work |
| --- | --- |
| Initial city generation through 3E | Morphologies, city outlines, roads, plots, buildings, water/terrain, districts and fortifications |
| UI overhaul 1–7 | Modular responsive workspace and Inspector, browser QA |
| 3F | Property-first inspection, linked buildings, independent custom identities |
| 3G | Building footprint preview/validation, atomic Apply and scoped Undo/Redo |
| 3H | Manual building placement, replacement, deletion, history |
| 3I | Property boundary and plot-divider editing, safe Apply and history |
| Dev 4a | Property deletion and restoration |
| Dev 4b | Map interaction, selection focus, mobile polish |
| Dev 4c | Precision nudges, keyboard shortcuts, live measurements |
| Dev 4d | Inspector area/frontage facts and targeted validation diagnostics |
| Dev 4e | Clear all buildings from a property and contextual structural history |
| Dev 4f | Layer presets, PNG export and customizable download filenames |

Historical implementation artifacts and QA notes are retained in [`docs/history/`](../history/) and `dist/`. Legacy saved-project fixtures remain protected; project schema remains 9.

## Mappo 0.2.0 — 2D City Designer (published)

**Complete:** 0.2A–G and H1–H5 were merged through [PR #91](https://github.com/xbwtyz/Mappo/pull/91); [v0.2.0](https://github.com/xbwtyz/Mappo/releases/tag/v0.2.0) was published after [exact-main CI](https://github.com/xbwtyz/Mappo/actions/runs/44960254289). v0.1.0 remains archived; civic sites and 3D are future proposals only.

[0.2H release plan](../history/0.2/release/milestone-0-2h-release-plan.md) · [Master 0.2 roadmap](../history/0.2/README.md) · [0.2E detailed plan](../history/0.2/properties/milestone-0-2e-property-design.md) · [0.2F detailed plan](../history/0.2/buildings/milestone-0-2f-building-design.md) · [0.2G desktop workspace plan](../history/0.2/workspace/milestone-0-2g-desktop-ui.md) · [0.2D closeout](../history/0.2/roads/milestone-0-2d-road-ux-plan.md).

### Why the dependency matters

0.2E and 0.2F established the parcel and building workflows the new UI must support. In 0.2G, Generation/Add/Roads is now the canonical desktop workspace while the existing engine, edit sessions and transaction rules remain authoritative. G4 verified cross-editor compatibility, offline operation and browser behavior. H1/H2 secured release gating and historical migrations. H3 [measured the worker-supported road editor](../history/0.2/release/h3-performance-audit.md), merged as PR #89, and issues #44/#46 were closed after owner approval with remaining limitations documented. H4 is the [merged final desktop QA](../history/0.2/release/h4-release-qa-report.md); the [H5 release-candidate review](../history/0.2/release/h5-release-candidate-report.md) preserves pre-publication evidence for the now-published v0.2.0. Desktop and laptop browsers with mouse, trackpad, and keyboard are the support target starting in 0.2G.

All new feature changes require scoped design, a branch, passing full Node/Chromium/Firefox CI, byte-identical standalone output and separate owner merge approval. A future data schema change requires its own approved design, but **support for every older save is optional in future releases**; current v0.2.0 migration code remains. Issues [#44/#46](../history/0.2/release/h3-performance-audit.md) were closed after performance review; [#79](https://github.com/xbwtyz/Mappo/issues/79) remains open. The [AI-agent rules](../contributing/development-rules.md) govern future work. No next milestone has been approved.

Earlier roadmap versions and planning branches retain their historical meanings; the **current** milestone labels above are authoritative for new work.

Royal Lands: RL-1 corrective Scout qualified at `f6d3d5cd8b1f90e6b4dff502c876a09bea6454f4`; RL-2 polygon authoring submitted, API 0.38.0; qualification pending. Next RL-2B Royal Census of Lands; hierarchy remains deferred.

Royal Lands: RL-2 Scout qualified at `83bc2b7a70d873ce5409a8e08e21ba0720fef767`; RL-2B Census submitted, API 0.39.0; qualification pending. Next RL-3 Royal Surveyors.

Royal Lands: RL-2B qualified at `a598b3a6de084d064a31a55cc8ff193ce0a3e102`; RL-3A administrative links submitted; RL-3B merge/shared-edge proof next, then RL-4 Living Canvas.

Royal Lands: RL-3A qualified at `9fbf48fbff3550c33de3128724dd707b1b527350`; RL-3B land consolidation submitted; RL-4 Living Canvas next.

Royal Lands: RL-3B qualified at `3598513f6e6c31a066113103bbfc3d48b23c3e80`; RL-4A Living Canvas map drawing submitted; RL-4B graphical boundary editing and UI qualification next.

Royal Lands: RL-4A qualified at `33238de48234c9c367f803c1dce328780781d95a`; RL-4B Royal Sculptor submitted, then Royal Lands closure and RW-1 Royal Law II.

Royal Law II: RW-1A authority audit submitted, API 0.42.0. RW-1B scope impact proof next.

Owner acceptance detour RL-A1: Insert submenu and independent container transforms submitted; Royal Law II RW-1B paused.

Royal Renovations: [RR-01 Royal Inspection and defect register](0.4x/royal-renovations.md) opened after Operation Heresy qualification; owner manual acceptance pending. Royal Law II remains suspended.

Royal Renovations / Royal Unification: exact runtime `684b9f239e2c90ec06817dcda882f02542a0e456` qualified Scout 47290920783 (19/19), Sentinel 47290920626; [Inspection II playable build](https://github.com/xbwtyz/Mappo/actions/runs/47290920783/artifacts/15818784115) and [focused checklist / remaining obligations](0.4x/royal-renovations.md#royal-inspection-ii--consolidated-qualification-and-owner-acceptance-gate). All five revised batches are automatically qualified; owner inspection/acceptance pending. No full Inquisition, merge, release or Law II resumption authorized.

Royal Renaissance II: Royal Diagonals exact runtime 6197e00 qualified Scout 47297149766 (19/19), Sentinel 47297149926. [Playable build](https://github.com/xbwtyz/Mappo/actions/runs/47297149766/artifacts/15822661490). Owner reported all green; continue [ten-operation Renaissance II plan](0.4x/royal-renovations.md#royal-renaissance-ii--approved-continuation). P1 Royal Passage admission audit and behavior-preserving policy consolidation submitted; qualification pending. No Law II resumption or Inquisition dispatch.
