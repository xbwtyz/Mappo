# Royal Handbook — Mappo API 0.72.0 quickstart

[Reference](reference.md) · [Manifest](manifest.json) · [Integration guide](integration.md)

## Before you begin

Open the qualified offline native Mappo HTML in Firefox or Chromium, wait for the city to render, then open the browser developer console. Use a **disposable separate instance** of Mappo, not your working city. All tutorials intentionally replace its current world. Export important work first. API access is same-page JavaScript, not a remote HTTP endpoint. The examples are async functions only because human approval and event delivery may be asynchronous.

To run any numbered example, paste its complete function expression (including parentheses) after `const run = ` in the console, then invoke it with the following arguments. Use a fresh console scope or a different variable name for another tutorial. Confirm the world replacement separately before calling it. The approval callback displays the actual effects; inspect them rather than approving automatically. Closing/canceling the prompt refuses the review. The check callback throws if an expected result differs.

```js
const api = window.Mappo;
const approve = review => window.confirm(
  'Approve these exact effects?\n' +
  review.effects.map(e => [e.actor, e.action, e.kind, e.id].join(' ')).join('\n')
);
const check = (condition, label) => { if (!condition) throw Error(label); };
// Assign a tutorial function to run, then:
// if (window.confirm('Replace the disposable city?')) await run(api, approve, check);
```

The tutorial functions use a deterministic small preset and seed, but generated world identities are fresh each time. Do not hard-code IDs. The operation examples are tested verbatim by the native public API suite against the real facade and native host; the browser adapter and UI paths have their own Native Preview suite. A valid request can still fail on different geometry, permissions or work limits.

## 1. Generate, inspect, review, apply, undo and redo

In a disposable small city, this example uses the known seed 42 and a 1 m direct parcel move. Confirm the disposable world replacement before running. The approval callback is supplied by the caller.

<!-- example:generation-and-history -->
```js
(async (api, approve, check) => {
  check(api.apiVersion === '0.72.0', 'API version');
  check(api.capabilities.includes('edit.translationModes'), 'movement capability');
  const generated = api.world.generate({preset:'small', seed:42, name:'Handbook', replace:true});
  const parcel = api.world.getEntities('parcel')[0];
  const before = api.world.getSnapshot();
  const notices = [];
  const off = api.events.on('worldChanged', event => notices.push(event.reason));
  try {
    const request = {operation:'translate-direct', targetId:parcel.id, dx:1, dy:0};
    const canceled = api.edit.preview(request);
    api.edit.cancel(canceled.reviewId);
    check(api.world.getSnapshot().revision === before.revision, 'cancel is nonmutating');
    const review = api.edit.preview(request);
    check(review.requiresConsent && api.world.getSnapshot().revision === before.revision, 'review is nonmutating');
    if (!await approve(review)) { api.edit.cancel(review.reviewId); return; }
    const receipt = api.edit.apply(review.reviewId, review.effects.map(effect => effect.id));
    check(receipt.revision === before.revision + 1, 'one commit');
    const moved = api.world.getEntity(parcel.id);
    check(moved.geometry.polygons[0].outer[0].x === parcel.geometry.polygons[0].outer[0].x + 1, 'parcel moved 1 m');
    api.edit.undo();
    check(api.world.getEntity(parcel.id).geometry.polygons[0].outer[0].x === parcel.geometry.polygons[0].outer[0].x, 'undo restored parcel');
    api.edit.redo();
    await Promise.resolve();
    check(notices.join(',') === 'apply,undo,redo', 'one notice per accepted edit');
    return {generated, receipt};
  } finally { off(); }
})
```

## 2. Create and edit land; protect and retire records

Generate a fresh small seed-42 city. The example uses a rectangle beyond its existing built area. Each change needs a separate explicit approval.

