# Operation Border Broadening — ARES P7

Owner approved the direction and continuation: separate an invisible, mutable city envelope from roads and defenses. Historical Border Control remains a fallback, not rewritten. PR #164; Schema 11 unchanged.

## Research architecture
The initial user outline becomes an accepted spatial domain capable of manual editing and bounded adaptive expansion. Separate physical traversable graph, virtual arrangement closure, and actual walls/gates/towers. Virtual edges cannot supply traversable connectivity or street frontage. Preserve infrastructure, selected geometry, source records and independent verification. Contraction requires explicit reconciliation and destructive consent, not silent deletion. Fixed mode is a possible alternative; adaptive default is proposed. Persistence, virtual identity, frontage reclassification and defense adaptation need qualification; no schema change authorized.

## Dependencies verified at 64adc7d9b3d52d5a6b31556af77ccc3de25c9c7f
- src/generators/layout.js creates a physical boundary ring before clipping roads and extracting land.
- src/core/road-graph.js treats boundary flags as protected and includes them in graph connectivity.
- src/core/road-faces.js and the P6 budgeted equivalent demand a matching exterior ring and exact area coverage.
- src/generators/fortifications.js derives new walls from the outline; existing saved wall geometry is independently validated.
- src/core/validate-layout.js checks total coverage. Separating geometry requires frontage and land validation, not just removing a flag.

## BB01 — detached dual-graph census
Use all 56 frozen boundary cases plus the separately reported Radial-16 control. Partition pure generated boundary roads (no selected or separately protected records) from physical roads for measurement only; keep original arrangement for existing face extraction. Measure before/after physical connectivity, conflicts, virtual-only nodes, exact movement, outside segments and affected frontage. Compare physical moved graph to independent legacy graph oracle. No claim that projection is an accepted city: virtual edges cannot disguise disconnected streets, and the old outline remains unchanged. Test negative connectivity control. Existing 64M root / 4M candidate ceilings. No production changes.

## Following milestones (research plan)
BB02 virtual arrangement closure; BB03 bounded adaptive expansion; BB04 reshaping/contraction; BB05 independent street reconstruction; BB06 face extraction; BB07 land reconciliation; BB08 landscape and defense compatibility; BB09 unified recovery; BB10 fresh-city qualification. Sequence can be revised after evidence. Separate approval for schema changes, expanded destructive permissions, live integration, merge or publication. Preserve historical 46/56 valid road-network result; no complete city claim. GitHub-only CI.
