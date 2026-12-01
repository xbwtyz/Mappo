# RE-8A — Royal Lexicon / diagnostic contract v1

Owner continuation: “all green” after independent verification of documentation head 68dbf6925fefd768c990b788da4cc62012f4aac2, [Fast Checks 46593485443](https://github.com/xbwtyz/Mappo/actions/runs/46593485443) (18/18), [Draft CI 46593491896](https://github.com/xbwtyz/Mappo/actions/runs/46593491896). PR165 remains draft. This is the approved first diagnostic batch, not a merge or release authorization.

## Contract

The native module world-diagnostic.js defines one versioned, JSON-safe, immutable diagnostic payload and a typed Error. Fields: version (integer 1), code (stable registry key), category, readable message (1–1000 characters), affectedRecordIds (0–32 unique valid native addresses), recoverability, optional geometryRefs and work. Category and recoverability derive exclusively from the code. Optional geometryRefs are unique whole-record references {recordId, part: "whole"} restricted to affected IDs; the producer must independently establish existence and geometry relevance before supplying them. Syntax validation does not establish that proof; no geometry is emitted in RE-8A. Optional work is actual measured {spent,budget}, safe integers 0 <= spent <= budget <= existing 6M structural ceiling; omit when unavailable. No IDs, work or geometry may be inferred from prose. No arbitrary metadata or accessor execution. Reject malformed diagnostic evidence as a programming error rather than fabricating context.

| Code | Category | Recoverability |
| --- | --- | --- |
| INVALID_INPUT | invalid-input | user-action |
| UNSUPPORTED_CAPABILITY | unsupported-capability | none |
| GEOMETRIC_CONFLICT | geometry | candidate-recovery |
| RELATIONSHIP_CONFLICT | relationship | candidate-recovery |
| AUTHORITY_RESTRICTION | authority | user-action |
| RESOURCE_EXHAUSTED | resource | none |
| STALE_REVIEW | transaction | user-action |
| CONSENT_REQUIRED | transaction | user-action |
| INTERNAL_VERIFICATION_DEFECT | internal | none |

Candidate-refusal classification is separate from permission: only genuine module-created typed geometry/relationship/authority errors may be classified as ordinary candidate refusals; an authority restriction never grants permission to modify protected records. Exhaustion, internal defects, plain errors and forged payloads must not be admitted as ordinary refusals. A classification never authorizes a retry, mutation, budget extension or fallback. Additional specific stable codes may be introduced deliberately during propagation; no existing code meaning changes silently.

## Scope and qualification

RE-8A is a detached foundation with focused contract tests, no existing throw-site replacements, API exposure or recovery algorithm change. RE-8B will introduce explicit producer codes and propagate typed failures across validators, coordinator, host and public API, eliminating message-pattern routing only once corresponding sites are converted and regression-tested. RE-8C adds verified geometry presentation; RE-8D validates parity. Diagnostic contract version is independent of API 0.6.0 and Schema 12. No user-facing changes in this batch.

Use exact-head isolated native Fast Checks with Scout and native offline preview; no Royal Procession tournament. Preserve frozen Grand baseline, existing ceilings, transaction/identity/authority safeguards, CI policy and legacy exclusion. The added module, test and Markdown are already covered by the existing native path allowlist. Candidate qualification pending until live exact-head evidence; no assertion of test success in this record. Rollback: revert this isolated commit without changing frozen evidence. Road Dominion remains paused.
