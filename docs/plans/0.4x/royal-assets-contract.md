# Royal Assets — RA-0 contract for owner review

Status: RA-01 Royal Collection approved by the owner on 2026-12-08 Pacific; RA-02/03 remain later batches. Owner authorized Royal Law II01–05 and requested this contract afterwards; asset implementation is not authorized by the Law II approval. Governing obligations: D40, D41, D87, D90 and D94 in the ratified Schema12 constitution. Preserve F as the maintained engine, offline single-file distribution, every existing test and all current limits. No executable plugins, marketplace, remote dependency, terrain or functional-access redesign.

## 1. Combined three-batch deliverable

Demonstrate one reusable decorative-building definition, captured from a supported existing building or imported from a compatible standalone asset file, with at least three independently identified instances. Export a definition independently of a city and import it into another project for stamping. Each instance can move and rotate independently. Detach one, customize its footprint/height, and prove the other instances and the definition stay unchanged. Save, close and reopen offline, preserving all identities, references, detached customization and protection rules. This is the bounded constitutional demonstration, not a full asset editor or library product.

## 2. Record contract — RA-01 foundation

Definitions live in the existing `world.entities` inventory as a new explicitly non-spatial `assetDefinition` kind. They consume the existing entity allowance; they are not an unmetered side table. Their IDs use the existing world allocation namespaces and must be globally distinct from every entity/relation ID.

| Record | Proposed fields and meaning |
| --- | --- |
| Definition | Existing entity envelope: id, kind:assetDefinition, origin:authored/imported, geometry, payload. Geometry uses the existing validated localArea vocabulary with identity pose; it is a template, excluded from rendering, world bounds, spatial occupancy and collisions. |
| Definition payload | `name`, `assetKind:decorative-building`, `height`. No functions, callbacks, URLs to fetch, external binary resource or arbitrary engine options. |
| Instance | Existing building record with existing authoritative local geometry, independent world transform, functionalClass:decorative, height and empty ports. Add optional payload field `assetDefinitionId`. |
| Reference consistency | The referenced record must be a supported assetDefinition. An attached instance's local polygons and height must equal its immutable definition; its world pose remains independent. Validate the actual materialized geometry and the reference agreement. |
| Detached instance | Same building ID, pose, geometry, height, provenance and policies; remove only assetDefinitionId in an explicit reviewed detach. It then uses the ordinary building editing contract. |

Materialized instance geometry remains authoritative for existing validation and editing. The definition is stored once, but instances still contain their concrete geometry; this contract claims reusable identity and portability, not geometry compression or virtual geometry. Non-spatial definition handling must be audited through every structural, geometry, relationship, rendering and archive consumer before activation.

## 3. Definition and instance lifecycle

- Definitions are immutable after creation. Editing a definition produces a new definition ID; it never silently updates existing instances. Automatic propagation and definition replacement are outside the first batch.
- Instantiate reserves a new building ID in the ordinary detached transaction. Reading a definition grants no new authority; existing creation, scope, protection, geometry and work rules apply.
- Move/rotate an attached instance through existing reviewed transforms. Shape/height customization requires explicit detach first; never silently detach during an unrelated edit.
- Detach preserves the instance ID and every current record except its reference field. It does not delete or alter the shared definition.
- Delete an instance through existing reviewed retirement. Retire a definition only when no instance references it and existing authority allows retirement. No automatic garbage collection or dangling references.
- First batch supports decorative buildings only. Access-required buildings, composite/multi-object templates, roads, terrain, nested definitions and recursive instances require later contracts.

## 4. Proposed public API and mounted controls

API0.49.0 finalizes `world.getAssetDefinitions`, `asset-capture` and `asset-instantiate` for RA-01. Other operations below remain proposed for subsequent batches.

| Operation | Input / result |
| --- | --- |
| `world.exportAssetPack(definitionIds)` | Read-only portable export of selected supported definitions, independent of a project save. |
| `edit.preview({operation:asset-capture,targetId,name})` | Capture a supported decorative building as a new definition; preserve the source building, its identity, geometry and permissions. |
| `edit.preview({operation:asset-import,...})` | Review validated standalone asset-pack definitions and reserve fresh local IDs before atomic import. |
| `world.getAssetDefinitions()` | Read-only definition inventory from the accepted revision. |
| `edit.preview({operation:asset-define,...})` | Name, supported template geometry and height; reviewed new definition ID. |
| `edit.preview({operation:asset-instantiate,...})` | Definition ID and instance pose; reviewed new building ID. |
| `edit.preview({operation:asset-detach,targetId})` | Existing attached building; reviewed reference removal with same identity. |
| `edit.preview({operation:asset-retire-definition,targetId})` | Unused definition only; reviewed explicit retirement. |

Use existing Apply, Cancel, consent, history and public event delivery. Add Save selected as asset, Import assets, Export selected definitions, a small definition selector and placement action plus instance definition/detach controls in the existing editor; no marketplace, mandatory onboarding, separate asset editor or hierarchy tree. Show definition and instance identities distinctly.

## 5. Portable document decision

Waters already introduced portable formatVersion:2 and required-domain descriptors. RA-01 reuses that foundation with `mappo.assets/1`, preserving project Schema12, existing format1/2 city loading and all required-domain refusals. Assets may coexist with water and bridges; no water record is required merely to carry assets. Asset definitions/references require format2 and the assets domain. Old readers refuse the unknown required domain before adoption. No older-schema migration or lossy downgrade.

