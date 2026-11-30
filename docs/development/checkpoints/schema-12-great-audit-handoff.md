# Royal Handoff — Operation New World / S12-0 The Great Audit

**Checkpoint:** 2026-11-29. Planning complete; owner authorized all seven read-only audit batches and docs-only checkpoint commits. GA-01 through GA-05 preliminary audits archived; GA-06 and GA-07 remain. This handoff is for the next assistant conversation, not an implementation authorization.

## Binding owner directive — 2026-11-29

**At no time during Schema 12 development are we to be concerned with migration of Schema 11 or older saves.** See [amended constitution](../schema-12-constitution.md). D85/D86 superseded and excluded; D98 native preservation only. No conversion plans, fixtures, compatibility adapters, legacy-save gates or migration milestone. Start with native Schema 12 worlds. Safe unsupported-version rejection, native save/load, recovery, protection and integrity remain in scope. Reuse Schema 11/ARES code and behavior, not legacy save data. Historical checkpoint text predating this directive is superseded wherever it refers to migration. GA-06 must retain all 113 historical IDs and mark excluded requirements explicitly.

## Repository and isolation

- Repository: [xbwtyz/Mappo](https://github.com/xbwtyz/Mappo).
- Documentation branch: [docs/schema-12-constitution](https://github.com/xbwtyz/Mappo/tree/docs/schema-12-constitution).
- Constitution: [schema-12-constitution.md](../schema-12-constitution.md), amended at commit `ce263cb2342873f0a388b758f3c09cfa38e22f9e`.
- Last verified main at checkpoint before handoff commit: `0c068b4a42389164618aac8f42e2f018cc9edaed`.
- Separate active ARES work is being conducted by the owner in another conversation. Historical reference: draft PR #164, branch `feature/ares-p1-diagnostics`, application 0.2.25-dev, target 0.3.0, Schema 11. Do not treat those historical active-work details as live verification. Recheck read-only if relevant; do not write to, merge, dispatch CI for, or otherwise interfere with that work.
- Proposed Schema 12 milestone: Mappo 0.4.0, Operation New World. No Schema 12 application code has been authorized or implemented by this convention.
- Owner authorized this documentation update only; no PR, merge, CI modification, deployment, release or feature implementation. The owner has subsequently authorized the full read-only Great Audit and documentation checkpoints, not implementation. Read repository AGENTS.md and linked policy at the appropriate inspected revision; current task-specific approval overrides only the specified scope.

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

## S12-0 — Exact next work

Owner has authorized the read-only preliminary audit; resume GA-06 without another audit approval. It is safe to inspect pinned source and docs while ARES continues, but a preliminary snapshot is not the final 0.3.0 baseline. No changes to source, existing branches, PRs, issues, CI or policies. Do not run expensive tournaments or create a feature branch during the audit. If saving audit evidence to GitHub, use this documentation branch only with owner authorization.

1. Verify current main and relevant ARES head read-only. Identify exact SHA(s), roles, and which source is being inspected. Pin each evidence reference to its SHA. Do not combine evolving branch results into an allegedly coherent baseline.
2. Read AGENTS.md, linked development rules, source tree, current version/schema definitions, native persistence contracts and reusable source, geometry/validators, generation, editing, rendering, history, workers, tests, and ARES research/coordinator implementation where relevant.
3. Build one row per D01–D108 and AC01–AC05. Columns: decision, A/B/C (including mixed), persistent/runtime/process, existing evidence (path + symbol/lines + SHA), status, gap, dependencies, acceptance proof, priority, risk. Use status Already satisfied / Adapt / Consolidate / Build / Demonstrate / Defer / Unknown. Only mark satisfied with evidence; existing tests are evidence of intended/covered behavior, not a fresh green run. Never silently omit unknowns.
4. Inventory reusable engines and identify actual restrictions: physical face/enclosure assumptions, mandatory frontage, duplicated authoritative data, hardcoded permissions, computation resets, cloning, repeated search/validation and missing transaction coordination. Confirm or disprove each against source, not historical assumptions.
5. Map schema-breaking changes versus runtime improvements; group shared work rather than treating 113 decisions as 113 tasks. Identify native world identity, coordinate conventions, relationships, protection, and native fixtures. Exclude legacy-save migration entirely. Propose minimum data shape only after inspection; no invented field specs.
6. Produce prioritized dependency graph and first vertical slice acceptance checklist. Establish which changes unlock real user value; focus on independent land, generalized access, coordination, and computational efficiency. Propose matched benchmark methodology, but defer numerical thresholds until a qualified exact baseline exists.
7. Report preliminary findings, unknowns and actual blockers. No implementation until owner approves the concrete plan. Reconcile against final qualified 0.3.0/Schema 11/ARES revision once separate work concludes; preserve historical fixtures, tournament inputs and validated wins. Avoid implying the entire 100-city corpus or active PR state was verified in this chat.

## Completion boundary and resume prompt

GA-01 through GA-05 preliminary source audits are archived. No implementation tests were run. The constitution is a complete design record, not a completed implementation or release specification. Current exact data model, native persistence specification, performance thresholds and full evidence matrix remain open.

Suggested next-chat message: "Continue Operation New World, resume GA-06 of S12-0 The Great Audit read-only; legacy save migration is explicitly excluded. Read the constitution and handoff on docs/schema-12-constitution. Do not touch active ARES, main, application code or CI. Present evidence-linked findings and a proposed integrated vertical slice before asking for implementation approval."

Royal terminology is optional but familiar: Great Audit, Royal Surveyors, Treasury, Evidence Chamber. Substance and accurate verification take priority.
