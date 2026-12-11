# Royal Handbook — MappoStudio native editor

Development build 0.4.0-dev · Schema 12 · API 0.72.0.
Historical handbook baseline: qualified Royal Lexicon 61e56e739c3d00b592b8cae4d00b0a6b1cb8c3ad, Native Qualification [47423014261](https://github.com/xbwtyz/Mappo/actions/runs/47423014261). Not a release or deployment.

[Manual inspection checklist](native-inspection.md) · [Developer API](../api/0.72.0/reference.md) · [Campaign](../plans/0.4x/royal-renovations.md)

## Update tracked theme parts together (RCV-09C3A)

Open **Palette → Themes → Update tracked theme parts** and choose one update-bundle1 JSON file. Materials, appearance and artwork start at **Skip**. Choose **Update existing** for wanted parts; choose each material destination explicitly. Only already installed/tracked matching families with strictly newer incoming revisions qualify. A snapshot theme's appearance/artwork is not automatically enrolled; native tracked installation remains in the individual controls.

Use **Focused part**, **Focused change** and **Decision** to review base/current/incoming values. Existing local recipes, appearance pins and artwork deletion choices keep their native rules. Palette Keep preserves customizations/required removed recipes; untouched base recipes can still refresh. Artwork cleanup starts off and only lists superseded unused images eligible for removal. Existing manual users, matching references and shared images remain protected.

**Review selected updates → Apply updates** accepts every selected part together, with one Undo. A failed final part accepts nothing. Selected base revisions can advance even when you keep all visible local values. Matching rules and groves stay unchanged, though updated artwork can change matches or fallbacks. Cancel releases the file and preview without accepting changes. Apply or Reload a pending scatter draft first, even if its panel is closed; Close retains that draft.

Keep original update files: this route provides no complete bundle export or old-pixel reset. A wrapper adds no saved theme identity, ownership or city format. Existing individual updaters and portable saves remain available.

## Combined themes with scatter settings (RCV-09B4)

Open **Palette → Themes → Export theme**. Select up to four accepted vegetation/prop sources to include their settings. Selecting none exports the existing theme1 file; selecting sources exports theme2. Painted areas, custom masks, suppressions, city identities and prop images stay out of those profiles. Their nested author/description/license fields are empty because the city does not retain those claims.

In **Import theme**, each profile starts at **Skip**. Choose **Add empty source** for the profiles you want. For each custom prop slot, use the shared slot picker and destination list to choose an existing decorative stamp or a built-in prop; install custom props separately first. Switching a profile to Skip clears its mappings. The single preview can show an appearance sample, which does not predict placement.

**Review → Apply** accepts all selected theme parts and new empty sources together, with one Undo. Existing groves and the physical city stay intact. The result lists the added source names. **Open Vegetation and props** selects the first new source and leaves drawing off. Paint, draw polygons (E finishes drawing), erase or exclude areas, then Review and Apply that distribution as a separate edit. Undo paint returns to empty sources; Undo theme removes those sources and reverses the other theme changes.

Apply or Reload any pending scatter draft before opening Themes, even if its panel is closed. Close retains that draft. Ordinary theme exchange does not update a tracked combined theme or replace existing groves. All saved formats and limits remain unchanged; applied cities still open in09B3, which safely refuses the detached theme2 file itself.

## Scatter settings presets (RCV-09B3)

Open **Visual detail → Vegetation and props**. **Export selected source preset** copies the selected accepted source's seed, density, cell size, spacing, complete variant weights/ranges and ordinary clearance settings. Apply or Reload any pending draft first. The file excludes painted areas, custom exclusion masks, hidden identities, city coordinates, physical stamps and image pixels. Name and supplied author/description/license are file-only claims. Keep original artwork and stamp files separately.

**Import scatter preset** reads one settings file, shows every setting and gives one appearance-only sample. For each custom prop slot, explicitly choose an existing decorative stamp or a built-in prop. Matching names never choose a stamp automatically. The slot picker reuses one destination list even with many stamps. No asset is installed, and the sample does not predict where objects will fit.

Click **Add as new draft source**, then **Paint → Review distribution → Apply reviewed detail**. Adding alone changes no accepted data and arms no drawing tool. Profile and painted area become one ordinary scatter edit/Undo action. Or Review and Apply without painting to save an empty source's settings; it consumes one of64 source slots and creates no instances. A new source identity, destination obstacles and mapped stamp size can change placement even with the same seed. Minimum spacing remains within each source; overlapping groves can overlap each other.

Cancel before Add releases the file and mappings without changing the painter. After Add, **Reload saved sources** or **Cancel review** discards the ordinary draft; **Close** hides it and retains its work. Save includes accepted state only. Apply or Reload the draft before another preset exchange. Changed/replaced cities invalidate an open import, and an already staged stale draft requires explicit Reload. Built-in pines still point north without rewriting stored rotation ranges; filled live polygons, E to finish drawing only, persistent pending areas and separate Review/Apply remain.

The file is an independent whole profile for a new source. There is no preset shelf, tracked family, update operation, existing-source replacement or tracked combined-theme ownership. Combined theme2 exchange is described above. Schema12/scatter1 and portable envelopes1–8 stay unchanged. Applied cities open in the preceding09B2 build; that build safely refuses detached preset files. Schema11 migration remains excluded.

## Combined theme snapshots (RCV-09B2)

Open **Palette → Themes → Export theme / Import theme**. A theme bundles selected material collections and city slots, authored procedural defaults, catalogue artwork and optional rectangle-only matching rules. It is an independent snapshot; importing again creates another copy.

Export from accepted state: select collections and their current city slots, choose artwork, optionally include authored appearance and rules, and enter theme name/claimed metadata. **Include selected dependencies** explicitly adds collections/artwork needed by selected bindings/rules. No physical city data, painted areas, scatter, building assignments, regional/object overrides or update-tracking bases travel with it.

Import: choose one theme file. Include/exclude collections and artwork; Keep current or Use incoming for supplied material slots and individual appearance fields. Unmentioned settings stay. Matching starts **Skip**; explicitly Add disabled or Add enabled only after reviewing its dependencies and destination matches/fallbacks. Existing custom overrides, attached images, manual artwork and per-building Procedural modes retain priority. **Include required dependencies** resolves visible selection requirements; it never silently chooses existing art by name.

Preview the whole choice on the map, **Review theme**, then **Apply theme** once. Undo/Redo reverses/replays the complete transaction, including any newly pinned owned procedural settings. Existing artwork update ownership remains; imported art is untracked. Save/Open uses the usual single city file with existing formats1–8. Theme name/metadata are file-only; retain source files. The example is a tiny technical fixture, not a finished demonstration theme. Reusable scatter presets and combined-theme updates remain deferred.

## Tracked artwork updates (RCV-09C2)

Current development API is0.69.0; the older baseline above documents the original handbook. Open **Palette → Artwork catalogue** for **Install tracked artwork**, **Update tracked artwork**, **Manage tracked artwork** and **Export updateable artwork**.

1. Export selected accepted catalogue entries as a new artwork family at revision1, or choose an externally authored artwork-pack2 file to install. Installation adds unassigned entries; existing assignments and rules do not change.
2. For an update, choose a strictly newer revision of the same family. Compare installed base, current and incoming entry definitions. Local edits, local deletion and explicit Keep choices stay pinned; Use incoming explicitly replaces the complete entry and clears its pin. New entries require explicit selection. Removed source entries are kept as ordinary local artwork unless explicitly deleted; referenced entries cannot be deleted.
3. Preview current/incoming swatches and the map. Superseded unused images stay by default; optionally select eligible images for removal to save capacity. Shared images still used elsewhere are protected. Read affected manual/automatic users and fallback counts, then Review and Apply one reversible edit.
4. Save the city normally to retain tracking, current images, assignments and rules in the same file. Manage → Untrack removes only comparison metadata. Undo/Redo uses the existing bounded session history.

One family may track32 entries/32 resources. Keep the original pack: the saved comparison baseline contains image fingerprints and definitions, **no historical pixels**. There is no Reset to old artwork or complete historical-pack export. Exporting current artwork creates a new family, not a new release attributed to the original author. Author/license text is a supplied claim. Ordinary artwork-pack1 imports/exports remain available without acquiring tracking ownership. Envelope8 saves require this build; older builds safely refuse them. There is still one portable city save. Later combined themes and scatter settings remain deferred.

## Start safely

Download the standalone HTML from the exact successful Native Qualification browser artifact, extract it and open in Firefox or Chromium. It runs offline. Use a disposable city or a backup for experiments. Generate a seeded city or enable the roads-only playground. Generate and Open native replace the current world; save important work first. Use Save native to export the accepted project as JSON. Open native accepts only Schema 12; no older-save migration. Undo/redo is bounded session history, not a substitute for portable backups.

## Editing model

Single-click an object to select it. Shift-click to adjust a selection; C cycles overlapping objects at the hovered location. Right-click for contextual commands and overlap selection. The inspector shows object facts and eligible primary actions; More commands and Advanced tools expose additional controls. Zoom with the wheel, drag unoccupied space to pan, use Fit city or Focus selection to frame objects.

A LIVE gesture is a detached, unvalidated drawing. Release or finish drawing to request a verified REVIEW; the accepted city is unchanged until Apply. Read all effects, particularly access changes and retirements. E applies the current review; Escape cancels. Some drawing modes use E first to review, then E to apply. Optional routine gesture auto-commit only applies to eligible strict root-only operations; dependent edits, topology changes and other consent-bound changes still require review. Refusal leaves accepted geometry intact. Save exports accepted state, not an unfinished draft.

## Default keyboard shortcuts

Bindings Q/E/C/X/Y/WASD/arrows/V/P can be customized in editor preferences. Click the map to focus it first. Text entry, modal targeting and pending-review guards take precedence.

| Input | Behavior |
| --- | --- |
| Q + left drag | Move selected objects in eligible editing tools |
| W/A/S/D or arrow keys | Nudge by configured metres; E applies reviewed movement |
| X / Y | Toggle world-axis movement constraint |
| E | Apply current review; finish/review eligible drawing or placement |
| Escape | Cancel current gesture, review or targeting; exit vertex mode when idle |
| V | Enter/exit vertex mode on one eligible selected object |
| P | Restore selection-center pivot in ordinary Edit |
| C | Cycle objects overlapping the hovered map location |
| Delete | Review object deletion; in vertex point mode, review selected point deletion |
| Backspace | Remove the latest point during eligible drawing drafts |
| Ctrl/Cmd+C | Capture reusable selection clipboard |
| Ctrl/Cmd+V | Start mouse-positioned paste |
| Ctrl/Cmd+Shift+V | Preview numeric-offset paste |
| Ctrl/Cmd+Z / Shift+Ctrl/Cmd+Z | Undo / redo accepted edits |

## Move, rotate and resize

Select one or more eligible objects, hold Q and drag, or use numeric offsets. Geographic containment or administrative membership does not implicitly add objects to a group. Rotation uses the top-right circular grip; drag the pivot to set a custom center, or press P to reset. Transform handles track the selected geometry. Local building axes follow its rotation.

Ordinary boundary grips move supporting exterior sides; a corner moves two adjacent supported sides. Non-box exterior edges have their own physical grips that move the selected edge perpendicular to itself; zoom in for short or crowded edges. Unsupported corner combinations may omit corner grips; use vertex controls or numeric scale instead. **Holed buildings are the exception:** side and corner resize grips scale all rings and entrance points together about the opposite side/corner, using the rotated local frame when applicable. Territory boundary grips and independent vertex edits do not automatically scale holes. A hole can still be edited separately in vertex mode. Strict access recovery may refuse a transform if no valid connection is found.

## Create and replicate

Right-click open map space, Insert → Building (decorative or functional), Parcel, Region or Settlement. Set available dimensions and initial building orientation, then position the draft and click or E to review. Decorative buildings have no required entrance; functional insertion requires verified service. A valid-looking ghost is not proof of legal placement.

Select eligible buildings, parcels, regions or settlements. There is no separate eight-object limit; replication is subject to native world capacity and measured Review/Apply work budgets. Ctrl/Cmd+C captures the source; Ctrl/Cmd+V begins a mouse stamp. Click or E to review, E to apply. Repeat paste without copying again. Numeric paste and reflected-copy options are available under the copy controls. Copy offsets use the native coordinate envelope (up to 200,000 m per axis between legal positions); actual destination geometry must remain within ±100,000 m. Changing or deleting captured source records or their access companions invalidates the clipboard; opening or generating a world clears it. Copied disconnected buildings stay disconnected. Connected copies require legal service. Selected parent/child administrative links remap to the new copies; external parents stay linked to originals, and unselected contents are not recursively copied. In-place territory mirror is not supported.

## Vertices, holes and polygon parts

Select a single area, road or access path; V enters eligible vertex editing without refitting the camera. Click a different selectable object to exit vertex mode and select it normally. Empty-space clicks and panning preserve vertex mode, and vertex controls take priority. Pending reviews must be applied or canceled first; selection dropdown, overlap cycle and context selection remain guarded until exit. Pan and zoom remain available. Choose Control points, Polygon edges or Insert on edge / segment. Click a control; Shift-click toggles multiple points or area edges. Drag any selected control to move the selected endpoints together; shared vertices move once. Road/path endpoints use dedicated topology tools, not arbitrary vertex deletion. Right-click within the 14 CSS-pixel capture zone of an unambiguous eligible edge in vertex mode and choose Insert vertex here. The point is projected onto the edge; endpoint/ambiguity checks prevent unintended insertions. Numeric insertion fraction remains available. Review and apply before further editing.

For a selected building, parcel, region or settlement, right-click that object and choose Add hole or Add separate polygon part when available. Click the new ring's vertices; E reviews, E applies, Escape cancels. Backspace removes the last draft vertex. The original rings remain intact. For multipart holes, the clicked polygon determines the target; Advanced tools → Land Liberation also allows explicit polygon number. Geometry and existing access must remain valid. Do not confuse Add hole with full Replace selected boundary.

## Roads and access

Right-click Start road here where available, or use Create road. Click positions or existing junctions to draw a network segment; finish and review with E. Separate networks are allowed. Drag a selected junction toward another to review a weld; inspect resulting topology before Apply. Road shape controls manipulate interior points. Right-click a road and choose Split road here to review a cut at the mouse position projected onto its nearest centerline segment. Click within 9 screen pixels of an unambiguous interior vertex to promote that exact point. E applies and creates a shared junction between the two connected pieces, preserving remaining vertices. Existing access stations are preserved/remapped by the native engine. Road endpoints, ambiguous targets and invalid or protected cuts are refused. Numeric split distances are cumulative from the start. Topology controls also handle numeric split, merge and retirement when eligible. Not every crossing or junction width change is supported.

For an eligible functional building, Frontage → Pick exterior edge on map allows explicit entrance selection. Existing access must either remain valid or be recovered under the chosen permitted operation. Use explicit disconnect/reconnect/regenerate commands when intended. Strict is the default: no automatic disconnection or demolition without the appropriate verified authorization. Disconnected functional buildings are valid editor state, not connected service.

## Administration, deletion and diagnostics

Land tools expose explicit administrative links, eligible parcel consolidation and an occupant census. Spatial occupation is not ownership. Moving or copying territory boundaries does not automatically move their contents. Select a region/settlement and Delete or Review deletion: its boundary and eligible administrative links are retired, not its member objects. Mixed territory group deletion remains unsupported. Protect records with the existing rule/lock tools; permissions are not a bypass of structural integrity.

On refusal, inspect the exact diagnostic code, plain-language guidance, listed involved records and per-strategy causes. Focus involved records highlights accepted positions, not a fabricated failed destination. Some checks cannot identify a specific record. Expand Exact failed request (copy for bug report) and copy the JSON. Save the native archive, record the build commit, tool, selection and gesture, and include a screenshot. A failed candidate is not proof that all possible edits are impossible.

See the [inspection checklist](native-inspection.md) for manual verification. Automated qualification covers representative behavior, not every possible city or edit.


## Create and share styles

Open **Style Packs → The Creator’s Handbook** for offline authoring instructions, clean surface/edge PNG templates, a labeled guide and starter recipes for all sixteen supported surfaces. Selected export name and authorship lets you set metadata and create a new pack family. See the [public Creator’s Handbook](../reference/palette/1/creator/README.md) for the complete no-code authoring/export/import path, independent examples and AI handoff.

After installing a style pack, select it in **Style Packs → Apply pack to city defaults** to review all surface assignments together. Surfaces with multiple recipes require a choice. Missing surfaces, regional/object overrides and existing ground paint retain their settings. Apply is one Undo/Redo action.