<!-- example:land-and-protection -->
```js
(async (api, approve, check) => {
  api.world.generate({preset:'small', seed:42, name:'Land tutorial', replace:true});
  async function submit(request) {
    const review = api.edit.preview(request);
    if (!await approve(review)) { api.edit.cancel(review.reviewId); throw Error('Tutorial canceled'); }
    api.edit.apply(review.reviewId, review.effects.map(effect => effect.id));
    return review;
  }
  const created = await submit({operation:'land-create', minX:160, minY:0, maxX:180, maxY:20});
  const id = created.effects.find(e => e.kind === 'parcel' && e.action === 'create').id;
  await submit({operation:'land-reshape', targetId:id, minX:160, minY:0, maxX:182, maxY:20});
  await submit({operation:'land-split', targetId:id, axis:'x', cut:170});
  await submit({operation:'policy', targetId:id, kind:'lock', aspect:'existence', enabled:true});
  const revision = api.world.getSnapshot().revision;
  let refused = false;
  try { api.edit.preview({operation:'retire', targetId:id}); }
  catch (error) { refused = true; }
  check(refused && api.world.getSnapshot().revision === revision, 'protected retirement refused');
  await submit({operation:'policy', targetId:id, kind:'lock', aspect:'existence', enabled:false});
  await submit({operation:'retire', targetId:id});
  check(api.world.getEntity(id) === null, 'retired parcel absent');
  api.edit.undo();
  check(api.world.getEntity(id) !== null, 'undo restored parcel');
  return {id};
})
```

## 3. Create and retire a road and its junctions

Create a separate two-junction road beyond the generated city. Retire the connecting road before retiring its endpoints.

<!-- example:road-and-junctions -->
```js
(async (api, approve, check) => {
  api.world.generate({preset:'small', seed:42, name:'Road tutorial', replace:true});
  async function submit(request) {
    const review = api.edit.preview(request);
    if (!await approve(review)) { api.edit.cancel(review.reviewId); throw Error('Tutorial canceled'); }
    api.edit.apply(review.reviewId, review.effects.map(effect => effect.id));
    return review;
  }
  const a = await submit({operation:'junction-create', x:170, y:44});
  const b = await submit({operation:'junction-create', x:210, y:44});
  const startId = a.effects.find(e => e.kind === 'junction' && e.action === 'create').id;
  const endId = b.effects.find(e => e.kind === 'junction' && e.action === 'create').id;
  const road = await submit({operation:'road-create', startId, endId, width:6});
  const id = road.effects.find(e => e.kind === 'road' && e.action === 'create').id;
  check(api.world.getEntity(id).payload.startId === startId, 'road endpoint');
  const revision = api.world.getSnapshot().revision;
  let refused = false;
  try { api.edit.preview({operation:'junction-retire', targetId:startId}); } catch { refused = true; }
  check(refused && api.world.getSnapshot().revision === revision, 'connected junction protected');
  await submit({operation:'road-retire', targetId:id});
  await submit({operation:'junction-retire', targetId:startId});
  await submit({operation:'junction-retire', targetId:endId});
  check(api.world.getEntity(id) === null && api.world.getEntity(startId) === null, 'retirement complete');
  return {id};
})
```

## 4. Review building resizing and revision-bound vertex insertion

Resize one building in the known tutorial city, then insert a vertex on the first parcel. The reference is acquired from the same snapshot used to identify the indexed geometry.

<!-- example:building-and-indexed-geometry -->
```js
(async (api, approve, check) => {
  api.world.generate({preset:'small', seed:42, name:'Geometry tutorial', replace:true});
  async function submit(request, reference) {
    const review = api.edit.preview(request, reference);
    if (!await approve(review)) { api.edit.cancel(review.reviewId); throw Error('Tutorial canceled'); }
    return api.edit.apply(review.reviewId, review.effects.map(effect => effect.id));
  }
  const building = api.world.getEntities('building')[0];
  await submit({operation:'scale', mode:'resize', targetIds:[building.id], factor:0.5});
  check(api.world.getEntity(building.id) !== null, 'building preserved');
  const snapshot = api.world.getVertexSnapshot();
  const parcel = snapshot.project.world.entities.find(e => e.kind === 'parcel');
  const edge = {targetId:parcel.id, polygonIndex:0, ringIndex:0, vertexIndex:0};
  const request = {operation:'vertex-insert', edge, fraction:0.5};
  await submit(request, snapshot.reference);
  check(api.world.getEntity(parcel.id).geometry.polygons[0].outer.length === parcel.geometry.polygons[0].outer.length + 1, 'vertex inserted');
  let stale = false;
  try { api.edit.preview(request, snapshot.reference); }
  catch (error) { stale = error.diagnostic?.code === 'STALE_REVIEW'; }
  check(stale, 'old indexed reference rejected');
  return {buildingId:building.id};
})
```

