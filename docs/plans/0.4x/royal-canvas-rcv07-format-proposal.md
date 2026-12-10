# RCV-07 — persistent environmental detail proposal

Status: owner approved 2026-12-10 after reviewing persistence, compatibility and recovery consequences ("ok, sounds beneficial, approved"). Ratified for bounded RCV-07 implementation/qualification, envelope3/scatter1/API0.63.0 and the exact proposed new ceilings. Existing limits remain; no schema11 migration, merge, release or RCV-08/09 authority. Baseline branch head e29a436bbc17f7e9bb907a805da6d4eb69136a1a; RCV-06 hosted qualification was still running when preparation began. RCV-05 remains pending.

## Why a decision is required

The Royal Canvas contract requires a separately approved closed grammar before accepting new saved data. Palette1 is closed and has no distributions/suppressions. RCV-07 needs persistent paint sources, seeds, variants and suppressed-instance identities. Session-only scattering would not satisfy its Save/Open and suppression-replay requirements. Recommended solution: a separate versioned scatter extension, without changing Palette1 or physical Schema12.

## Recommended format boundary

Use portable city envelope formatVersion3 only for cities containing scatter. Add exactly one optional top-level `scatter` field and mandatory required domain `mappo.canvas-scatter/1`. All other envelope requirements remain; Schema12 project/world and Palette1 retain their existing grammars and bytes/meaning. The scatter object's required domain list is exactly [`mappo.canvas-scatter/1`]. No arbitrary metadata, scripts, functions, shaders, executable URLs, external image references or unknown fields in the new grammar.

Existing current-schema envelope1/2 cities continue opening without migration of their accepted physical data. Saving a city without scatter uses its existing supported envelope rules; removing the final source may return to the original envelope form only through a reviewed edit. Older builds must refuse format3 atomically; never silently strip distributions. Schema11 and earlier remain unsupported. No new style-pack grammar in this batch; built-in scatter definitions are versioned algorithm inputs, and optional existing stamp references use established asset/resource closure. Portable scatter style packs remain RCV-09 work.

## Closed grammar

Every property shown below is required unless expressly described as a tagged alternative. Object keys outside these lists refuse. Array keys/identities are unique in their declared scope. JSON numbers must be finite, canonical (no negative zero), and within declared bounds. Names are nonempty Unicode strings of at most256 characters. Keys match `[A-Za-z0-9][A-Za-z0-9._-]{0,63}`.

```json
{
  "format": "mappo-scatter-state",
  "formatVersion": 1,
  "requiredDomains": ["mappo.canvas-scatter/1"],
  "sources": [
    {
      "key": "forest-west",
      "name": "Western grove",
      "algorithm": "grid-jitter-1",
      "seed": 42,
      "cellMetres": 8,
      "density": 0.7,
      "minSpacingMetres": 4,
      "operations": [
        {
          "key": "paint-1",
          "mode": "paint",
          "shape": {"kind":"stroke","points":[{"x":0,"y":0},{"x":24,"y":0}],"radius":12}
        }
      ],
      "variants": [
        {
          "key": "oak",
          "weight": 3,
          "appearance": {"kind":"builtin","key":"oak"},
          "scale": {"min":0.8,"max":1.2},
          "rotationDegrees": {"min":0,"max":360}
        }
      ],
      "exclusions": {
        "buildingClearanceMetres": 1,
        "roadClearanceMetres": 1,
        "pathClearanceMetres": 0.5,
        "waterClearanceMetres": 0.5,
        "protectedAreas": true,
        "custom": []
      },
      "suppressed": []
    }
  ]
}
```

State keys: format, formatVersion, requiredDomains, sources. Source keys: key, name, algorithm, seed, cellMetres, density, minSpacingMetres, operations, variants, exclusions, suppressed. Operation keys: key, mode, shape. Modes: paint or erase. Shapes use the existing validated polygon-with-holes or round stroke grammar and existing geometry limits, without a material binding. Paint and erase apply in source order, as with ground painting; erasing edits source coverage, never physical geometry.

