# Royal Assets — RA-0 contract for owner review

Status: RA-01 Royal Collection approved by the owner on 2026-12-08 Pacific; RA-02 Independent Creation is owner approved; RA-03 Across Kingdoms is owner approved. Owner authorized Royal Law II01–05 and requested this contract afterwards; asset implementation is not authorized by the Law II approval. Governing obligations: D40, D41, D87, D90 and D94 in the ratified Schema12 constitution. Preserve F as the maintained engine, offline single-file distribution, every existing test and all current limits. No executable plugins, marketplace, remote dependency, terrain or functional-access redesign.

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
- RA-01 supports decorative buildings only. Functional building stamps are now a required follow-up under the amendment below, using existing access machinery. Composite/multi-object templates, roads, terrain, nested definitions and recursive instances remain outside this contract.

## 4. Proposed public API and mounted controls

API0.51.0 includes the RA-01/02 definition and lifecycle operations, plus `world.exportAssetPack` and `asset-import` for RA-03. `asset-define` remains proposed; generic extension metadata and functional/image resources remain separate.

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

RA-01 capture/naming/stamping, including the right-side visual Collection and exact history/persistence, is owner approved. The combined contract continues to propose: (1) decorative-building demonstration first; (2) immutable non-spatial definition records counted within the existing entity cap, with authoritative materialized instances; (3) explicit same-ID detach for customization; (4) format2 Schema12 portability and inert required/optional extension metadata; (5) standalone native asset capture/import/export feeding the same stamping system. Image-file use is a recorded future product direction in Royal Imagery, with a separate resource contract before implementation. RA-02 implementation is approved; RA-03 standalone exchange and combined stamp-workflow qualification are now owner approved. Generic extension metadata and image resources remain future contract decisions. No merge, release, deployment or paid service is authorized.

## Approved RA-01 boundary — Royal Collection

Capture supported decorative buildings (including validated irregular/multipart/courtyard footprints), name their immutable definitions and stamp independently posed materialized instances. A right-side Collection panel opens from a toolbar button, showing named SVG thumbnails of every stored definition. Select a thumbnail then click the map to review placement; Apply/Cancel use existing controls. Definitions and references travel with the city; every accepted capture/placement has exact Undo/Redo and independent Save/Open validation. Instance transforms remain independent; shape changes require the later explicit detach workflow. RA-01 refuses those changes clearly rather than silently detaching.

RA-02 delivers explicit detach/customization and definition-management UI. RA-03 delivers standalone pack exchange and final combined qualification. Image resources and generic extension metadata remain separate subsequent scope. All tests, limits, authority and existing independent validation remain unchanged.

## Owner-approved contract amendment — Functional building stamps

Owner requested adding functional building stamps using the existing access system to connect each copy, preserving every test and all limits. This amendment approves the product/acceptance requirement and documentation update; it does not claim implementation or extend the delivered RA-01 runtime. Schedule implementation as a separately bounded follow-up; preserve the agreed RA-02/03 boundaries until that batch is explicitly approved.

### Player workflow

Capture a supported functional building into the same right-side Collection. Its thumbnail and name identify it as **Requires road access**. Select the stamp, choose orientation and click the map as for decorative stamps. Review shows the new building and its proposed access connection together; one Apply creates the complete valid copy. A copy connects at its own destination, independently of the source and other instances. No manual source-path selection, provider-ID entry or silent conversion to a decorative building is required.

If no eligible connection can be verified, preserve the city and history, highlight known blocking records and explain the actual reason and useful next action: move the stamp nearer an eligible road, change its orientation, clear a demonstrated obstruction or explicitly resolve a relevant permission. Distinguish no eligible provider, geometric conflict, authority refusal, unsupported scope and exhausted work; do not present exhaustion as proof that no route exists. Default functional stamping requires a verified connection. It must not silently place a disconnected building or relax connectivity rules.

### Definition and instance contract