## 5. Export, validate and reopen an archive

Export accepted state, demonstrate explicit replacement consent and a corrupt archive refusal, then restore the saved world. Opening an archive clears edit history and generation reset metadata.

<!-- example:archive-and-refusal -->
```js
(async (api, approve, check) => {
  api.world.generate({preset:'small', seed:42, name:'Archive tutorial', replace:true});
  const before = api.world.getSnapshot();
  const archive = api.world.exportArchive({schemaVersion:2, view:{camera:{x:12,y:24,zoom:2},fitOnLoad:false}});
  check(JSON.parse(archive).workspace.view.camera.zoom === 2, 'camera exported');
  for (const request of [{text:archive,replace:false},{text:'{',replace:true}]) {
    let refused = false;
    try { api.world.importArchive(request); } catch { refused = true; }
    check(refused && api.world.getSnapshot().revision === before.revision, 'invalid adoption refused');
  }
  const parcel = api.world.getEntities('parcel')[0];
  const pending = api.edit.preview({operation:'translate-direct',targetId:parcel.id,dx:1,dy:0});
  const receipt = api.world.importArchive({text:archive, replace:true});
  check(receipt.reason === 'open' && receipt.worldId === before.project.world.id, 'archive restored');
  check(api.edit.history().undo === 0 && api.edit.history().redo === 0, 'history reset');
  let stale = false;
  try { api.edit.apply(pending.reviewId, pending.effects.map(e => e.id)); }
  catch (error) { stale = error.diagnostic?.code === 'STALE_REVIEW'; }
  check(stale, 'old review invalidated');
  return {archive, receipt};
})
```

## What to do on refusal

Read `error.diagnostic?.code`, the message and any precise geometry references. Inspect the current revision before deciding whether another review is appropriate. Do not blindly retry a committed edit on a presentation fault. `edit.lastAttempt()` reports the last actual host review/apply attempt, not necessarily the most recent admission failure. See the [integration guide](integration.md) and [reference](reference.md) for more operations and limits.

For a roads-only test world, call `api.world.generate({preset:'medium',seed:42,name:'Road Playground',mode:'roads-only',replace:true})`. Omit mode to generate a normal city. Reset preserves the last API generation recipe.

To weld two eligible unserved junctions, request `api.edit.preview({operation:'junction-weld',sourceId,targetId})`. Inspect the proposed source retirement and road reshapes before explicit Apply. The target survives; no automatic demolition or dependent access repair is implied.

New Settlements: `api.edit.preview({operation:'container-create',containerKind:'settlement',minX:5000,minY:5000,maxX:5100,maxY:5100})`, then inspect exact effects before explicit apply. See reference for reshape and retire.

## RL-2 — Royal Boundaries (API 0.72.0)

Capability `edit.landPolygons` adds four canonical requests: `land-create-polygon` (polygons), `land-reshape-polygon` (targetId, polygons), `container-create-polygon` (containerKind: settlement or region, polygons), and `container-reshape-polygon` (targetId, polygons). Each also requires operation. Supply 1–8 polygon objects with outer and holes arrays; each ring contains 3–128 {x,y} points in world meters, no duplicate closing vertex, counterclockwise outer and clockwise holes, up to 15 holes per polygon. Native validator refuses non-simple rings, touching/outside holes, and overlapping/touching fragments. No automatic repair or clipping. Rectangle and split requests retain previous behavior; split still rectangle-only. Reshape preserves identity, contents and unrelated relations; existing authority and exact effect consent apply. Use Land Liberation polygon modes and JSON coordinate input (load selection for editing); graphical drawing is planned for RL-4. Shared-edge attachment proof remains scoped for RL-3. No schema or work-limit change.