Variant keys: key, weight, appearance, scale, rotationDegrees. Appearance is exactly either `{kind:"builtin",key}` with builtin key oak/pine/shrub/rock, or `{kind:"stamp",definitionId}` referencing an existing decorative-building assetDefinition in this city. Functional stamps refuse as scatter variants. Scale and rotation have exactly min/max. Every value range is inclusive and min<=max. Stamp imagery/resources remain in the existing canonical asset/resource graph, never copied per derived instance. Deleting a referenced stamp refuses until distributions are explicitly rebound or removed. No automatic capture or implicit asset import.

Exclusion keys are exactly the six shown. Custom is an array of existing validated shape values. protectedAreas is boolean; all other clearances are metres. Suppressed is an array of unique canonical instance-ID strings, each at most128 characters, tied to this source's key/seed. Shape points remain in world metres and within the existing coordinate envelope.

## Proposed additional ceilings (no existing limit raised)

| Item | Proposed value |
| --- | ---: |
| Sources per city |64|
| Paint/erase operations, all sources combined |512|
| Variants per source |8|
| Custom exclusion shapes, all sources combined |128|
| Suppressed IDs, all sources combined |4,096|
| Candidate cells evaluated, all sources combined |131,072|
| Derived instances per source |4,096|
| Derived instances per city |8,192|
| Seed |unsigned32-bit integer|
| Cell size |2..100m|
| Density |0..1 probability per candidate cell|
| Minimum spacing |0..32m|
| Exclusion clearance |0..32m|
| Variant weight |integer1..100|
| Scale |0.25..4|
| Rotation |0..360degrees|

These are new proposed ceilings for new data, not claims of measured safe capacity. Count the scatter root, each source, operation, variant, custom exclusion and suppressed ID against the existing shared9,216 physical+appearance record allowance. Continue charging every field, shape, reference and generation/validation operation to existing work meters. Preserve9,216 entity/appearance records,10,240 physical relationships,20MiB archive,4,194,304 decoded pixels, individual image limits, Review2M/Apply4M/independent6M work, and current history limits. Derived instances are not accepted entities or new resource records. Their new count budget is separate, bounded and subject to qualification. Refuse oversized work/counts atomically; no silent truncation, dropped suppressions or reduced coverage. If these proposed caps cannot qualify under existing work limits, report the measured failure and obtain a revised decision rather than relaxing old limits.

## Deterministic placement and source lifecycle

Algorithm `grid-jitter-1` has a world-origin grid; candidates are addressed by signed cell coordinates. Instance ID is canonical `sourceKey:seed:cellX:cellY`. The uint32 function and streams are pinned below; golden vectors must be tested before accepting data. Never use Math.random, wall time, camera coordinates, frame order or mutable iteration order. World-origin grid and these independent hash streams mean density/weight/range edits do not regenerate candidate identities.

The normative integer stream is:

```js
function stream(key, seed, ix, iy, salt) {
  let s = (2166136261 ^ seed) >>> 0;
  for (let i = 0; i < key.length; i++) s = Math.imul(s ^ key.charCodeAt(i), 16777619) >>> 0;
  let n = s ^ Math.imul(ix, 374761393) ^ Math.imul(iy, 668265263) ^ salt;
  n = Math.imul(n ^ (n >>> 13), 1274126177);
  return (n ^ (n >>> 16)) >>> 0;
}
```

