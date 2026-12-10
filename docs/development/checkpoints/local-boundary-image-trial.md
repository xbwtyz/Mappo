# Local boundary-linked artwork trial

Owner request: implement boundary-linked image deformation, **do not push**, deliver a local trial before any push. Work remains uncommitted on `feature/new-world-native-foundation`, based on `dd5acc5861200ed1ec19ebef97eb48c763f82d1e`. The original trial prohibited commit/push. The owner subsequently approved pushing the reviewed v4 trial; see promotion below. Merge, release and deployment remain unauthorized.

## Implemented

Image-bearing building vertex, edge, corner and topology edits retain source artwork coordinates in optional `imagePlacement.warp.polygons`. The source rings correspond to current footprint ring topology. The actual edited geometry supplies target positions. Inserted controls interpolate the old edge's source coordinates; deleted controls are removed. New fields are structurally/contextually validated, with original work, vertex, archive, entity, image and history ceilings unchanged.

A bounded affine moving-least-squares field deforms an eight-cell image-space mesh. Actual source boundary controls are inserted into that mesh, so moved image controls map exactly to the accepted boundary vertices. It supports holes and multipart footprints, skew, whole-object scaling/reflection, shared pixels and illustrated stamp exchange. Source image bytes and physical permissions are unchanged. Two bounded viewport-region buffers preserve premultiplied color and source alpha before compositing the mesh with overall opacity applied once. It avoids triangle gaps and preserves source alpha. Deformation can be visually strong or fold over on extreme edits; this is a local trial, not final performance/acceptance qualification.

The pointer preview uses the same field against display-only geometry: Cancel and live motion never publish state. Translation/rotation/scale previews now display attached artwork too. Explicit artwork realignment (including opacity/clipping through the current alignment form) or Fit to footprint resets the deformation to an affine image frame. That reset is a visible trial limitation to review with the owner; numeric alignment requests retain their current closed public API shape.

City saves and illustrated packs containing a mesh require `mappo.image-warp/1`. Older readers refuse these trial saves instead of silently dropping the mapping. Existing supported saves remain readable; no migration of Schema11 or older is introduced. Current API methods/version remain0.62.0; the persistent trial extension needs final documentation/API compatibility review before any push.

## Local evidence

- Deterministic source build and verification; maintained engine count45.
- 54 imagery/deformation cases plus30 handle/preview cases passed (84 total).
- 45 retained vertex/frontage/lifecycle cases passed.
- Both offline browser engines exercise retained Artwork controls plus actual pointer deformation, live/Cancel atomicity, pixels beyond the old image rectangle, Undo/Redo and Save/Open. Trial receipts reside beside delivered artifacts.
- Source-alpha/overall-opacity seam check is part of the final local browser script.

Local browser fixture corrections used actual delivered pointer coordinates rather than assuming Firefox receives fractional synthetic coordinates exactly. The previous bulk-apply UI heading also contained text that a detached legacy research loader mistook for a `from '…'` dependency; the local heading uses a dash instead. No loader guard was relaxed.

## Before a future push

Wait for owner trial feedback/approval. Review deformation/reset behavior and the new portable domain; update affected public format documentation. Register the changed retained imagery witness name, boundary-linked receipt fields and six added tests in the fast catalogue/timing inventory, preserving all old scenario coverage. Add a frozen pre-trial baseline/seal for the current build chain; do not claim the trial is the previous qualified artifact. Run the exact proposed-event planners and completed-batch full qualification after approval. No CI was launched for this local trial.

Reverting the uncommitted change restores the prior runtime. Keep this trial HTML if the owner creates deformed saves; earlier builds will refuse its new required domain.

## Owner-approved authored connector correction

Owner approved the bounded correction after reproducing a frontage refusal on the uploaded city (target suffix `:3258`, corner edges 2 and 1, world displacement 1.276 / -0.893). A manual footprint frontage stage may now repair its own exclusive public authored connector. Origin, rights, width and identity remain authored; no automatic lifecycle, ordinary movement or entrance-only frontage authority is added. Other connector dependencies, hard locks and explicit automated reshape/rebind denials remain enforced. Independent replay derives the same private admission from the accepted footprint request; no new public request field or saved permission flag exists.

The first corrected real-city attempt reached the unchanged 2M Review work ceiling while searching distant providers. Frontage now evaluates the current provider first to establish the existing conservative pruning bound; every potentially improving provider still receives the same search and scoring. The uploaded request then passed at Review 1,397,630 / 2M and Apply 3,264,251 / 4M work. Limits are unchanged.