The complete instance/definition graph travels in the same file. A referenced definition appears exactly once. Reject missing definitions, duplicate IDs, wrong-kind references, unsupported asset kinds, invalid template geometry and inconsistent materialized instance geometry atomically. Unknown fields outside an explicitly supported extension envelope remain errors.

## 5A. Standalone asset import/export — owner-requested addition

Owner explicitly requested this addition after reviewing the contract. Creation inside Mappo and import from a compatible asset file feed the same definition inventory and stamping workflow. Whole-city Save/Open is not a substitute for standalone asset exchange.

Proposed standalone envelope: format:mappo-asset-pack, formatVersion:1, with named pack-local definition keys and the supported declarative templates. Export definitions without unrelated city geometry, world administrative links, permissions, recovery history or executable content. A single-definition file is a valid pack. Import validates the entire file before an accepted mutation, previews all new definitions and allocates fresh world IDs through the normal host; pack-local keys never authorize reusing or replacing an existing world ID. Reject unresolved pack references or unsupported required features, preserve existing definitions/instances, and make one accepted import one atomic Undo/Redo action. No silent overwrite or automatic semantic deduplication.

Standalone files remain subject to the existing archive byte/scanner bounds and imported records consume the existing entity/allocation/work/history allowances. Export is read-only. Import provenance is recorded using the existing supported origin vocabulary, with protection intent explicit. An imported definition can immediately be selected for the same asset-instantiate operation used by an internally created definition. Required acceptance: export from city A, import into city B with overlapping source IDs, stamp multiple copies, customize one through explicit detach, then save/reopen city B offline with source city A unchanged.

This initial pack format carries declarative geometry assets. PNG/JPEG/WebP files are a separate resource domain, explicitly tracked in [Royal Imagery](royal-imagery.md); native asset import/export must not be described as raster-image support.

## 6. Declarative extension metadata — D87/D90

Proposed optional envelope field in format2:

```json
{
  "extensions": [
    {"namespace":"example.notes","version":1,"required":false,"data":{"note":"Plain metadata"}}
  ]
}
```

Namespaces are unique; versions are bounded positive integers; required is a real boolean; data is inert JSON subject to the existing scanner's depth, token, string and total archive bounds. Unknown optional entries roundtrip unchanged. An unknown required namespace or unsupported required version refuses before adoption. Known entries validate their payload against their declared version. Metadata never supplies executable code, fetches remote content, overrides authority/geometry or acts as a plugin loader. This is a typed preservation contract, not executable extensibility.

## 7. Acceptance and failure evidence

1. Three instances share one definition, have distinct reserved IDs, and retain independent transforms through archive reopen.
2. Moving/rotating one leaves the definition and siblings exact; failed/canceled creation allocates no accepted object or partial reference.
3. Explicit detach keeps the building ID and geometry; subsequent independent customization leaves siblings/template exact.
4. Definitions are immutable; used-definition retirement refuses; explicit unused retirement is reversible.
5. Every accepted edit has exact consent, original-law validation, stale-review refusal, atomic Apply, Undo/Redo and branch behavior.
6. Definition/instance ID collision, missing/wrong-kind/cyclic/unsupported references, geometry disagreement and malformed metadata refuse without changing the live world or recovery state.
7. Unknown optional extension metadata survives save/open; unknown required metadata refuses. Duplicate keys/namespaces and descriptor/getter attacks retain existing safe rejection.
8. One offline project file restores the complete graph without network traffic. Independently export/import a standalone asset pack between two cities, remap identities safely, stamp imported definitions and prove atomic cancellation, Undo/Redo and source preservation. Independent validation checks restored results.
9. Meter definition reads, materialization, graph verification, persistence and replay under existing allowances. Refuse exhaustion atomically; never add an uncounted definition cache, raise a limit, or claim a throughput guarantee.
10. Actual Chromium and Firefox placement, transforms, detach/customize, cancellation, history and Save/Open witnesses join the unchanged full qualification gate alongside all retained evidence.

## 8. Authorization and remaining decisions

RA-01 capture/naming/stamping, including the right-side visual Collection and exact history/persistence, is owner approved. The combined contract continues to propose: (1) decorative-building demonstration first; (2) immutable non-spatial definition records counted within the existing entity cap, with authoritative materialized instances; (3) explicit same-ID detach for customization; (4) format2 Schema12 portability and inert required/optional extension metadata; (5) standalone native asset capture/import/export feeding the same stamping system. Image-file use is a recorded future product direction in Royal Imagery, with a separate resource contract before implementation. RA-02/03 implementation requires the next bounded batch approval. Generic extension metadata and image resources remain future contract decisions. No merge, release, deployment or paid service is authorized.

## Approved RA-01 boundary — Royal Collection

Capture supported decorative buildings (including validated irregular/multipart/courtyard footprints), name their immutable definitions and stamp independently posed materialized instances. A right-side Collection panel opens from a toolbar button, showing named SVG thumbnails of every stored definition. Select a thumbnail then click the map to review placement; Apply/Cancel use existing controls. Definitions and references travel with the city; every accepted capture/placement has exact Undo/Redo and independent Save/Open validation. Instance transforms remain independent; shape changes require the later explicit detach workflow. RA-01 refuses those changes clearly rather than silently detaching.

RA-02 delivers explicit detach/customization and definition-management UI. RA-03 delivers standalone pack exchange and final combined qualification. Image resources and generic extension metadata remain separate subsequent scope. All tests, limits, authority and existing independent validation remain unchanged.
