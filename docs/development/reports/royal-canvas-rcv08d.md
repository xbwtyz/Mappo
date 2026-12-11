# Royal Canvas RCV-08D — Automatic artwork matching

Status: implemented candidate; exact published-source hosted qualification remains pending. Owner ratified matching1/root matching/envelope6/API0.66.0 and D01–D12.08C exact02d8f5a323736b08ebbe4e5d94afc7dd577fbe47 independently passed41/41 jobs in48708704618 before publication of dependent08D work.

## User experience

| Before08D | After08D |
|---|---|
| Assign catalogue artwork to each building manually | Enable city-wide rules choosing compatible native-size artwork automatically |
| Manual quarter-turn choice | Rules select an eligible permitted quarter turn without scaling |
| One explicit catalogue entry | Weighted variants use stable saved seeds and building IDs |
| Manual/procedural source only | Inspector explains attached/manual/procedural override/automatic/fallback source |

Open **Palette → Artwork catalogue → Automatic matching**. Add a rule; it starts disabled. Set native footprint width/depth ranges, function filter, tolerance, priority, seed and weighted catalogue entries. Enable it, inspect the live preview, Review and Apply. Save the ordinary city file. A per-building Auto/Procedural choice is in the same editor. Dirty forms stay pinned until Apply or explicit Cancel. The selected building explanation identifies a match or specific fallback; rule summaries distinguish matched, masked, fallback and procedural outcomes.

Attached artwork and manual catalogue bindings retain priority. A Procedural override suppresses automatic matching, without deleting manual work. Rule priority is higher-first, stable keys break ties, and weighted entry selection uses the exact approved FNV-1a1 algorithm. Local rectangle dimensions and catalogue native sizes determine eligibility; no image stretching, inferred fitting, mirroring, warping or physical geometry/access change occurs. World-rotated entities are supported; concave/holed/multipart/internally rotated polygons explicitly fall back. Anchors may intentionally leave clipped/uncovered areas; size compatibility is not a promise of complete painted coverage.

Review lists authored changes, affected automatic users, joint counts, canonical bytes, archive delta and retained history estimate. Resource replacement/definition edits report automatic users as well as manual bindings. Even disabled rules protect their entry references. Delete or repoint those rules first; clearing the catalogue cannot silently discard matching. Old-format stamp capture requires visible acknowledgement that matching artwork/settings are omitted; the source remains intact and destination stamps inherit destination rules. No image baking or pack-format expansion occurs.

## Data, rendering and authority

Matching1 is a closed optional `matching` section requiring nonempty catalogue1 and envelope6/domain `mappo.canvas-matching/1`. API0.66.0 adds immutable contract, readonly inspection/explanation and both matching preview entrypoints through existing Apply/Cancel/history/events. Supported current-schema envelopes1–5 keep their behavior; clearing matching returns to5 while catalogue remains. Frozen08C refuses6 atomically. Schema12, catalogue1, canvas1, scatter1, Palette1 and illustrated packs are unchanged. No older-schema migration.

```mermaid
flowchart TD
  A[Accepted city and catalogue] --> C[Bounded matcher]
  B[Saved matching rules] --> C
  C --> D[Derived artwork plan]
  D --> E[Canvas display]
  A --> F[Physical picking and edits]
```

The resolver returns derived outcomes, never accepted per-building auto bindings or a second city. The existing image compositor paints immutable facade records, preserving clipping, holes, alpha and manual precedence. Physical mode and picking retain the original physical plan. Live gestures resolve only their sampled building against the existing rule context; camera/pointer events reuse immutable whole-city plans. Weak state/project/catalogue caches retain display outcomes without keeping a second authority or decoded image store.

Every matching admission and Apply resolves freshly under its own meter. A regression test warms display outcomes and verifies that admission still charges the same complete work and refuses an insufficient meter. Named-change comparisons may reuse exact immutable derived outcomes. Physical Apply independently derives canonical override rows, compares reviewed bytes, then performs the complete matching/reference/fit admission once in that Apply’s complete-envelope gate before publication. It does not repeat that same full admission earlier. This removed duplicate work that otherwise exhausted large-city edit budgets; no physical verifier, freshness rule, numerical limit or history accounting was relaxed.

Physical moves/rotation/resize preserve authorship while eligibility remains live. Copies remap explicit Auto/Procedural rows; retirement removes exact overrides in the same physical transaction. Replay restores physical records and matching together. Existing physical algorithms still decide which operations are supported and lawful; matching adds no new merge operation or authority. Actual2048 coordinated movement and exact Undo/Redo were checked within2M Review/4M Apply. The standalone raw direct-host movement path is not advertised as a new large-city capability.

## Coverage and retained limits

D01–D12 is the twelve-check08D list, with six mandatory producers in existing Chromium/Firefox API, Law and RP10 Supplement lanes. Aggregate binds actual source/build/run/attempt and producer/fixture identities, exact ordered rows, required semantic evidence and original limits. Negative mutations reject each missing proof, foreign identity, false work success, fake scale counts, altered budgets, invalid cache counters and incomplete timings. Every old producer, Node file and historical byte seal remains.