Two additional maintained-F imagery tests retain exact consent, cancel, source pixels, unaffected records, authored connector metadata, Undo/Redo and Save/Open, and reject hard locks, explicit denial, sharing and ordinary automatic repair. Current focused imagery/handle cohort is 86 checks. Actual Chromium and Firefox open the uploaded city and exercise the exact request through Review/Cancel, Apply, Undo/Redo and downloaded Save/Open with no page errors or runtime network requests. No commit, push or CI dispatch.

## Manual rotation follow-up

The next owner-uploaded save reproduced the same authored connector restriction through single-building rotation: target suffix `:48`, angle -13.137 degrees, no clearance. Direct preservation failed the perpendicular entrance-departure rule, then both repair candidates refused the authored connector. Continued the approved manual building own-connector rule through this route: only one directly selected building with its exclusive authored public connector may enter repair. Group/road transforms retain their former origin policy, and other connector dependencies, locks and explicit denials remain protected. Independent replay derives the same admission from the original selection and dependency graph.

The exact request passes Review at 82,090 / 2M and Apply at 246,756 / 4M work. The warped image placement and source pixels remain byte-exact; only the building pose, existing connector geometry and connection station change. Two more durable imagery tests exercise this behavior, consent, cancel, history, save admission and negative lock/denial/sharing/group boundaries. The focused imagery/handle suite now passes 88 cases, plus 18 retained rotation/recovery/alternate/group/entrance cases exercised with maintained-F imports in disposable local copies. Actual Chromium and Firefox pass the exact uploaded rotation request, Cancel, Apply, Undo/Redo and downloaded Save/Open with no errors or network requests. This is local evidence only, not full hosted qualification. The original no-commit/no-push instruction remains in force.

## Manual movement follow-up

The next uploaded save reproduced the remaining single-building movement gate: target suffix `:48`, displacement 4.193 / 0.335, clearance and reconstruction false. Direct movement failed perpendicular entrance departure, then manual access repair refused the authored connector. Applied the approved manual building own-connector rule to the explicit single-building movement context. Its own exclusive public authored path is eligible for physical repair while preserving origin, rights, width, identities, named entrance and all unrelated records. Shared paths, private paths, other connector dependencies, hard locks and explicit denials still refuse. General group/network access eligibility remains unchanged.

The exact request passes Review at 247,339 / 2M and Apply at 331,494 / 4M work. Two additional imagery tests cover warped artwork, exact displacement, consent, Cancel, Undo/Redo, Save/Open, locked/denied/shared/private/referenced path refusals. The earlier negative automatic-admission assertion now exercises the unchanged group access gate; standalone single-building movement is intentionally admitted by this correction. The coordinator aggregates lock/denial causes into NO_VERIFIED_CANDIDATE; negative tests require genuine AUTHORITY_RESTRICTION causes and accepted-state identity, rather than assuming a top-level authority code.

Focused local evidence: 90 imagery/handle checks and 19 retained coordinator/rotation-recovery checks against maintained F modules pass. An initial disposable copied access suite could not resolve its historical inactive-F helper under /tmp; it is not counted as passed. The final targeted retained run selects coordinator and rotation recovery, without running the unrelated inactive-F 2K qualification matrix. No retained repository assertion was disabled or removed. The source build and deterministic verification pass. No commit, push or hosted CI.

## Owner-approved branch promotion

After the v4 trial, owner: “Go ahead and push that baby!” Authorization now includes one bounded integration commit and push to the existing development branch, plus completed-batch full qualification without waiting for CI. No merge or release. All 12 added imagery regressions and the changed retained boundary witness are registered in the fast catalogue; timing case count is updated, existing duration weight retained as an estimate, and the repository balancer regenerates/validates complete assignments. The pre-trial dd5 artifact is frozen as a baseline, explicitly recording its failed first qualification rather than claiming it green. Prior-run log inspection traces the broad failures to the private loader parsing UI prose as a module dependency; the dash wording fix is retained without relaxing its guard. Portable format, API notes and reset behavior are documented. Exact candidate qualification remains pending.

## First hosted qualification correction

Run 48465359167 at d597ffed completed with 29 successful jobs and one failed Node shard (9). The unchanged RW04 bridged functional-access test found that the newly admitted authored movement repair could become a fallback after direct movement refused a locked original bridge. The exception is now limited to unbridged connectors. A shared private guard rejects authored connector repair whenever a bridge interval references that path, in both single-building movement and the shared frontage/rotation context. Existing direct bridged movement and its original deck permission checks remain unchanged. The original retained test passes unchanged; additional assertions exercise both admission contexts. No budgets, assertions or bridge locks were relaxed. Full exact-head requalification is required after the corrective push.
