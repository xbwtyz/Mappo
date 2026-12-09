# RA-03 — Across Kingdoms

Owner approved standalone stamp exchange after discussing individual export, multi-stamp packs, validated import and cross-city recovery. Continue on draft PR165, branch feature/new-world-native-foundation. Independently verified parent d463eef29e80e6a8e1a8561967be02e880d6f411 with Native Qualification48207875732, Fast48207875695 and Sentinel48207875725 successful; Preview48207875758 skipped, not qualification evidence. No merge, release, deployment or Grand.

## Player-visible changes

| Action | Result |
| --- | --- |
| Export beside a Collection card | Download one stamp as `.mappo-asset.json` |
| Export checkboxes / Select all / Export selected | Download multiple selected stamps in one pack |
| Import stamps in another city | Validate the whole local file and preview incoming names, heights and part counts before Apply |
| Import a file again or matching names | Keep separate fresh definitions; preserve all existing work |
| Place imported stamps | Use the same placement, detach, resize and height controls |

City Save/Open continues to carry its Collection and all instances. Separate stamp export is for exchanging templates between cities, not a new requirement for normal saves. Functional building stamps, image resources, generic extension metadata and a direct-definition editor remain separately scoped follow-ups.

## Closed file and transaction contract

The standalone envelope is format:mappo-asset-pack, formatVersion1, requiredDomains:[mappo.assets/1], definitions:[...]. Each strict row contains key, name, assetKind:decorative-building, height and polygons. Pack-local keys are unique bounded tokens; no source world/entity ID, pose, instance, relationship, permission, executable or external resource is adopted. Every imported definition gets a fresh local allocation and origin:imported. Templates retain exact local polygons, holes, multipart pieces, names and height. Unknown required domains/versions/kinds/fields, duplicate JSON keys, malformed geometry and unsafe data refuse before mutation.

API0.51.0 adds world.exportAssetPack(definitionIds) and edit.preview({operation:asset-import,text}), with versioned manifest/reference/tutorials and extended exact canonical request inventory. Export is read-only under the existing2M read allowance. Import uses the existing detached land transaction, destination creation scope, host reservation, exact consent, independent actual-delta reconstruction, original final-city admission and one atomic Apply/history entry. Partial consent, Cancel, exhausted work and stale review cannot adopt part of a pack. Existing definitions/names are never overwritten or deduplicated. A city or review change during asynchronous file reading refuses and asks the user to select the file again.

The native scanner/writer is reused with unchanged20MiB bytes, depth64, token4096 and1.2M values. Every imported definition counts inside9,216 entities. Review2M, Apply/replay4M, shared preparation6M, search1.4M plus600k reserve, history32/16MiB, relations10,240 and every original geometric/runtime/CI limit remain unchanged. A maximum byte allowance does not guarantee that every maximum-size pack fits Review work. No meter reset, second search budget, unmetered definition cache or caller-supplied validation receipt is introduced.

## Reproduced integration issues

The first pack validator used a synthetic full relationship-world check. Inside a host transaction that check sealed the internal structural cache before the actual destination candidate existed, causing a real2K import to exhaust Review work. Pack templates have no relationships or permissions; they now pass the original full structural/geometry validator without entering the accepted-world transaction-law seal. The complete actual destination city still passes the same independent full relationship/geometry/authority gates. The2K import/recovery regression now passes without changing limits or shared cache semantics.

The browser cross-city journey also reached more than nine allocation sequences. Canonical Save/Open sorts unordered entity registries lexically; the final reopen witness now uses the existing exact canonical-project comparator, preserving every record, identity, geometry, relationship and metadata field. This is the documented registry-order policy, not a weaker geometry or history assertion.

## Local evidence

| Witness | Result |
| --- | --- |
| Collection Node tests |24/24, including six new pack groups and all retained cases |
| Retained focused API/editor/road/territory/Waters tests |275/275 |
| Focused frozen-build/gate controls |4/4 |
| Admitted2K cumulative Node lifecycle |Capture, placement, detach, height, standalone export/import and complete Undo/Redo passed under unchanged limits |
| Chromium actual mounted journey |23 accepted edits; all retained lifecycle evidence plus individual/multi export and cross-city import |
| Firefox actual mounted journey |Same23 edits and invariants passed |

The source city retains all previous14 accepted edits and recovery witnesses. The destination starts with deliberately overlapping source allocation identities and its own stamp. It imports the downloaded pack, places three copies, detaches/resizes/changes the height of one, then imports the same file again. Original destination records, source templates and siblings stay exact. The temporary named import preview clears on Cancel/Apply. Main-editor import Cancel, malformed/non-UTF8 files, a file read finishing after Undo changed the city, repeated-import identity uniqueness, full segment history and actual downloaded offline Save/Open are asserted. Export does not mutate the source. Fixture setup is not a player action; the deliberate switch to the destination city is the cross-city scenario, not a city reset between passing edits. Browser false-green validation requires every old step and all new export/import/recovery flags.

All previous browser producers remain. The same existing current-law workers produce the extended asset evidence, and the exact same-run consumer requires it alongside every retained receipt. No worker, shard, parallelism or timeout changes. The existing Node-file scheduling estimate now includes24 registrations and observed local2K import work; historical timing source rows remain intact. Whole-harness durations and root work receipts are in the results JSON; they are not claimed as input latency or FPS improvements.

The existing RA-02 standalone/hash is frozen through an additional baseline. F remains the sole maintained44-module graph; Schema12, city format/domain representation, offline single-file HTML, rectangle contender, rollback and historical evidence remain. API documentation advances to0.51.0 while previous versions remain preserved. Completed RA-03 uses [native-batch] complete qualification. Hosted exact-head qualification is pending and will not be awaited; no main/archive change or history rewriting.