Focused checks exercise the closed grammar, references and hostile data, independent hash/weight/priority/fit arithmetic, native-pose pixel equivalence at DPR1/2, source precedence, UI rule/choice editing, dirty scope and city replacement, repeated cache reuse, real Q-drag/E apply, rotate/resize/copy/retirement, stamp warning reset, readonly pending-review inspection, empty consent, history32/16MiB, old/new saves and old-reader refusal. Retained08C catalogue cases are rerun because their grammar/helper/reference integration changed. Only selected current/frozen byte-seal cases run locally; the expensive old browser chains and complete hosted suite are not duplicated.

Actual100/1000/2048 scenes record fresh resolver work/time, Artistic cold/three warm draws, real Review/Apply and Save/Open recovery. The2048 scene also performs a real public coordinated physical move and Undo/Redo. Mounted large-city recovery uses public Physical view to retain existing action deadlines; the separate diagnostic probe still measures Artistic rendering at every scale. No headless/GPU or frame-rate performance claim is made.

A structurally/contextually valid2048-building policy with16 rules/16 variants passes fresh6M inspection at roughly2.7M work, then safely refuses2M Review with accepted Snapshot and history unchanged. The first high-pixel candidate unexpectedly fit the Review budget, so the final pressure witness uses actual measured rule-search work. Refusal comparisons use the authoritative Snapshot, since exporting a city legitimately updates the output savedAt timestamp. These harness corrections preserve all assertions and limits rather than claiming an unexpected success is a refusal.

Subordinate64-rule/16-variant limits and exact9216 combined-record boundary are checked, along with overflow refusal. No new pixels or global capacity:4194304 shared decoded pixels,1048576 pixels/image,2048 dimensions,2MiB compressed input,20MiB archive,32 history entries/16MiB bytes,6M preparation/inspection,2M Review/4M Apply and all physical/geometry allowances remain. Existing full image/archive/history pressure witnesses stay mandatory in hosted qualification. Ceilings are not a promise that every simultaneous maximum can be edited.

Inventory stays105 Node files,16 Node shards+23 browser workers=39. The active engine graph becomes49 registered modules. Worker walls30 minutes, planners/aggregate5 minutes, each new group/RP10 guard900 seconds and individual browser actions15 seconds stay unchanged. New measured group costs must fit the established lane placement; no schedule or deadline changes are authorized.

## Limitations and next action

City-wide rectangle matching only. Regional rules, semantic tag editing, bulk/folder import08E, catalogue/theme pack exchange09+, arbitrary image transforms, GPU/animation, general optimization and scatter-instance movement remain deferred. Older applications refuse a city while it contains envelope6 matching. No merge, release, deployment or main/archive change.

After final focused receipts and exact ordinary/completed planner preflight, publish only the approved feature branch, launch complete exact-source qualification and leave CI running as requested. Local results are preparation evidence, not hosted qualification. Owner visual review remains separate. Roll back by reverting the bounded batch and retain save copies rather than silently stripping matching data.

## Recorded local result

All D01–D12 pass in both browsers on standalone b7d60d6b03f02272a93ad85009da5c99b600c31c7f15886d3c88329bcc39d335 (1,788,503 bytes). Final API/Law/Supplement groups measured 15.5/9.6/88.4 seconds Chromium and 17.3/10.7/112.3 seconds Firefox. All six receipts were independently checked against the final build and producer/fixture identities. These costs fit the existing lane placement against the prior affected worker walls (roughly10–13 minutes API/Law and6 minutes Firefox Supplement), retaining the unchanged30-minute walls. Hosted results remain authoritative.

New matching Node cases10/10, focused API contract/tutorial/admission cohort9/9, retained catalogue cases7/7 and selected current/reference byte-seal cases2/2 passed. These are distinct local cohorts, not a complete hosted gate.

| Browser | Buildings | Resolver work | Cold Artistic draw (ms) | Mean of3 warm draws (ms) | Review work | Apply work |
|---|---:|---:|---:|---:|---:|---:|
|chromium|100|15347|68.1|13.2|19911|179070|
|chromium|1000|154093|166.1|116.7|186024|1760841|
|chromium|2048|316287|273.1|179.7|379590|3606292|
|firefox|100|15347|100.0|26.3|19845|180455|
|firefox|1000|154093|566.0|231.7|187716|1778939|
|firefox|2048|316287|3129.0|1045.7|387048|3654313|

Timings are headless software rendering on a shared local host, not owner hardware or a frame-rate guarantee. Final2K physical edit work and pressure inspection/refusal are recorded in the checkpoint. The independent pixel oracle initially compared object JSON key order rather than semantic fields; normalizing the oracle’s field order corrected that harness error without changing matching arithmetic. A prototype lifecycle unit used the wrong host retirement entrypoint; the retained actual clearance retirement path is now exercised.