| Item | Required behavior |
| --- | --- |
| Supported function | Start with the existing `access-required` building model and one named entrance, matching current access construction/reconnection capabilities. Additional functional models or entrance counts require their own bounded support decision. |
| Functional definition | Extend the versioned asset contract with a functional-building kind, validated local footprint, height and local entrance port key/point/role. Keep the definition immutable, non-spatial and counted inside the existing entity allowance. Exact record/domain/API grammar must be finalized in the implementation batch. |
| Captured source | Preserve the source ID, geometry, function, ports, access path, binding, road station, relationships and policies exactly. Capture the building template and local entrance; no source path, provider ID, world-space station, administrative ownership link or permission grant becomes reusable template authority. |
| Placed instance | Reserve a fresh building ID with the same functional class, footprint, height and local entrance contract, transformed to the chosen pose. Each attached instance must agree with its definition, including local port identity/geometry/role; its pose and destination access records remain independent. |
| Destination access | Reuse existing functional construction, replication and access-service machinery, provider eligibility, frontage/station scoring, route construction and original-law validation. Resolve access for the new pose, rather than copying the source route or its station. Create fresh path/binding/connection identities when the current access model requires them. |
| Authority and preservation | Definition reads confer no authority. Apply the existing source-copy/create, destination scope, provider, path and relationship permissions and hard locks to every actual effect. Preserve unrelated city records; no automatic demolition, permission transfer, source-route theft or sharing of an exclusive access path. |
| Transform and detach | Moving/rotating one instance uses existing access recovery for that copy and preserves siblings/source/definition. Shape/height/entrance customization requires explicit same-ID detach; detach preserves functional status and valid access dependencies before later edits use ordinary validation. |
| Persistence and exchange | City saves carry complete definitions, instance references and actual access dependencies. Later standalone packs carry the supported functional template and entrance contract, never source-city provider/relationship IDs or permissions; import allocates fresh local identities before placement. |

### Atomicity and unchanged budgets

Build the new instance and all required access companions in one detached proposal. Show every companion in Review, require exact consent, independently reconstruct/verify the actual delta and admit the actual final city before one atomic Apply. No accepted intermediate disconnected revision, nested Apply or separate unmetered reconnect is permitted. Cancel/refusal consumes no accepted object or partial relationship; Undo/Redo restores/removes the complete placement exactly, respecting consumed allocation identities.

Existing provider search, ranking, geometry, water/bridge, ownership and relationship laws remain authoritative. Only supported valid routes may be adopted; unsupported water crossings refuse clearly rather than inventing access or bypassing water law. Source geometry, surviving authorship and unrelated connections remain intact.

All allocation, provider discovery, route candidates, independent verification, replay and persistence share the existing applicable allowances. Do not reset a meter between building placement and access construction or allocate a second search allowance. Keep Review2M, Apply/replay4M, shared preparation6M, search1.4M plus600k verification reserve, history32 entries/16MiB, archive20MiB, entities9,216, relations10,240 and every existing structural/geometry limit unchanged. Definitions, instances and access companions all count toward the existing inventories. F, Schema12, offline single-file distribution and all retained tests remain unchanged. No older-save migration or silent lossy downgrade; older readers must safely refuse newly required unsupported functional-asset semantics.

### Required qualification before completion credit

1. Capture a connected supported functional building without changing any source record. Stamp at least three copies at distinct positions/orientations; each has fresh identities and an independently verified destination connection, with no source-ID links or unintended shared exclusive path.
2. Show direct/short access and nontrivial supported access-route cases. Moving/rotating one copy updates only the necessary companions; source, siblings and definition remain exact. Protect function/entrance consistency while attached and retain valid access through explicit detach.
3. Refuse obstructed, ineligible/closed-provider, protected-scope, malformed/missing entrance, stale/forged review, insufficient-consent, exhausted-search/work and entity/relation-capacity cases atomically. Require the actual refusal class and useful recovery explanation; preserve snapshot and history.
4. Exercise cumulative capture/placement, Cancel, exact whole-placement Undo/Redo and offline Save/Open. Independently validate restored definitions, ports, paths, bindings, connections and provider stations. Add standalone export/import/remapped placement evidence when RA-03 supports the functional template.
5. Perform actual mounted Chromium and Firefox selection, thumbnail placement, orientation, successful access Review/Apply and blocked-placement recovery. Include a representative admitted 2K city, existing water/bridge rules and protected companions. Fixture setup and API-only edits do not count as visible player actions.
6. Extend the same-run qualification evidence alongside every retained decorative-asset, access, road and water witness. Keep every existing test, CI limit and required gate unchanged; no completion credit from an unrelated green run.

## Owner-approved Collection workflow simplification

**Save selected as stamp** is a complete explicit capture action: run the existing detached Review, exact consent and independently verified Apply synchronously, without requiring a second E press. A failed save preserves city/history and reports the actual refusal. Empty or whitespace-only names receive the first available `Stamp 001`, `Stamp 002`, etc., derived from accepted definitions so Save/Open and Undo/Redo cannot leave a stale naming counter. Successful capture clears the optional name input.

Add contextual **Create Stamp** on a single building, using the same capture action and showing the Collection after success. Current eligibility and authority still apply; functional capture remains the planned amendment above. Remove the panel's placement-angle field, instruction paragraph, Stop placing, accepted/review status and duplicate Apply/Cancel buttons. Placement starts at the default orientation and uses the main editor review controls; the new copy becomes selected for ordinary transforms. Esc still cancels armed placement. Keep every test, all limits, schema/API and the offline distribution unchanged.