Salts: density0x243f6a88; x-jitter0x85a308d3; y-jitter0x13198a2e; variant0x03707344; scale0xa4093822; rotation0x299f31d0; spacing-priority0x082efa98. Convert a stream to u in[0,1) by dividing by4294967296. Candidate center is `((cellX+0.2+0.6*ux)*cellMetres,(cellY+0.2+0.6*uy)*cellMetres)`. Density accepts when u<density. Variants are sorted by key, selected by cumulative integer weight against u*sum; scale/rotation linearly interpolate their ranges. Derived positions/sizes are rounded to millimetres and angles to0.001degrees with negative zero canonicalized; derived values are never serialized as source. Builtin conservative canopy radii before scale: oak2.5m, pine2m, shrub0.8m, rock1m; all artwork must stay within that radius. These dimensions version with grid-jitter-1.

Use density acceptance, ordered mask inclusion, stable weighted variant/pose selection, then full visual-footprint exclusion and deterministic within-source spacing. The whole conservative visual bound must fit the painted coverage and avoid custom/excluded physical geometry, including holes; do not merely test the center point. Stamp imagery overhang must be included in its conservative bound. Built-in shapes have documented finite bounds, shared by drawing and exclusion checks. Physical scene indices are read-only derived inputs. A candidate survives spacing only if no eligible neighbor within the sum of both visual radii+minSpacingMetres has a smaller uint32 spacing priority (cell coordinates as final tie-break). This is deterministic local-minimum thinning, not a promise of maximal packing. Include neighbor evaluations in the combined candidate/work budgets and use conservative maximum variant bounds to find the finite neighborhood. Spacing is within each distribution; overlapping separately painted sources may overlap intentionally, avoiding hidden cross-source identity changes.

Camera culling changes draw submission only. Suppressed IDs are retained even when an instance is currently absent due to density/mask/exclusion, so it remains suppressed if it returns. A physical edit reevaluates affected exclusion neighborhoods; unrelated candidates retain identities/poses. Seed or cell-size replacement can orphan suppression identities: require explicit reviewed reset/reseed consent and preserve the prior source in Undo history. Source-key changes are replacement operations, never implicit rename. Names can change freely. Algorithm-version changes require an explicit future support decision, never silent regeneration on load.

## User workflow and physical conversion

Add a Visual detail distribution tool with source list, seed, density/cell size/spacing, weighted builtin/stamp variants, size/rotation ranges, exclusion clearances, polygon/stroke paint/erase, and suppress/restore actions. Show that these are visual-only and are excluded from ordinary physical picking/snap/collision/access. An explicit decoration inspection mode can address stable instance IDs without changing normal building/road selection.

All source/mask/suppression edits preview non-destructively, then Review/Apply with stale-revision protection and atomic Undo/Redo. Cancel/refusal preserves accepted city and distribution. Save/Open retains the source grammar and suppressions; generated instances remain disposable derived data. Physical mode hides scatter. Built-in appearance can be disabled without deleting sources.

`Convert using stamp` is explicit: owner chooses an existing decorative-building stamp, reviews its actual physical footprint/height and normal placement effects, then applies through Engine F's standard placement/authority/independent validation. This creates an ordinary physical decorative building, not a new physical tree kind or automatic obstacle. Refuse functional stamps in this initial conversion route. Successful placement and suppression of the originating instance must be one atomic transaction/history entry. Refusal, stale review, resource exhaustion or cancel leaves both unchanged. Undo removes the physical placement and restores the visual instance; redo reapplies both. The additive command grammar is specified below, with no bypass of existing stamp/placement validation. No implicit bulk conversion.

## Public command boundary

Propose API0.63.0 for the additive scatter feature; preserve all existing method behavior, positive/negative contracts and frozen versioned baselines. New read APIs: `Mappo.world.getScatterContract()` returns immutable format/algorithm/bound information; `Mappo.world.inspectScatter({sourceKey})` returns read-only admitted counts/instance identities/work, without mutation authority. The request has exactly sourceKey. Instance enumeration is bounded by the same derived-count budget, never an unbounded world scan with a second allowance.

New review commands:

