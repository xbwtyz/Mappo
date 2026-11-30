# Royal Handoff — Operation New World / S12-0 The Great Audit

**Checkpoint:** 2026-11-29. Planning complete; owner authorized all seven read-only audit batches and docs-only checkpoint commits. GA-01 through GA-07 preliminary audits archived. All 113 historical decisions traced. Final qualified baseline reconciliation and concrete native implementation contract remain outstanding. This handoff is for the next assistant conversation, not an implementation authorization.

## Binding owner directive — 2026-11-29

**At no time during Schema 12 development are we to be concerned with migration of Schema 11 or older saves.** See [amended constitution](../schema-12-constitution.md). D85/D86 superseded and excluded; D98 native preservation only. No conversion plans, fixtures, compatibility adapters, legacy-save gates or migration milestone. Start with native Schema 12 worlds. Safe unsupported-version rejection, native save/load, recovery, protection and integrity remain in scope. Reuse Schema 11/ARES code and behavior, not legacy save data. Historical checkpoint text predating this directive is superseded wherever it refers to migration. GA-06 retains all 113 historical IDs, including excluded D85/D86. GA-07 blueprint uses native worlds only.

## Repository and isolation

- Repository: [xbwtyz/Mappo](https://github.com/xbwtyz/Mappo).
- Documentation branch: [docs/schema-12-constitution](https://github.com/xbwtyz/Mappo/tree/docs/schema-12-constitution).
- Constitution: [schema-12-constitution.md](../schema-12-constitution.md), amended at commit `ce263cb2342873f0a388b758f3c09cfa38e22f9e`.
- Last verified main at checkpoint before handoff commit: `0c068b4a42389164618aac8f42e2f018cc9edaed`.
- Separate active ARES work is being conducted by the owner in another conversation. Historical reference: draft PR #164, branch `feature/ares-p1-diagnostics`, application 0.2.25-dev, target 0.3.0, Schema 11. Do not treat those historical active-work details as live verification. Recheck read-only if relevant; do not write to, merge, dispatch CI for, or otherwise interfere with that work.
- Proposed Schema 12 milestone: Mappo 0.4.0, Operation New World. No Schema 12 application code has been authorized or implemented by this convention.
- Owner authorized this documentation update only; no PR, merge, CI modification, deployment, release or feature implementation. The owner subsequently authorized the full read-only Great Audit and documentation checkpoints, not implementation. Preliminary audit is complete. Do not infer permission to implement. Read repository AGENTS.md and linked policy at the appropriate inspected revision; current task-specific approval overrides only the specified scope.

## Decisions already made

The ten-chapter convention is complete: 113 unique numbered decisions, 88 explicitly ratified (D01–D83 plus AC01–AC05), 25 recommended defaults selected under the owner's explicit delegation (D84–D108). Route B (architectural foundation) and world-centric architecture explicitly approved separately. Early chapter A/B classifications chosen under delegation. No need to repeat ballots. Delegation covers the convention's design choices, not arbitrary feature development or future unrelated approvals.

Read the constitution in full. Key safeguards: A = implement and actively utilize; B = minimal working demonstration; C = accommodate and defer. Require executable proofs, prohibit speculative infrastructure, separate persistent schema and runtime concerns, permit justified future schema migrations. Preserve current functioning infrastructure rather than rebuild it needlessly. Key outcomes: independent conceptual land and physical roads, generalized functional access and alternative providers, flexible valid geometry, stable entity identities, granular permissions with hard protections, authorized demolition without mandatory replacement, coherent detached transactions, bounded shared computational treasury, integrated qualification, native Schema 12 generation and persistence, offline single HTML and GitHub-first verification. No claimed performance improvement yet.

## Proposed milestone roadmap (not separately ratified)

| Milestone | Objective | Exit evidence |
|---|---|---|
| S12-0 — The Great Audit | Inspect existing implementation against all 113 decisions. | Evidence-linked traceability, dependency map, gaps, proposed release scope and audit revision. No app code. |
| S12-1 — World Foundation | Minimal authoritative world model, identity, coordinates, organization. | Integrated minimal contract; explicit persistence/runtime separation and valid independent entities. |
| S12-2 — Native Persistence Foundation (proposed replacement) | Native Schema 12 save/load and validation; no old-save conversion. | Native fixtures, deterministic roundtrip, safe rejection of unsupported versions. |
| S12-3 — First Living City | First end-to-end natively generated Schema 12 city in current UI. | Render, edit road, reconcile land/buildings, apply, undo/redo, save/reload. |
| S12-4 — Land Liberation | Independent virtual boundaries, irregular land, road-independent enclosure. | Valid land survives road removal; genuine physical/access constraints still enforced. |
| S12-5 — Functional Relationships | Typed requirements, indirect access, alternative providers. | Verified reconnect without unnecessary destruction; bounded propagation. |
| S12-6 — Royal Authority | Shared permissions, inheritance, demolition/reconstruction policies. | Protect chosen entities while allowing eligible reconstruction and open land; commit-time validation. |
| S12-7 — ARES Reunification | Reuse and integrate recovery engines, shared transactions, accounting, localization and undo. | Complete cross-engine recovery and failure-path evidence, no duplicated coordination or budgets. |
| S12-8 — Architectural Demonstrations | Bounded Level B proofs (curves, shared edges, elevation, multiple settlements/expansion, assets, adaptive indexes, workers, LOD, coordinated alternatives/edits and other B components). | Per-decision executable minimal proofs; Level C deferred. |
| S12-9 — Grand Qualification | Native persistence, regression, matched tournament scenarios, performance and browser qualification. | Exact candidate evidence, no unauthorized changes, preserved required wins, defined release thresholds, separately approved review/merge/release. |

These are overlapping integration milestones, not a waterfall or ten isolated engine projects. The first living city must include the minimum geometry, relationships, permissions and transaction behavior needed to exercise actual editing. Prototype difficult integration points early; expand capabilities in later milestones without delaying all integration until S12-7. Audit may change sequencing, with owner review. Complexity and benefit estimates in chat were qualitative, not measured findings.

## S12-0 — Completed preliminary audit and remaining baseline reconciliation

Owner authorized and completed the read-only preliminary audit through GA-07. The following audit checklist is historical scope and guidance for final source reconciliation, not a request to repeat the entire audit. It is safe to inspect pinned source and docs while ARES continues, but a preliminary snapshot is not the final 0.3.0 baseline. No changes to source, existing branches, PRs, issues, CI or policies. Do not run expensive tournaments or create a feature branch during the audit. If saving audit evidence to GitHub, use this documentation branch only with owner authorization.

1. Verify current main and relevant ARES head read-only. Identify exact SHA(s), roles, and which source is being inspected. Pin each evidence reference to its SHA. Do not combine evolving branch results into an allegedly coherent baseline.
2. Read AGENTS.md, linked development rules, source tree, current version/schema definitions, native persistence contracts and reusable source, geometry/validators, generation, editing, rendering, history, workers, tests, and ARES research/coordinator implementation where relevant.
3. Build one row per D01–D108 and AC01–AC05. Columns: decision, A/B/C (including mixed), persistent/runtime/process, existing evidence (path + symbol/lines + SHA), status, gap, dependencies, acceptance proof, priority, risk. Use status Already satisfied / Adapt / Consolidate / Build / Demonstrate / Defer / Unknown. Only mark satisfied with evidence; existing tests are evidence of intended/covered behavior, not a fresh green run. Never silently omit unknowns.
4. Inventory reusable engines and identify actual restrictions: physical face/enclosure assumptions, mandatory frontage, duplicated authoritative data, hardcoded permissions, computation resets, cloning, repeated search/validation and missing transaction coordination. Confirm or disprove each against source, not historical assumptions.
5. Map schema-breaking changes versus runtime improvements; group shared work rather than treating 113 decisions as 113 tasks. Identify native world identity, coordinate conventions, relationships, protection, and native fixtures. Exclude legacy-save migration entirely. Propose minimum data shape only after inspection; no invented field specs.
6. Produce prioritized dependency graph and first vertical slice acceptance checklist. Establish which changes unlock real user value; focus on independent land, generalized access, coordination, and computational efficiency. Propose matched benchmark methodology, but defer numerical thresholds until a qualified exact baseline exists.
7. Report preliminary findings, unknowns and actual blockers. No implementation until owner approves the concrete plan. Reconcile against final qualified 0.3.0/Schema 11/ARES revision once separate work concludes; preserve historical fixtures, tournament inputs and validated wins. Avoid implying the entire 100-city corpus or active PR state was verified in this chat.


## Operation Genesis — specification checkpoint

GEN-01 [native world, identity and geometry contract](schema-12-gen01-world-contract.md) archived at b3f3a9a3a8973cbcd958e69d8b9b2423cae38cf1. Provisional technical choices: one flat typed world entity collection, explicit relationship records plus intrinsic geometry references without duplicated authority; world-wide namespace/counter IDs; right-handed Cartesian meters XYZ, Y-up world/Y-down screen; independent area rings, road endpoints referenced by ID; local object geometry and derived occupation. Proposed field names and numerical policy remain subject to consolidated review, final qualified ARES baseline reconciliation and implementation approval. No code, CI, or old-save migration. Next GEN-02 typed functional relationships/dependency propagation, then GEN-03 permissions/lifecycle, GEN-04 transactions/treasury, GEN-05 native persistence and mounted integration, GEN-06 qualification/readiness. These are specification chapters, not additional engine projects.

GEN-02 [functional relationships and dependency propagation](schema-12-gen02-relationship-contract.md) completed in this same documentation checkpoint. Genesis 2/6. Finite typed registry; requirements separated from current providers, indirect access, independent validation, protected entry/service/path; no universal frontage. Intrinsic/explicit/derived authority; separate read, validation and write scope; old/new/swept and negative-query invalidation; bounded propagation and joint alternatives B; relation lifecycle/protection seams. Fourteen prospective proofs mapping D45–56. Next GEN-03 permissions and lifecycle. No code or tests. Final baseline reconciliation and implementation approval outstanding.

## Completion boundary and resume prompt

GA-01–07 preliminary source audits are archived. [GA-06 113-decision matrix](schema-12-ga06-traceability.md) and [GA-07 construction blueprint](schema-12-ga07-blueprint.md) are the controlling planning outputs under the amended constitution. Blueprint commit ef7f710d6fa053125a8f10c9aed288b0fe430325. Main rechecked at 0c068b4a42389164618aac8f42e2f018cc9edaed; independently observed PR #164 still open draft/unmerged at 570a8fea837d8d91555f7a9149540ecc32e81813, not qualified or included as new audited evidence. Audit source pinned to main and detached ARES d9618710c3c4b736466585f51ab893c685177b48. No implementation tests were run. Exact data model, native persistence specification, final qualified baseline and measured thresholds remain open. Final ARES reconciliation, native field contract and separate implementation authorization are required before source work.

Suggested next-chat message: "Continue Operation New World / Genesis GEN-03 — Permissions and Lifecycle. Read amended constitution, GA-07, GEN-01, GEN-02 and this handoff on docs/schema-12-constitution. Genesis 2/6 proposed specifications completed. Specify deterministic actor/action/scope permissions, relation/component protection, rights, lifecycle and demolition/optional reconstruction. Archive GEN-03 and update handoff. No migration of Schema 11 or older saves at any time. Do not touch main, active ARES, application source or CI. Final qualified baseline reconciliation and separate implementation approval required."

Royal terminology is optional but familiar: Great Audit, Royal Surveyors, Treasury, Evidence Chamber. Substance and accurate verification take priority.