## RL-2B — Royal Census of Lands (API 0.72.0)

`world.getLandCensus(id)` (capability `world.landCensus`) returns a deeply frozen accepted-revision geographic inventory for a parcel, region or settlement: `containerId`, `revision`, `buildings` (stable ID and classification: contained, partial-overlap, boundary-contact, disjoint), `roads` (stable ID, centerlineContact, corridorContact), `counts` (contained, partialOverlap, boundaryContact, disjoint, occupied, roadCenterlineContact, roadCorridorContact), and `work` (spent, remaining, budget). All building and road IDs occur once, sorted by ID. Occupied counts contained + positive-area partial overlap only. Coincident land boundary is allowed for containment; boundary-only does not imply occupancy. Roads report inclusive contact separately for centerline and width/2 physical corridor, not occupied area. Uses actual accepted transformed footprints, holes and multipart geometry; no inferred ownership, membership or cached/persisted census. Separate 2M read work bound; exhaustion refuses the whole query. In the inspector choose Count occupants, then Select occupying buildings. No automatic recomputation on selection; refresh after accepted revision changes. Numeric area percentage intentionally deferred; no clipping engine or hierarchy UI.

## RL-3A — Royal Surveyors: administration (API 0.72.0)

Capability `edit.administration`: `admin-attach` with sourceId, targetId and relationKind (`admin-owner` or `member-of`); `admin-detach` with relationId; `admin-reassign` with relationId and targetId. All require operation and exact review consent. Destinations are settlements or regions; ownership is singular; memberships are independent; new links must not introduce cycles across either administrative edge type. Reassignment preserves relation ID; detachment retires only the link. Geometry and unrelated records are unchanged. Initial scope transfers with affected policy-bearing scopes or directly protected links refuse conservatively pending Royal Law II. Inspector Administrative links controls use this same API. No spatial ownership inference or hierarchy tree. Land merge and shared-edge proof remain RL-3B.

## RL-3B — Royal Surveyors: land consolidation (API 0.72.0)

Capability `edit.landConsolidation` adds `land-merge` (targetId, otherId) and `land-shared-edge` (targetId, otherId, cut), each with operation. Both require distinct accepted axis-aligned rectangular parcels adjoining along a complete edge. Merge retains targetId and exact rectangular union, retires otherId and its duplicate outgoing administrative links only, and requires matching owner/membership associations and permissions; direct policies on retired records refuse. Shared-edge moves the common coordinate in metres along its perpendicular axis, keeps both IDs and combined outer bounds, and preserves all administrative links. Both preserve all other physical records and access; no implicit demolition or inferred attachments. No new allocation, schema or general clipping. No persistent shared-edge constraint: this is an explicit coordinated two-parcel transaction. Inspector Land consolidation provides other parcel and cut input. Unsupported irregular merges or ambiguous policies refuse; full pointer editing follows RL-4.

### RW-1A — Effective authority audit

`Mappo.world.getAuthorityAudit(id)` returns a detached frozen accepted-revision explanation for an entity or relation ID: administrative scopes, applicable direct/scope rule and lock rows, and 18 manual/automated action decisions. Each decision shows `allowedWithoutOptIn`, `allowedWithDefaultAllowance`, `reason` and winning `sources`. Conditional default allowance is hypothetical; actual engine profile, guards, structural integrity and Review/Apply still determine legality. Scope follows administrative links, never polygon overlap. Bounded read-only query; no authority changes. Capability `world.authorityAudit`.

### Royal Lands owner acceptance (candidate)

