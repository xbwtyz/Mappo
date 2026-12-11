# Tracked appearance presets

Open **Palette → Appearance**. The existing Import/Export city appearance preset controls keep their original, untracked v1 behavior.

**Export updateable preset** exports your accepted authored city defaults as a new preset family at revision1. Enter its name and claimed creator/license information, then export. This does not install it or edit the city. Repeating the same export draft produces identical bytes. It exports authored city defaults only; it does not bake inherited values, region/object overrides, images, viewing controls or physical city data into the file.

**Install tracked preset** accepts a canvas-preset2 JSON file. Each supplied field has Keep local / Use incoming choices. Use incoming fields become owned by that installation; Keep local fields remain unowned. Select at least one incoming field, Review, then Apply. A city can track one family. Tracking and appearance are accepted together and can be undone together.

**Update tracked preset** accepts a strictly newer revision of the same family. The table shows installed base, current authored value (including absence), incoming value and local pins. Unchanged tracked fields initially use incoming values. Local changes and pinned fields initially stay local. New/unowned fields are opt-in. Removed fields initially preserve your current value and detach from tracking; explicitly choosing Return to inheritance deletes that city-default field. All-Keep still advances the installed base when applied.

Existing appearance edits and ordinary v1 imports automatically pin changed owned city defaults. A pin survives even when a later base happens to equal your local value. Clearing defaults keeps tracked absence as a local choice. Region/object-only changes do not pin city defaults.

**Manage tracked preset** lets you select owned fields and prepare a reset to the installed base, clearing their pins. Review/Apply accepts the reset. Untrack removes the update metadata while retaining current appearance. Export installed base returns the exact retained canonical preset, including its original family, revision and claimed metadata. To track another family, untrack the old one first.

Save the city to retain the installed base, owned paths and pins. These saves use envelope7; older MappoStudio builds refuse them safely. Removing tracking returns the envelope to the highest capability still present. There is still one portable city save. Undo/Redo and local recovery restore appearance and tracking together.

Region/object overrides, explicit Palette artwork and attached/catalogue artwork keep their existing priority and can mask city defaults. Viewing settings remain session-only. Creator names and licenses are supplied claims, not verified identities or rights. Stamps and earlier pack formats omit city preset tracking; keep the source city to retain it.

Later revisions are authored externally using [canvas-preset2](../reference/canvas-preset/2/schema.json), retaining the same lineage and increasing revision. The [examples](../reference/preset-updates/1/examples.json) demonstrate local-preserving update choices. General publishing/update-authoring UI, combined themes, scatter preset persistence and artwork updates are deferred.