- `Mappo.edit.previewScatter({text,expectedRevision})`: exact keys, text is the complete scatter-state JSON; expectedRevision is the accepted nonnegative integer revision. The existing document/project identity and capability checks also apply. Review reports source/mask/suppression changes, candidate/instance/record counts, archive/history estimates and charged work. No implicit physical edits.
- `Mappo.edit.previewScatterConversion({sourceKey,instanceId,definitionId,expectedRevision})`: exact keys, one currently present nonsuppressed instance and one existing decorative stamp; pose comes from the deterministic candidate, with no caller-supplied hidden position. Existing normal placement rules govern the physical result. Clearance/reconstruction authority is false; a blocked placement refuses rather than offering an implicit demolition path.
- Apply through the existing reviewed Apply boundary with exact review token, accepted revision, explicit listed affected-ID consent, independent validation and original work limits. The review's scatter/project changes are one atomic entry. Do not invent a second, weaker Apply endpoint. Source-only and conversion previews must be distinguishable in immutable review diagnostics; malformed/foreign/stale reviews refuse.

No new executable exports, raw arbitrary world setters or bypass of stamp/placement checks. Public methods must remain read-only or use the established Review/Apply authority. API0.63.0 and domain support are proposal elements requiring this approval; no API or runtime version has changed in this draft.

## Required implementation evidence

Complexity: high, because this introduces versioned saved appearance records and an atomic physical/visual transaction. Separate the validator/serialization, deterministic evaluator, editor preview/history and conversion changes into reviewable steps within the approved RCV-07 batch; preserve every existing case and source-bound qualification gate.

Positive witnesses: golden hash/identity vectors; density edits; negative grid coordinates; weighted variants; ordered paint/erase; concave/holed masks; complete canopy/overhang exclusion from buildings, roads, paths, water, protection/custom masks; within-source spacing; region/world-bound edges; source-name changes; camera/DPR/zoom stability; fresh load and save replay; suppression restoration; local exclusion updates; normal picking independence; preview/cancel/apply/stale/UndoRedo; conversion success plus collision/authority/work refusal; safe missing references and resource closure. Measure actual candidate/instance counts, per-pass time, save/archive/history size, retained cache estimates and resource ownership at proposed ceilings in both supported browsers.

Negative witnesses: unknown/accessor keys, nonfinite values, invalid Unicode/IDs/ranges, unsupported format/domain/algorithm/builtin/stamp kind, duplicate keys/suppressions, malformed/holey masks, out-of-envelope geometry, unknown/dangling stamp references, counts/work/archive/decoded-image/history overages, malformed version3 load and attempted downgrade/data stripping. Preserve original document on every refusal. Keep all39 workers, existing same-run/source/build/attempt aggregate, individual limits and900-second RP-10 journey guards. No automatic Grand, merge, release or capacity raise.

## Approval requested

Approve this envelope3/scatter1 design and its proposed new ceilings for bounded implementation/qualification, preserving all existing limits. Leave existing Palette1/style packs and physical Schema12 unchanged. This decision does not approve RCV-08/09, expanded asset capacity, any publishing action, or guarantee that the proposed new ceilings have qualified. The public requests above are included in the requested decision; no further format approval is inferred beyond this exact boundary.

## Normative hash golden vectors

Streams appear in the salt order listed above.

```json
[
  {
    "args": [
      "forest-west",
      42,
      0,
      0
    ],
    "outputs": [
      1463473201,
      2492306430,
      3731054169,
      2402047443,
      1241957653,
      2815627970,
      3114017419
    ]
  },
  {
    "args": [
      "forest-west",
      42,
      -1,
      2
    ],
    "outputs": [
      3309204934,
      2583323834,
      3790827834,
      564099411,
      1995807253,
      1643887001,
      2368844245
    ]
  },
  {
    "args": [
      "grove",
      4294967295,
      -50000,
      50000
    ],
    "outputs": [
      3789546737,
      1951282648,
      4097426726,
      568329210,
      2045733081,
      2539284590,
      3571136233
    ]
  }
]
```