Right-click Insert submenu offers Building, Parcel, Region and Settlement. Centered defaults: 10, 20, 60, 100 m square respectively; all require Review/Apply. `building-create` accepts `{operation:'building-create',minX,minY,maxX,maxY,height}` and creates an independent authored decorative localArea with no ports or automatic ownership/access, validates collisions and reserves exactly one permanent ID. Default UI height 3 m. Existing translate/rotate/scale operations now support independent region and settlement roots; contents and administrative relations remain unchanged. Single-object controls (Q/Move drag, keyboard nudge, rotation and scale handles) enabled; mixed-container group translation and replication not expanded in this gate. No new transform engine or schema. Capability `edit.buildingCreate`.

### Royal Construction (RL-A3 candidate)

`building-create` now accepts optional `frontage: 'auto' | 'south' | 'east' | 'north' | 'west'`. Omission preserves decorative behavior. A specified frontage creates an access-required building with a midpoint entrance and a verified public access path, binding and road connection in one Review/Apply transaction. Auto tries faces in nearest-provider order using the existing bounded access search and common work meter. If no legal route is found, nothing is committed. No inferred ownership, demolition or extra treasury. Right-click Insert → Building (functional) uses auto; Building (decorative) retains the original behavior.


## Royal Waters — API 0.72.0

`waterBody` is a supported entity kind. Create it through `edit.preview({operation:"container-create-polygon",containerKind:"waterBody",waterKind:"lake",name:"Lake",polygons:[{outer:[{x:500,y:500},{x:520,y:500},{x:520,y:520},{x:500,y:520}],holes:[]}]})`, inspect the detached review and apply its exact effects through the existing consent path. Water type is river, lake or ocean; name is a nonblank string of at most256 characters. Rectangular container-create also supports the same required waterKind/name fields. Query with `world.getEntities("waterBody")`.

Use container-reshape-polygon for bank/island edits and container-retire for explicit deletion. Accepted water requires portable format2 with requiredDomains:["mappo.waters/1"], still Schema12. Plain worlds retain format1; unsupported required domains refuse before adoption. Water blocks building footprints and unbridged road/access corridors in both edit directions. No bridge API or automatic crossing solver is active in RW-02. Unknown keys, malformed geometry, policy conflicts and work exhaustion refuse without accepted-world mutation.


## Declare a crossing

On a city with a river between two dry approaches, review this explicit crossing through `window.Mappo.edit.preview`. Choose dimensions for the actual city; inspect the returned effects and explicitly approve their complete ordered IDs before Apply.

```javascript
const crossing = window.Mappo.edit.preview({
  operation: 'crossing-create',
  carrier: { kind: 'road', nodes: [{x:0,y:0},{x:100,y:0}], width:4 },
  spans: [{ fromDistance:20, toDistance:80, name:'Royal crossing', deckWidth:8 }]
});
// Review crossing effects, then use the existing explicit-consent Apply workflow.
```

The editor’s Bridges panel uses the same commands. Load an existing carrier/bridge for numeric stations, deck width and movement; arm a start/end/deck drag to edit along the carrier. Blue ghosts are unvalidated. Normal drawing now supplies required bridges automatically; the detailed explicit controls remain advanced tooling.


## Draw normally, customize optionally

Use **Draw road**, **Draw path**, or the normal water tools. Required crossings appear in the same reviewed edit without choosing a bridge tool or entering stations. Click the resulting deck for **Appearance**, **Width** and **Length**. Use **Review changes**, then the ordinary Apply/Cancel workflow. The length control moves the end from its fixed start; review checks banks, coverage and nearby objects.

Advanced API example: `window.Mappo.edit.preview({operation:"automatic-crossing",edit:{operation:"road-draw",nodes:[{x:0,y:0},{x:100,y:0}],width:4}})`. Inspect the complete effects and explicitly consent using the existing Apply workflow. After acceptance, `bridge-customize` with the accepted bridge ID and `appearance:"stone"` reviews a cosmetic change. A bridge is generated only if required and physically valid; this is not a terrain or routing solver.