## Approved RA-02 — Independent Creation

Deliver same-ID explicit detach, independent footprint/height customization through existing geometry tools plus a reviewed height edit, and safe retirement of unused definitions. The Inspector and building context menu expose **Detach to edit**. The Collection shows linked-copy counts and **Remove stamp**; surviving references block removal with a useful explanation. Detach preserves every existing building field except its definition reference; retirement preserves every other record and cannot silently remove policies. Exact consent, original authority, independent actual-delta verification, atomic Apply, Cancel, Undo/Redo and offline Save/Open apply to every operation. Definitions stay immutable; no automatic propagation, forced detach, image resource, functional stamp implementation or standalone pack exchange is introduced. API0.50.0 finalizes the three added operations; Schema12/format/domain vocabulary and all limits remain unchanged.

## Approved RA-03 — Across Kingdoms

Implement the standalone file contract with format `mappo-asset-pack`, formatVersion1, requiredDomains `["mappo.assets/1"]`, and a nonempty definitions array. Each closed row has `key`, `name`, `assetKind:decorative-building`, `height`, and `polygons`. Keys are unique bounded pack-local tokens; every imported definition receives a freshly reserved local ID and origin `imported`. IDs, city geometry, instance/road/access dependencies, permissions, executable content and arbitrary external resources are excluded. Unknown versions/required domains/kinds/fields, duplicate keys and malformed geometry refuse before adoption.

The Collection supports per-stamp Export, export-selection checkboxes, Select all/Export selected and Import stamps. Export is read-only and bounded. Import previews the entire pack and commits all definitions in one atomic reviewed transaction; Cancel/refusal preserves accepted objects/allocation/history. Existing names/definitions are never overwritten or silently deduplicated. Repeated imports are independent. Source city A is preserved; destination B may contain overlapping source IDs. Import and subsequent ordinary stamping/detach/customization, exact history and offline city Save/Open must pass independent admission in Chromium and Firefox, including malformed-file and stale asynchronous read refusal. Use the existing scanner/writer/structure/geometry laws and all existing byte, token, depth, inventory and work allowances. A maximum archive-size bound is not a guarantee of fitting every maximum-size pack in Review work.

This completes the agreed three-batch decorative stamp workflow. Functional building stamps, image resources, generic extension metadata and the optional direct-definition editor remain separately scoped follow-ups; this completion grants no merge, release or deployment authority.

## Owner-approved Collection management amendment — 2026-12-08 Pacific

Owner approved the review suggestions: Collection name search, sorting, name-only renaming and removal that preserves placed buildings. This amendment supersedes the earlier UI restriction requiring every linked copy to be detached separately. Template geometry/height remain immutable; a reviewed rename changes only the name, preserving the definition ID and every copy.

The Collection shows all added stamps by default, offers case-insensitive name filtering and name A–Z/Z–A sorting, and displays visible/total counts. Search/sort are presentation-only and consume no city revision/history. Select all stamps explicitly selects the whole inventory, including filtered stamps. Export remains selected-ID based.

Remove stamp is an explicit reviewed compound action: detach every linked copy and retire the definition together. Show the linked-copy count and explain that buildings remain as independent editable buildings. Preserve their IDs, complete geometry, pose, height, provenance and policies; remove only assetDefinitionId. Check original detach authority on every copy and retirement authority on the definition. Refuse protected copies and unresolved definition policies atomically. Exact consent includes every affected record. One Undo restores all references and the definition; Redo removes them together. Cancel/refusal changes nothing. Keep the unused-only asset-retire-definition API command unchanged; API0.52.0 adds asset-remove-preserve and asset-rename as closed requests.

Required evidence: valid multi-copy removal, protected-copy/policy refusals, forged deltas, stale/canceled/insufficient consent, bounded work, exact Undo/Redo and offline Save/Open; mounted Chromium/Firefox search/sort/rename/used removal alongside all retained journeys; admitted2K lifecycle witness. Functional stamps and image resources remain separate follow-ups. All tests, limits and safeguards remain unchanged.

## Functional follow-up approved

The owner approved the [Royal Functional Stamps contract](royal-functional-stamps.md) and RFS-01 on 2026-12-08 Pacific, including the later plan to create functional versions of decorative stamps through explicit entrance selection. Decorative RA-01/02/03 is closed; this is a new bounded campaign. RFS-02 conversion/lifecycle and RFS-03 mixed standalone exchange/2K qualification retain their separate batch boundaries.
