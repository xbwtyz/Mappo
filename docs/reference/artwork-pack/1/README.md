# Artwork pack1

RCV09A portable catalogue-art exchange; closed grammar and example in this directory. Runtime helpers live in src/native/preview-artwork-pack.js. This is a detached artwork-only file, not a city, Palette recipe collection, stamp pack or update manifest.

Exact root order: format, formatVersion, requiredDomains, name, metadata, resources, entries. Format mappo-artwork-pack, version1; domains exactly [mappo.artwork-pack/1,mappo.canvas-artwork/1]. Resources/entries reuse catalogue1 types, sorted by logical key; quarterTurns sorted numerically. Every entry resource exists; every resource is used. Unique keys per namespace; __proto__/constructor/prototype refuse. Noncanonical imagery, unsupported fields/domains/versions, unsafe JSON/Unicode and exhausted native guards refuse. Schema validation alone does not establish semantic or resource admission.

Palette → Artwork catalogue → Export selected artwork exports accepted selected entries and their resource closure only. Import artwork pack validates one file and installs all entries unassigned with fresh keys through one ordinary catalogue Review/Apply; repeat imports are separate, not updates. Existing assignments, rules, Palette, scatter, physical geometry and other data stay unchanged. Source logical keys never address destination world entities. No cross-domain/pixel-content deduplication.

Pack metadata is explicitly file-only. Entry-level attribution persists in city catalogue records. Pack name, author, description and license do not survive city Save/Open/re-export automatically; retain the original file. No persisted lineage, revision or update ownership in09A. Existing Palette packs/updates/stamps remain supported through their old routes.

The file limit is existing20MiB bounded JSON; this is not a compressed PNG/JPEG input. Existing per-image, combined decoded-pixel/record, archive/history/work allowances still apply independently. Larger packs can refuse even when individual images fit. No limit changes; no new city schema/envelope/API. Existing08E readers safely refuse the unknown detached file and can open city data produced after09A import.