## Move a river, lake or ocean

Select water (use the Water selection filter when other objects overlap it), hold **Q** and drag, or use the normal displacement fields / arrow-key nudges. **E** applies a reviewed edit; **Escape** cancels. The entire outline, including islands and other polygon parts, moves together. Required bridge changes appear in that same Review. Moving water onto buildings, wet junctions or protected infrastructure can refuse; the accepted city stays intact.

The equivalent explicit command is `window.Mappo.edit.preview({operation:"water-translate",targetId:waterId,dx:10,dy:0})`. Inspect and consent to the complete ordered affected-ID list before calling Apply. Do not approve only the water ID when the review also creates or adjusts a bridge.


### Royal Collection

Select a decorative building, open **Stamps**, optionally name it and choose **Save selected as stamp**. The button saves immediately through the normal verified transaction; no E press is required. Blank or whitespace-only names become the first available **Stamp 001**, **Stamp 002**, and so on. You can also right-click a supported building and choose **Create Stamp** to save it and open the Collection. Click its footprint thumbnail and click the map to review a placed copy at its default orientation. Use the existing main editor Apply/Cancel controls, then adjust rotation with the ordinary selected-building controls. The right-side panel lists every saved definition, including courtyard holes. Save/Open carries the complete collection with the city. To customize one copy, select it and click **Detach to edit** in the Inspector or its right-click menu. Then use ordinary footprint tools and **Height (m) → Review height**. Other copies and the saved stamp stay unchanged. In the Collection, **Remove stamp** is available when its linked-copy count is zero; review the removal in the main editor. Use **Export** beside a stamp for a single-definition file, or its export checkbox plus **Export selected** for a multi-stamp pack. In another city, choose **Import stamps** and select the file. Valid stamps are imported immediately with no E press; Undo reverses the whole import. Matching names stay separate; existing stamps are preserved. City Save/Open already includes its Collection, so standalone export is only needed to exchange stamps between cities.


## RFS-03 — Portable functional stamps

`world.exportAssets({definitionIds})` supports decorative, functional or mixed selections. A format1 `mappo-asset-pack` uses requiredDomains `["mappo.assets/1"]` for decorative-only rows or `["mappo.assets/1","mappo.functional-assets/1"]` when any functional row is present. Decorative row fields remain key/name/assetKind/height/polygons. Functional rows additionally require exactly one supported exterior entrance in ports, retaining its key, local point and entrance role. Domain inventories and closed row fields are checked atomically.

`edit.preview({operation:"asset-import",text})` and ordinary complete-consent Apply allocate fresh non-spatial definitions. A pack contains no world IDs, policies, access routes, instance scales or per-copy frontage. Importing a functional template never connects a source route. Each later `asset-instantiate` discovers and independently verifies access in the destination. The Collection imports immediately without E and displays Requires road access. Export is read-only; repeats allocate independent identities. Mixed import cancellation, refusal, stale Review, Undo/Redo and Save/Open retain the same transaction guarantees. Original structural/geometry/authority/work/search/history/archive limits remain unchanged.


## RI-01 — Image facades on physical footprints

Capabilities `edit.buildingImagery` and `world.portableImagery` advertise these three closed reviewed requests:

- `{operation:'building-image-attach',targetId,imagery}` replaces or adds appearance on an existing decorative/functional building, preserving geometry, access, identity and template physical constraints.
- `{operation:'building-image-remove',targetId}` removes only artwork.
- `{operation:'building-image-create',polygons,height,imagery}` creates a new decorative polygon building and its pixels in one reviewed transaction.

`imagery` is `{format:'rgba8',width,height,rgba:[...]}`. Each canonical base64 chunk has at most4092 characters (full chunks encode3069 bytes), preserving the unchanged4096-token archive limit. Concatenated bytes contain exactly width*height*4 RGBA8 channel bytes. Dimensions are positive integers at most2048; each image is at most1,048,576 pixels and accepted city imagery at most4,194,304 pixels counting every materialized copy. The UI accepts static PNG/JPEG/WebP up to2MiB, inspects dimensions before decoding and normalizes visible decoded pixels/alpha. No source file metadata, executable format or external URL is adopted.

City format2 requires `mappo.imagery/1`; Schema12 and every existing byte/token/depth/work/history/search/entity/relation/geometry limit remain unchanged. Old readers refuse this unknown required domain. Actual world geometry alone determines collision, water interaction, selection and access. Full artwork defaults to an aspect-preserving local bounding-box cover without polygon/hole clipping, following the building pose; RI-02 supplies independent alignment controls. Save/Open and Undo/Redo preserve exact accepted chunks. Image-bearing stamp capture refuses until RI-03 rather than dropping pixels.

All three edits require ordinary exact consent and original creation/reshape authority. Pixel metadata cannot grant permission or access. Malformed data, forged actual deltas, missing domains, exhausted resources, stale reviews and cancellation leave accepted state unchanged. Inline pixels are counted in archive/history storage; no unmetered persistence side store exists.


## RP-01 Palette foundation

API0.72.0 exposes `world.getPaletteContract()`, `world.inspectStylePack({text})`, `world.inspectPaletteState({text})`, `world.resolvePaletteStyle({text,slot,point,targetId})` and `world.resolvePaletteJunction({text,junctionId})`. These inspect detached data only. Results are frozen and have no install/edit authority. Built-in fallback is represented by null binding/recipe. State resolution uses the current accepted physical context and a fresh6M meter; pack inspection uses2M. No Palette state can yet be stored in a city envelope, applied or rendered. RP-02 and subsequent batches introduce those capabilities separately.

See [the exact Palette data contract](../../reference/PALETTE_FORMAT.md). Existing illustrated packs and city formats remain unchanged.

### Boundary-linked building artwork extension

Image-bearing footprint edits now retain source coordinates in optional `imagePlacement.warp.polygons`, shaped like the physical polygon/ring arrays. Points are affine image-frame UV coordinates, using full right/up axes and an image rectangle from -0.5 to 0.5. The current footprint supplies destination controls. City saves and illustrated standalone stamp packs containing the mapping require `mappo.image-warp/1`; earlier readers refuse it safely. No public method, closed alignment-request field, API version or Schema12 limit changes. Source imagery remains immutable, with no additional physical permissions.

Manual footprint edits, single-building rotation and single-building movement may repair that selected building's own exclusive public authored connector when it does not carry a bridge. Bridged connectors retain their original crossing workflows and deck permission checks. Its identity, origin, width, rights and binding survive; all changed companions remain part of exact reviewed consent and atomic history. Shared/private paths, other connector dependencies, hard locks and explicit policy denials remain enforced. Group and network transforms retain their existing automatic-origin admission rules. No clearance, reconstruction or access-loss permission is inferred.

Explicit artwork realignment or Fit resets deformation, including opacity/clipping submitted through the current alignment form; Undo can restore it. Extreme boundary edits can fold the visual mesh. See the current project-format extension for persistence details.


## Visual detail sources

Use the Visual detail editor to create and paint a source, then Review/Apply. The saved source shares the city archive; generated instances are not physical entities. Programmatic inspection uses `Mappo.world.getScatterContract()` and `Mappo.world.inspectScatter({sourceKey})`. Programmatic edits use `Mappo.edit.previewScatter({text,expectedRevision})` and the existing Apply/Cancel commands. Physical conversion is explicit and uses `Mappo.edit.previewScatterConversion({sourceKey,instanceId,definitionId,expectedRevision})`; no physical placement occurs during preview.


## Saved built-in appearance (RCV-08B)

In the application, open Palette → Appearance, select City/Region/Object and a compatible appearance section, enable the fields you want to override, then Review and Apply. Use inherited removes a field; Reset this scope and Clear all are reviewed edits. Save normally to keep the settings in the same city file. Explicit Palette artwork retains priority. Temporary Workspace roof/light Preview overrides are session only.

```js
const canvas = {
  format: 'mappo-canvas-state', formatVersion: 1,
  requiredDomains: ['mappo.canvas-appearance/1'],
  defaults: {surfaces: {road: {color: '#665544ff', variation: 0.5}}},
  regions: [], objects: []
};
const text = JSON.stringify(canvas);
Mappo.world.inspectCanvasAppearance({text});
const review = Mappo.edit.previewCanvasAppearance({
  text, expectedRevision: Mappo.world.getSnapshot().revision
});
Mappo.edit.apply(review.reviewId, []);
```

A nonempty section requires envelope4. Current-schema saves1/2/3 remain supported; clearing the last saved appearance recomputes the otherwise required envelope. Frozen older applications refuse envelope4. Keep a copy before opening the new save in a different version.


## RCV-08D automatic matching

`world.getArtworkMatchingContract()` returns matching1 and its closed authoring schema. `world.inspectArtworkMatching({text})` validates a detached policy without changing a pending review. `world.explainArtworkMatch({targetId})` reports the selected building’s actual source and fallback reason. `edit.previewArtworkMatching({text,expectedRevision})` and `edit.preview({operation:"artwork-matching-edit",text,expectedRevision})` share Review, `edit.apply(reviewId,[])`, Cancel and history.

Matching1 is saved as optional matching in envelope6 with mappo.canvas-matching/1, requiring the existing nonempty artwork catalogue. No matched images or per-building auto bindings are saved. Existing manual artwork wins; rectangle-only native-size matching uses stable seeded weighted choices. Inspect the contract for exact fit, priority, hash and unchanged work/resource rules. Earlier builds refuse6; clearing matching returns to otherwise necessary envelope5.


RCV-09C1 adds `world.getCanvasPresetUpdateContract`, `world.inspectCanvasPresetUpdate`, `edit.previewCanvasPresetUpdate` and `edit.previewCanvasPresetTracking`. One canvas-preset2 family can be tracked through envelope7/root presetUpdates; v1 presets remain untracked. Updates require the same lineage and a strictly newer revision. All choices are explicit per displayed union path. Local changes pin owned city defaults; Reset local restores selected owned base fields and unpins; Untrack preserves appearance. All edits use Review/Apply, exact empty physical consent and atomic history. Claimed source metadata is saved only for tracked v2 presets. See ../../plans/0.4x/royal-canvas-rcv09c1.md.


RCV-09C2 adds `world.getArtworkUpdateContract`, `world.inspectArtworkUpdate`, `edit.previewArtworkUpdate` and `edit.previewArtworkTracking`. One artwork-pack2 family uses compact baseline metadata, whole-entry pins/tombstones and explicit orphan cleanup. Envelope8/root artworkUpdates stores comparison state without historical pixels. Existing v1 packs and09C1 preset updates are unchanged. All edits use Review/Apply and exact empty physical consent.


RCV-09B2 adds world.getThemeContract(), world.inspectTheme({text}) and edit.previewThemeImport({text,selection,expectedRevision}), plus generic theme-import. Theme1 is a detached snapshot containing optional materials, appearance, artwork and matching templates. Explicit selection; rules skipped by default; fresh copies; one atomic Review/Apply and Undo. Existing local preset changes pin owned fields; artwork tracking is not adopted. No new city root/domain/envelope. See ../../reference/theme/1/schema.json and ../../plans/0.4x/royal-canvas-rcv09b2.md.

## Updating tracked theme parts together

Open Palette → Themes → Update tracked theme parts, choose an update-bundle1 file, explicitly select wanted existing tracked parts and material targets, then review the native conflict choices. Review and Apply accepts the group once. Cancel preserves the city; Undo reverts every selected part together. This route does not install untracked families or enroll snapshot themes. See [the complete coordinator contract](reference.md#rcv-09c3a--tracked-theme-part-update-coordinator).
