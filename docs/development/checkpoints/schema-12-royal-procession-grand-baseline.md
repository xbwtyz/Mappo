# Royal Procession — frozen Grand baseline v1

Exact qualified source: 525902900bb3070e674377eace0a882399e68e60. [Grand](https://github.com/xbwtyz/Mappo/actions/runs/46592639808) and [Fast Checks](https://github.com/xbwtyz/Mappo/actions/runs/46592639930). Cohort: [v1 JSON](schema-12-royal-procession-cohort-v1.json). 432 semantic scenarios, 1296 division trials per browser. All paired outcomes, committed strategies and retirement counts agree. Case IDs encode city size, seed, group, direction, distance. Each successful cell records strategy and retired building/path counts. Refused cells indicate expected safe refusal, not a CI failure. This compact durable ledger preserves outcomes and retirement counts, not exact entity IDs, geometry, full raw diagnostics or work metrics. Raw artifacts Firefox 15460282184 and Chromium 15459364857 have limited retention. No new acceptance threshold or engine behavior is introduced here.

| Case | Unassisted | Preservation | Full |
| --- | --- | --- | --- |
| small/42/parcels/longitudinal/0.1 | direct (0/0) | direct (0/0) | direct (0/0) |
| small/42/parcels/longitudinal/1 | direct (0/0) | direct (0/0) | direct (0/0) |
| small/42/parcels/longitudinal/12 | direct (0/0) | direct (0/0) | direct (0/0) |
| small/42/parcels/longitudinal/48 | direct (0/0) | direct (0/0) | direct (0/0) |
| small/42/parcels/perpendicular/0.1 | direct (0/0) | direct (0/0) | direct (0/0) |
| small/42/parcels/perpendicular/1 | direct (0/0) | direct (0/0) | direct (0/0) |
| small/42/parcels/perpendicular/12 | direct (0/0) | direct (0/0) | direct (0/0) |
| small/42/parcels/perpendicular/48 | direct (0/0) | direct (0/0) | direct (0/0) |
| small/42/parcels/diagonal/0.1 | direct (0/0) | direct (0/0) | direct (0/0) |
| small/42/parcels/diagonal/1 | direct (0/0) | direct (0/0) | direct (0/0) |
| small/42/parcels/diagonal/12 | direct (0/0) | direct (0/0) | direct (0/0) |
| small/42/parcels/diagonal/48 | direct (0/0) | direct (0/0) | direct (0/0) |
| small/42/buildings/longitudinal/0.1 | refused | same-provider (0/0) | same-provider (0/0) |
| small/42/buildings/longitudinal/1 | refused | same-provider (0/0) | same-provider (0/0) |
| small/42/buildings/longitudinal/12 | refused | refused | refused |
| small/42/buildings/longitudinal/48 | refused | refused | clearance-alternate-provider (2/2) |
| small/42/buildings/perpendicular/0.1 | direct (0/0) | direct (0/0) | direct (0/0) |
| small/42/buildings/perpendicular/1 | direct (0/0) | direct (0/0) | direct (0/0) |
| small/42/buildings/perpendicular/12 | direct (0/0) | direct (0/0) | direct (0/0) |
| small/42/buildings/perpendicular/48 | direct (0/0) | direct (0/0) | direct (0/0) |
| small/42/buildings/diagonal/0.1 | refused | same-provider (0/0) | same-provider (0/0) |
| small/42/buildings/diagonal/1 | refused | same-provider (0/0) | same-provider (0/0) |
| small/42/buildings/diagonal/12 | refused | same-provider (0/0) | same-provider (0/0) |
| small/42/buildings/diagonal/48 | refused | refused | refused |
| small/42/connected-roads/longitudinal/0.1 | direct (0/0) | direct (0/0) | direct (0/0) |
| small/42/connected-roads/longitudinal/1 | direct (0/0) | direct (0/0) | direct (0/0) |
| small/42/connected-roads/longitudinal/12 | refused | refused | refused |
| small/42/connected-roads/longitudinal/48 | refused | refused | refused |
| small/42/connected-roads/perpendicular/0.1 | refused | same-provider (0/0) | same-provider (0/0) |
| small/42/connected-roads/perpendicular/1 | refused | same-provider (0/0) | same-provider (0/0) |
| small/42/connected-roads/perpendicular/12 | refused | refused | clearance-same-provider (4/4) |
| small/42/connected-roads/perpendicular/48 | refused | refused | refused |
| small/42/connected-roads/diagonal/0.1 | refused | same-provider (0/0) | same-provider (0/0) |
| small/42/connected-roads/diagonal/1 | refused | same-provider (0/0) | same-provider (0/0) |
| small/42/connected-roads/diagonal/12 | refused | refused | clearance-same-provider (4/4) |
| small/42/connected-roads/diagonal/48 | refused | refused | refused |
| small/42/road-junction/longitudinal/0.1 | direct (0/0) | direct (0/0) | direct (0/0) |
| small/42/road-junction/longitudinal/1 | direct (0/0) | direct (0/0) | direct (0/0) |
| small/42/road-junction/longitudinal/12 | refused | refused | refused |
| small/42/road-junction/longitudinal/48 | refused | refused | refused |
| small/42/road-junction/perpendicular/0.1 | refused | same-provider (0/0) | same-provider (0/0) |
| small/42/road-junction/perpendicular/1 | refused | same-provider (0/0) | same-provider (0/0) |
| small/42/road-junction/perpendicular/12 | refused | refused | clearance-same-provider (3/3) |
| small/42/road-junction/perpendicular/48 | refused | refused | refused |
| small/42/road-junction/diagonal/0.1 | refused | same-provider (0/0) | same-provider (0/0) |
| small/42/road-junction/diagonal/1 | refused | same-provider (0/0) | same-provider (0/0) |
| small/42/road-junction/diagonal/12 | refused | refused | clearance-same-provider (3/3) |
| small/42/road-junction/diagonal/48 | refused | refused | refused |
| small/42/road-served-buildings/longitudinal/0.1 | direct (0/0) | direct (0/0) | direct (0/0) |
| small/42/road-served-buildings/longitudinal/1 | direct (0/0) | direct (0/0) | direct (0/0) |
| small/42/road-served-buildings/longitudinal/12 | refused | refused | refused |
| small/42/road-served-buildings/longitudinal/48 | refused | refused | refused |
| small/42/road-served-buildings/perpendicular/0.1 | refused | refused | refused |
| small/42/road-served-buildings/perpendicular/1 | refused | same-provider (0/0) | same-provider (0/0) |
| small/42/road-served-buildings/perpendicular/12 | refused | refused | clearance-same-provider (1/1) |
| small/42/road-served-buildings/perpendicular/48 | refused | refused | refused |
| small/42/road-served-buildings/diagonal/0.1 | refused | same-provider (0/0) | same-provider (0/0) |
| small/42/road-served-buildings/diagonal/1 | refused | refused | refused |
| small/42/road-served-buildings/diagonal/12 | refused | refused | clearance-same-provider (1/1) |
| small/42/road-served-buildings/diagonal/48 | refused | refused | refused |
| small/42/mixed-neighborhood/longitudinal/0.1 | direct (0/0) | direct (0/0) | direct (0/0) |
| small/42/mixed-neighborhood/longitudinal/1 | direct (0/0) | direct (0/0) | direct (0/0) |
| small/42/mixed-neighborhood/longitudinal/12 | refused | refused | refused |
| small/42/mixed-neighborhood/longitudinal/48 | refused | refused | refused |
| small/42/mixed-neighborhood/perpendicular/0.1 | refused | same-provider (0/0) | same-provider (0/0) |
| small/42/mixed-neighborhood/perpendicular/1 | refused | same-provider (0/0) | same-provider (0/0) |
| small/42/mixed-neighborhood/perpendicular/12 | refused | refused | clearance-same-provider (3/3) |
| small/42/mixed-neighborhood/perpendicular/48 | refused | refused | refused |
| small/42/mixed-neighborhood/diagonal/0.1 | refused | same-provider (0/0) | same-provider (0/0) |
| small/42/mixed-neighborhood/diagonal/1 | refused | same-provider (0/0) | same-provider (0/0) |
| small/42/mixed-neighborhood/diagonal/12 | refused | refused | clearance-same-provider (3/3) |
| small/42/mixed-neighborhood/diagonal/48 | refused | refused | refused |
| small/2026/parcels/longitudinal/0.1 | direct (0/0) | direct (0/0) | direct (0/0) |
| small/2026/parcels/longitudinal/1 | direct (0/0) | direct (0/0) | direct (0/0) |
| small/2026/parcels/longitudinal/12 | direct (0/0) | direct (0/0) | direct (0/0) |
| small/2026/parcels/longitudinal/48 | direct (0/0) | direct (0/0) | direct (0/0) |
| small/2026/parcels/perpendicular/0.1 | direct (0/0) | direct (0/0) | direct (0/0) |
| small/2026/parcels/perpendicular/1 | direct (0/0) | direct (0/0) | direct (0/0) |
| small/2026/parcels/perpendicular/12 | direct (0/0) | direct (0/0) | direct (0/0) |
| small/2026/parcels/perpendicular/48 | direct (0/0) | direct (0/0) | direct (0/0) |
| small/2026/parcels/diagonal/0.1 | direct (0/0) | direct (0/0) | direct (0/0) |
| small/2026/parcels/diagonal/1 | direct (0/0) | direct (0/0) | direct (0/0) |
| small/2026/parcels/diagonal/12 | direct (0/0) | direct (0/0) | direct (0/0) |
| small/2026/parcels/diagonal/48 | direct (0/0) | direct (0/0) | direct (0/0) |
| small/2026/buildings/longitudinal/0.1 | refused | same-provider (0/0) | same-provider (0/0) |
| small/2026/buildings/longitudinal/1 | refused | same-provider (0/0) | same-provider (0/0) |
| small/2026/buildings/longitudinal/12 | refused | refused | refused |
| small/2026/buildings/longitudinal/48 | refused | refused | clearance-alternate-provider (2/2) |
| small/2026/buildings/perpendicular/0.1 | direct (0/0) | direct (0/0) | direct (0/0) |
| small/2026/buildings/perpendicular/1 | direct (0/0) | direct (0/0) | direct (0/0) |
| small/2026/buildings/perpendicular/12 | direct (0/0) | direct (0/0) | direct (0/0) |
| small/2026/buildings/perpendicular/48 | direct (0/0) | direct (0/0) | direct (0/0) |
| small/2026/buildings/diagonal/0.1 | refused | same-provider (0/0) | same-provider (0/0) |
| small/2026/buildings/diagonal/1 | refused | same-provider (0/0) | same-provider (0/0) |
| small/2026/buildings/diagonal/12 | refused | same-provider (0/0) | same-provider (0/0) |
| small/2026/buildings/diagonal/48 | refused | alternate-provider (0/0) | alternate-provider (0/0) |
| small/2026/connected-roads/longitudinal/0.1 | direct (0/0) | direct (0/0) | direct (0/0) |
| small/2026/connected-roads/longitudinal/1 | direct (0/0) | direct (0/0) | direct (0/0) |
| small/2026/connected-roads/longitudinal/12 | refused | refused | refused |
| small/2026/connected-roads/longitudinal/48 | refused | refused | refused |
| small/2026/connected-roads/perpendicular/0.1 | refused | same-provider (0/0) | same-provider (0/0) |
| small/2026/connected-roads/perpendicular/1 | refused | same-provider (0/0) | same-provider (0/0) |
| small/2026/connected-roads/perpendicular/12 | refused | refused | clearance-same-provider (4/4) |
| small/2026/connected-roads/perpendicular/48 | refused | refused | refused |
| small/2026/connected-roads/diagonal/0.1 | refused | same-provider (0/0) | same-provider (0/0) |
| small/2026/connected-roads/diagonal/1 | refused | same-provider (0/0) | same-provider (0/0) |
| small/2026/connected-roads/diagonal/12 | refused | refused | clearance-same-provider (4/4) |
| small/2026/connected-roads/diagonal/48 | refused | refused | refused |
| small/2026/road-junction/longitudinal/0.1 | direct (0/0) | direct (0/0) | direct (0/0) |
| small/2026/road-junction/longitudinal/1 | direct (0/0) | direct (0/0) | direct (0/0) |
| small/2026/road-junction/longitudinal/12 | refused | refused | refused |
| small/2026/road-junction/longitudinal/48 | refused | refused | refused |
| small/2026/road-junction/perpendicular/0.1 | refused | same-provider (0/0) | same-provider (0/0) |
| small/2026/road-junction/perpendicular/1 | refused | same-provider (0/0) | same-provider (0/0) |
| small/2026/road-junction/perpendicular/12 | refused | refused | clearance-same-provider (3/3) |
| small/2026/road-junction/perpendicular/48 | refused | refused | refused |
| small/2026/road-junction/diagonal/0.1 | refused | same-provider (0/0) | same-provider (0/0) |
| small/2026/road-junction/diagonal/1 | refused | same-provider (0/0) | same-provider (0/0) |
| small/2026/road-junction/diagonal/12 | refused | refused | clearance-same-provider (3/3) |
| small/2026/road-junction/diagonal/48 | refused | refused | refused |
| small/2026/road-served-buildings/longitudinal/0.1 | direct (0/0) | direct (0/0) | direct (0/0) |
| small/2026/road-served-buildings/longitudinal/1 | direct (0/0) | direct (0/0) | direct (0/0) |
| small/2026/road-served-buildings/longitudinal/12 | refused | refused | refused |
| small/2026/road-served-buildings/longitudinal/48 | refused | refused | refused |
| small/2026/road-served-buildings/perpendicular/0.1 | refused | refused | refused |
| small/2026/road-served-buildings/perpendicular/1 | refused | same-provider (0/0) | same-provider (0/0) |
| small/2026/road-served-buildings/perpendicular/12 | refused | refused | clearance-same-provider (1/1) |
| small/2026/road-served-buildings/perpendicular/48 | refused | refused | refused |
| small/2026/road-served-buildings/diagonal/0.1 | refused | same-provider (0/0) | same-provider (0/0) |
| small/2026/road-served-buildings/diagonal/1 | refused | refused | refused |
| small/2026/road-served-buildings/diagonal/12 | refused | refused | clearance-same-provider (1/1) |
| small/2026/road-served-buildings/diagonal/48 | refused | refused | refused |
| small/2026/mixed-neighborhood/longitudinal/0.1 | direct (0/0) | direct (0/0) | direct (0/0) |
| small/2026/mixed-neighborhood/longitudinal/1 | direct (0/0) | direct (0/0) | direct (0/0) |
| small/2026/mixed-neighborhood/longitudinal/12 | refused | refused | refused |
| small/2026/mixed-neighborhood/longitudinal/48 | refused | refused | refused |
| small/2026/mixed-neighborhood/perpendicular/0.1 | refused | same-provider (0/0) | same-provider (0/0) |
| small/2026/mixed-neighborhood/perpendicular/1 | refused | same-provider (0/0) | same-provider (0/0) |
| small/2026/mixed-neighborhood/perpendicular/12 | refused | refused | clearance-same-provider (3/3) |
| small/2026/mixed-neighborhood/perpendicular/48 | refused | refused | refused |
| small/2026/mixed-neighborhood/diagonal/0.1 | refused | same-provider (0/0) | same-provider (0/0) |
| small/2026/mixed-neighborhood/diagonal/1 | refused | same-provider (0/0) | same-provider (0/0) |
| small/2026/mixed-neighborhood/diagonal/12 | refused | refused | clearance-same-provider (3/3) |
| small/2026/mixed-neighborhood/diagonal/48 | refused | refused | refused |
| medium/42/parcels/longitudinal/0.1 | direct (0/0) | direct (0/0) | direct (0/0) |
| medium/42/parcels/longitudinal/1 | direct (0/0) | direct (0/0) | direct (0/0) |
| medium/42/parcels/longitudinal/12 | direct (0/0) | direct (0/0) | direct (0/0) |
| medium/42/parcels/longitudinal/48 | direct (0/0) | direct (0/0) | direct (0/0) |
| medium/42/parcels/perpendicular/0.1 | direct (0/0) | direct (0/0) | direct (0/0) |
| medium/42/parcels/perpendicular/1 | direct (0/0) | direct (0/0) | direct (0/0) |
| medium/42/parcels/perpendicular/12 | direct (0/0) | direct (0/0) | direct (0/0) |
| medium/42/parcels/perpendicular/48 | direct (0/0) | direct (0/0) | direct (0/0) |
| medium/42/parcels/diagonal/0.1 | direct (0/0) | direct (0/0) | direct (0/0) |
| medium/42/parcels/diagonal/1 | direct (0/0) | direct (0/0) | direct (0/0) |
| medium/42/parcels/diagonal/12 | direct (0/0) | direct (0/0) | direct (0/0) |
| medium/42/parcels/diagonal/48 | direct (0/0) | direct (0/0) | direct (0/0) |
| medium/42/buildings/longitudinal/0.1 | refused | same-provider (0/0) | same-provider (0/0) |
| medium/42/buildings/longitudinal/1 | refused | same-provider (0/0) | same-provider (0/0) |
| medium/42/buildings/longitudinal/12 | refused | refused | refused |
| medium/42/buildings/longitudinal/48 | refused | refused | clearance-alternate-provider (2/2) |
| medium/42/buildings/perpendicular/0.1 | direct (0/0) | direct (0/0) | direct (0/0) |
| medium/42/buildings/perpendicular/1 | direct (0/0) | direct (0/0) | direct (0/0) |
| medium/42/buildings/perpendicular/12 | refused | refused | clearance-direct (1/1) |
| medium/42/buildings/perpendicular/48 | refused | refused | refused |
| medium/42/buildings/diagonal/0.1 | refused | same-provider (0/0) | same-provider (0/0) |
| medium/42/buildings/diagonal/1 | refused | same-provider (0/0) | same-provider (0/0) |
| medium/42/buildings/diagonal/12 | refused | same-provider (0/0) | same-provider (0/0) |
| medium/42/buildings/diagonal/48 | refused | refused | refused |
| medium/42/connected-roads/longitudinal/0.1 | direct (0/0) | direct (0/0) | direct (0/0) |
| medium/42/connected-roads/longitudinal/1 | direct (0/0) | direct (0/0) | direct (0/0) |
| medium/42/connected-roads/longitudinal/12 | refused | refused | refused |
| medium/42/connected-roads/longitudinal/48 | refused | refused | refused |
| medium/42/connected-roads/perpendicular/0.1 | refused | same-provider (0/0) | same-provider (0/0) |
| medium/42/connected-roads/perpendicular/1 | refused | same-provider (0/0) | same-provider (0/0) |
| medium/42/connected-roads/perpendicular/12 | refused | refused | clearance-same-provider (5/5) |
| medium/42/connected-roads/perpendicular/48 | refused | refused | refused |
| medium/42/connected-roads/diagonal/0.1 | refused | same-provider (0/0) | same-provider (0/0) |
| medium/42/connected-roads/diagonal/1 | refused | same-provider (0/0) | same-provider (0/0) |
| medium/42/connected-roads/diagonal/12 | refused | refused | refused |
| medium/42/connected-roads/diagonal/48 | refused | refused | refused |
| medium/42/road-junction/longitudinal/0.1 | direct (0/0) | direct (0/0) | direct (0/0) |
| medium/42/road-junction/longitudinal/1 | direct (0/0) | direct (0/0) | direct (0/0) |
| medium/42/road-junction/longitudinal/12 | refused | refused | refused |
| medium/42/road-junction/longitudinal/48 | refused | refused | refused |
| medium/42/road-junction/perpendicular/0.1 | refused | same-provider (0/0) | same-provider (0/0) |
| medium/42/road-junction/perpendicular/1 | refused | same-provider (0/0) | same-provider (0/0) |
| medium/42/road-junction/perpendicular/12 | refused | refused | clearance-same-provider (3/3) |
| medium/42/road-junction/perpendicular/48 | refused | refused | refused |
| medium/42/road-junction/diagonal/0.1 | refused | same-provider (0/0) | same-provider (0/0) |
| medium/42/road-junction/diagonal/1 | refused | same-provider (0/0) | same-provider (0/0) |
| medium/42/road-junction/diagonal/12 | refused | refused | refused |
| medium/42/road-junction/diagonal/48 | refused | refused | refused |
| medium/42/road-served-buildings/longitudinal/0.1 | direct (0/0) | direct (0/0) | direct (0/0) |
| medium/42/road-served-buildings/longitudinal/1 | direct (0/0) | direct (0/0) | direct (0/0) |
| medium/42/road-served-buildings/longitudinal/12 | refused | refused | refused |
| medium/42/road-served-buildings/longitudinal/48 | refused | refused | refused |
| medium/42/road-served-buildings/perpendicular/0.1 | refused | refused | refused |
| medium/42/road-served-buildings/perpendicular/1 | refused | same-provider (0/0) | same-provider (0/0) |
| medium/42/road-served-buildings/perpendicular/12 | refused | refused | clearance-same-provider (2/2) |
| medium/42/road-served-buildings/perpendicular/48 | refused | refused | refused |
| medium/42/road-served-buildings/diagonal/0.1 | refused | same-provider (0/0) | same-provider (0/0) |
| medium/42/road-served-buildings/diagonal/1 | refused | refused | refused |
| medium/42/road-served-buildings/diagonal/12 | refused | refused | clearance-same-provider (1/1) |
| medium/42/road-served-buildings/diagonal/48 | refused | refused | refused |
| medium/42/mixed-neighborhood/longitudinal/0.1 | direct (0/0) | direct (0/0) | direct (0/0) |
| medium/42/mixed-neighborhood/longitudinal/1 | direct (0/0) | direct (0/0) | direct (0/0) |
| medium/42/mixed-neighborhood/longitudinal/12 | refused | refused | refused |
| medium/42/mixed-neighborhood/longitudinal/48 | refused | refused | refused |
| medium/42/mixed-neighborhood/perpendicular/0.1 | refused | same-provider (0/0) | same-provider (0/0) |
| medium/42/mixed-neighborhood/perpendicular/1 | refused | same-provider (0/0) | same-provider (0/0) |
| medium/42/mixed-neighborhood/perpendicular/12 | refused | refused | clearance-same-provider (4/4) |
| medium/42/mixed-neighborhood/perpendicular/48 | refused | refused | refused |
| medium/42/mixed-neighborhood/diagonal/0.1 | refused | same-provider (0/0) | same-provider (0/0) |
| medium/42/mixed-neighborhood/diagonal/1 | refused | same-provider (0/0) | same-provider (0/0) |
| medium/42/mixed-neighborhood/diagonal/12 | refused | refused | refused |
| medium/42/mixed-neighborhood/diagonal/48 | refused | refused | refused |
| medium/2026/parcels/longitudinal/0.1 | direct (0/0) | direct (0/0) | direct (0/0) |
| medium/2026/parcels/longitudinal/1 | direct (0/0) | direct (0/0) | direct (0/0) |
| medium/2026/parcels/longitudinal/12 | direct (0/0) | direct (0/0) | direct (0/0) |
| medium/2026/parcels/longitudinal/48 | direct (0/0) | direct (0/0) | direct (0/0) |
| medium/2026/parcels/perpendicular/0.1 | direct (0/0) | direct (0/0) | direct (0/0) |
| medium/2026/parcels/perpendicular/1 | direct (0/0) | direct (0/0) | direct (0/0) |
| medium/2026/parcels/perpendicular/12 | direct (0/0) | direct (0/0) | direct (0/0) |
| medium/2026/parcels/perpendicular/48 | direct (0/0) | direct (0/0) | direct (0/0) |
| medium/2026/parcels/diagonal/0.1 | direct (0/0) | direct (0/0) | direct (0/0) |
| medium/2026/parcels/diagonal/1 | direct (0/0) | direct (0/0) | direct (0/0) |
| medium/2026/parcels/diagonal/12 | direct (0/0) | direct (0/0) | direct (0/0) |
| medium/2026/parcels/diagonal/48 | direct (0/0) | direct (0/0) | direct (0/0) |
| medium/2026/buildings/longitudinal/0.1 | refused | same-provider (0/0) | same-provider (0/0) |
| medium/2026/buildings/longitudinal/1 | refused | same-provider (0/0) | same-provider (0/0) |
| medium/2026/buildings/longitudinal/12 | refused | refused | refused |
| medium/2026/buildings/longitudinal/48 | refused | refused | clearance-alternate-provider (2/2) |
| medium/2026/buildings/perpendicular/0.1 | direct (0/0) | direct (0/0) | direct (0/0) |
| medium/2026/buildings/perpendicular/1 | direct (0/0) | direct (0/0) | direct (0/0) |
| medium/2026/buildings/perpendicular/12 | refused | refused | clearance-direct (2/2) |
| medium/2026/buildings/perpendicular/48 | refused | refused | refused |
| medium/2026/buildings/diagonal/0.1 | refused | same-provider (0/0) | same-provider (0/0) |
| medium/2026/buildings/diagonal/1 | refused | same-provider (0/0) | same-provider (0/0) |
| medium/2026/buildings/diagonal/12 | refused | same-provider (0/0) | same-provider (0/0) |
| medium/2026/buildings/diagonal/48 | refused | refused | refused |
| medium/2026/connected-roads/longitudinal/0.1 | direct (0/0) | direct (0/0) | direct (0/0) |
| medium/2026/connected-roads/longitudinal/1 | direct (0/0) | direct (0/0) | direct (0/0) |
| medium/2026/connected-roads/longitudinal/12 | refused | refused | refused |
| medium/2026/connected-roads/longitudinal/48 | refused | refused | refused |
| medium/2026/connected-roads/perpendicular/0.1 | refused | same-provider (0/0) | same-provider (0/0) |
| medium/2026/connected-roads/perpendicular/1 | refused | same-provider (0/0) | same-provider (0/0) |
| medium/2026/connected-roads/perpendicular/12 | refused | refused | clearance-same-provider (5/5) |
| medium/2026/connected-roads/perpendicular/48 | refused | refused | refused |
| medium/2026/connected-roads/diagonal/0.1 | refused | same-provider (0/0) | same-provider (0/0) |
| medium/2026/connected-roads/diagonal/1 | refused | same-provider (0/0) | same-provider (0/0) |
| medium/2026/connected-roads/diagonal/12 | refused | refused | clearance-same-provider (5/5) |
| medium/2026/connected-roads/diagonal/48 | refused | refused | refused |
| medium/2026/road-junction/longitudinal/0.1 | direct (0/0) | direct (0/0) | direct (0/0) |
| medium/2026/road-junction/longitudinal/1 | direct (0/0) | direct (0/0) | direct (0/0) |
| medium/2026/road-junction/longitudinal/12 | refused | refused | refused |
| medium/2026/road-junction/longitudinal/48 | refused | refused | refused |
| medium/2026/road-junction/perpendicular/0.1 | refused | same-provider (0/0) | same-provider (0/0) |
| medium/2026/road-junction/perpendicular/1 | refused | same-provider (0/0) | same-provider (0/0) |
| medium/2026/road-junction/perpendicular/12 | refused | refused | clearance-same-provider (3/3) |
| medium/2026/road-junction/perpendicular/48 | refused | refused | refused |
| medium/2026/road-junction/diagonal/0.1 | refused | same-provider (0/0) | same-provider (0/0) |
| medium/2026/road-junction/diagonal/1 | refused | same-provider (0/0) | same-provider (0/0) |
| medium/2026/road-junction/diagonal/12 | refused | refused | clearance-same-provider (3/3) |
| medium/2026/road-junction/diagonal/48 | refused | refused | refused |
| medium/2026/road-served-buildings/longitudinal/0.1 | direct (0/0) | direct (0/0) | direct (0/0) |
| medium/2026/road-served-buildings/longitudinal/1 | direct (0/0) | direct (0/0) | direct (0/0) |
| medium/2026/road-served-buildings/longitudinal/12 | refused | refused | refused |
| medium/2026/road-served-buildings/longitudinal/48 | refused | refused | refused |
| medium/2026/road-served-buildings/perpendicular/0.1 | refused | refused | refused |
| medium/2026/road-served-buildings/perpendicular/1 | refused | same-provider (0/0) | same-provider (0/0) |
| medium/2026/road-served-buildings/perpendicular/12 | refused | refused | clearance-same-provider (3/3) |
| medium/2026/road-served-buildings/perpendicular/48 | refused | refused | refused |
| medium/2026/road-served-buildings/diagonal/0.1 | refused | same-provider (0/0) | same-provider (0/0) |
| medium/2026/road-served-buildings/diagonal/1 | refused | refused | refused |
| medium/2026/road-served-buildings/diagonal/12 | refused | refused | clearance-same-provider (1/1) |
| medium/2026/road-served-buildings/diagonal/48 | refused | refused | refused |
| medium/2026/mixed-neighborhood/longitudinal/0.1 | direct (0/0) | direct (0/0) | direct (0/0) |
| medium/2026/mixed-neighborhood/longitudinal/1 | direct (0/0) | direct (0/0) | direct (0/0) |
| medium/2026/mixed-neighborhood/longitudinal/12 | refused | refused | refused |
| medium/2026/mixed-neighborhood/longitudinal/48 | refused | refused | refused |
| medium/2026/mixed-neighborhood/perpendicular/0.1 | refused | same-provider (0/0) | same-provider (0/0) |
| medium/2026/mixed-neighborhood/perpendicular/1 | refused | same-provider (0/0) | same-provider (0/0) |
| medium/2026/mixed-neighborhood/perpendicular/12 | refused | refused | clearance-same-provider (5/5) |
| medium/2026/mixed-neighborhood/perpendicular/48 | refused | refused | refused |
| medium/2026/mixed-neighborhood/diagonal/0.1 | refused | same-provider (0/0) | same-provider (0/0) |
| medium/2026/mixed-neighborhood/diagonal/1 | refused | same-provider (0/0) | same-provider (0/0) |
| medium/2026/mixed-neighborhood/diagonal/12 | refused | refused | clearance-same-provider (4/4) |
| medium/2026/mixed-neighborhood/diagonal/48 | refused | refused | refused |
| large/42/parcels/longitudinal/0.1 | direct (0/0) | direct (0/0) | direct (0/0) |
| large/42/parcels/longitudinal/1 | direct (0/0) | direct (0/0) | direct (0/0) |
| large/42/parcels/longitudinal/12 | direct (0/0) | direct (0/0) | direct (0/0) |
| large/42/parcels/longitudinal/48 | direct (0/0) | direct (0/0) | direct (0/0) |
| large/42/parcels/perpendicular/0.1 | direct (0/0) | direct (0/0) | direct (0/0) |
| large/42/parcels/perpendicular/1 | direct (0/0) | direct (0/0) | direct (0/0) |
| large/42/parcels/perpendicular/12 | direct (0/0) | direct (0/0) | direct (0/0) |
| large/42/parcels/perpendicular/48 | direct (0/0) | direct (0/0) | direct (0/0) |
| large/42/parcels/diagonal/0.1 | direct (0/0) | direct (0/0) | direct (0/0) |
| large/42/parcels/diagonal/1 | direct (0/0) | direct (0/0) | direct (0/0) |
| large/42/parcels/diagonal/12 | direct (0/0) | direct (0/0) | direct (0/0) |
| large/42/parcels/diagonal/48 | direct (0/0) | direct (0/0) | direct (0/0) |
| large/42/buildings/longitudinal/0.1 | refused | same-provider (0/0) | same-provider (0/0) |
| large/42/buildings/longitudinal/1 | refused | same-provider (0/0) | same-provider (0/0) |
| large/42/buildings/longitudinal/12 | refused | refused | refused |
| large/42/buildings/longitudinal/48 | refused | refused | clearance-alternate-provider (2/2) |
| large/42/buildings/perpendicular/0.1 | direct (0/0) | direct (0/0) | direct (0/0) |
| large/42/buildings/perpendicular/1 | direct (0/0) | direct (0/0) | direct (0/0) |
| large/42/buildings/perpendicular/12 | refused | refused | clearance-direct (2/2) |
| large/42/buildings/perpendicular/48 | refused | refused | refused |
| large/42/buildings/diagonal/0.1 | refused | same-provider (0/0) | same-provider (0/0) |
| large/42/buildings/diagonal/1 | refused | same-provider (0/0) | same-provider (0/0) |
| large/42/buildings/diagonal/12 | refused | same-provider (0/0) | same-provider (0/0) |
| large/42/buildings/diagonal/48 | refused | refused | refused |
| large/42/connected-roads/longitudinal/0.1 | direct (0/0) | direct (0/0) | direct (0/0) |
| large/42/connected-roads/longitudinal/1 | direct (0/0) | direct (0/0) | direct (0/0) |
| large/42/connected-roads/longitudinal/12 | refused | refused | refused |
| large/42/connected-roads/longitudinal/48 | refused | refused | refused |
| large/42/connected-roads/perpendicular/0.1 | refused | same-provider (0/0) | same-provider (0/0) |
| large/42/connected-roads/perpendicular/1 | refused | same-provider (0/0) | same-provider (0/0) |
| large/42/connected-roads/perpendicular/12 | refused | refused | clearance-same-provider (5/5) |
| large/42/connected-roads/perpendicular/48 | refused | refused | refused |
| large/42/connected-roads/diagonal/0.1 | refused | same-provider (0/0) | same-provider (0/0) |
| large/42/connected-roads/diagonal/1 | refused | same-provider (0/0) | same-provider (0/0) |
| large/42/connected-roads/diagonal/12 | refused | refused | refused |
| large/42/connected-roads/diagonal/48 | refused | refused | refused |
| large/42/road-junction/longitudinal/0.1 | direct (0/0) | direct (0/0) | direct (0/0) |
| large/42/road-junction/longitudinal/1 | direct (0/0) | direct (0/0) | direct (0/0) |
| large/42/road-junction/longitudinal/12 | refused | refused | refused |
| large/42/road-junction/longitudinal/48 | refused | refused | refused |
| large/42/road-junction/perpendicular/0.1 | refused | same-provider (0/0) | same-provider (0/0) |
| large/42/road-junction/perpendicular/1 | refused | same-provider (0/0) | same-provider (0/0) |
| large/42/road-junction/perpendicular/12 | refused | refused | clearance-same-provider (3/3) |
| large/42/road-junction/perpendicular/48 | refused | refused | refused |
| large/42/road-junction/diagonal/0.1 | refused | same-provider (0/0) | same-provider (0/0) |
| large/42/road-junction/diagonal/1 | refused | same-provider (0/0) | same-provider (0/0) |
| large/42/road-junction/diagonal/12 | refused | refused | refused |
| large/42/road-junction/diagonal/48 | refused | refused | refused |
| large/42/road-served-buildings/longitudinal/0.1 | direct (0/0) | direct (0/0) | direct (0/0) |
| large/42/road-served-buildings/longitudinal/1 | direct (0/0) | direct (0/0) | direct (0/0) |
| large/42/road-served-buildings/longitudinal/12 | refused | refused | refused |
| large/42/road-served-buildings/longitudinal/48 | refused | refused | refused |
| large/42/road-served-buildings/perpendicular/0.1 | refused | refused | refused |
| large/42/road-served-buildings/perpendicular/1 | refused | same-provider (0/0) | same-provider (0/0) |
| large/42/road-served-buildings/perpendicular/12 | refused | refused | clearance-same-provider (3/3) |
| large/42/road-served-buildings/perpendicular/48 | refused | refused | refused |
| large/42/road-served-buildings/diagonal/0.1 | refused | same-provider (0/0) | same-provider (0/0) |
| large/42/road-served-buildings/diagonal/1 | refused | refused | refused |
| large/42/road-served-buildings/diagonal/12 | refused | refused | clearance-same-provider (1/1) |
| large/42/road-served-buildings/diagonal/48 | refused | refused | refused |
| large/42/mixed-neighborhood/longitudinal/0.1 | direct (0/0) | direct (0/0) | direct (0/0) |
| large/42/mixed-neighborhood/longitudinal/1 | direct (0/0) | direct (0/0) | direct (0/0) |
| large/42/mixed-neighborhood/longitudinal/12 | refused | refused | refused |
| large/42/mixed-neighborhood/longitudinal/48 | refused | refused | refused |
| large/42/mixed-neighborhood/perpendicular/0.1 | refused | same-provider (0/0) | same-provider (0/0) |
| large/42/mixed-neighborhood/perpendicular/1 | refused | same-provider (0/0) | same-provider (0/0) |
| large/42/mixed-neighborhood/perpendicular/12 | refused | refused | clearance-same-provider (5/5) |
| large/42/mixed-neighborhood/perpendicular/48 | refused | refused | refused |
| large/42/mixed-neighborhood/diagonal/0.1 | refused | same-provider (0/0) | same-provider (0/0) |
| large/42/mixed-neighborhood/diagonal/1 | refused | same-provider (0/0) | same-provider (0/0) |
| large/42/mixed-neighborhood/diagonal/12 | refused | refused | refused |
| large/42/mixed-neighborhood/diagonal/48 | refused | refused | refused |
| large/2026/parcels/longitudinal/0.1 | direct (0/0) | direct (0/0) | direct (0/0) |
| large/2026/parcels/longitudinal/1 | direct (0/0) | direct (0/0) | direct (0/0) |
| large/2026/parcels/longitudinal/12 | direct (0/0) | direct (0/0) | direct (0/0) |
| large/2026/parcels/longitudinal/48 | direct (0/0) | direct (0/0) | direct (0/0) |
| large/2026/parcels/perpendicular/0.1 | direct (0/0) | direct (0/0) | direct (0/0) |
| large/2026/parcels/perpendicular/1 | direct (0/0) | direct (0/0) | direct (0/0) |
| large/2026/parcels/perpendicular/12 | direct (0/0) | direct (0/0) | direct (0/0) |
| large/2026/parcels/perpendicular/48 | direct (0/0) | direct (0/0) | direct (0/0) |
| large/2026/parcels/diagonal/0.1 | direct (0/0) | direct (0/0) | direct (0/0) |
| large/2026/parcels/diagonal/1 | direct (0/0) | direct (0/0) | direct (0/0) |
| large/2026/parcels/diagonal/12 | direct (0/0) | direct (0/0) | direct (0/0) |
| large/2026/parcels/diagonal/48 | direct (0/0) | direct (0/0) | direct (0/0) |
| large/2026/buildings/longitudinal/0.1 | refused | same-provider (0/0) | same-provider (0/0) |
| large/2026/buildings/longitudinal/1 | refused | same-provider (0/0) | same-provider (0/0) |
| large/2026/buildings/longitudinal/12 | refused | refused | refused |
| large/2026/buildings/longitudinal/48 | refused | refused | clearance-alternate-provider (2/2) |
| large/2026/buildings/perpendicular/0.1 | direct (0/0) | direct (0/0) | direct (0/0) |
| large/2026/buildings/perpendicular/1 | direct (0/0) | direct (0/0) | direct (0/0) |
| large/2026/buildings/perpendicular/12 | refused | refused | clearance-direct (2/2) |
| large/2026/buildings/perpendicular/48 | refused | refused | refused |
| large/2026/buildings/diagonal/0.1 | refused | same-provider (0/0) | same-provider (0/0) |
| large/2026/buildings/diagonal/1 | refused | same-provider (0/0) | same-provider (0/0) |
| large/2026/buildings/diagonal/12 | refused | same-provider (0/0) | same-provider (0/0) |
| large/2026/buildings/diagonal/48 | refused | refused | refused |
| large/2026/connected-roads/longitudinal/0.1 | direct (0/0) | direct (0/0) | direct (0/0) |
| large/2026/connected-roads/longitudinal/1 | direct (0/0) | direct (0/0) | direct (0/0) |
| large/2026/connected-roads/longitudinal/12 | refused | refused | refused |
| large/2026/connected-roads/longitudinal/48 | refused | refused | refused |
| large/2026/connected-roads/perpendicular/0.1 | refused | same-provider (0/0) | same-provider (0/0) |
| large/2026/connected-roads/perpendicular/1 | refused | same-provider (0/0) | same-provider (0/0) |
| large/2026/connected-roads/perpendicular/12 | refused | refused | clearance-same-provider (5/5) |
| large/2026/connected-roads/perpendicular/48 | refused | refused | refused |
| large/2026/connected-roads/diagonal/0.1 | refused | same-provider (0/0) | same-provider (0/0) |
| large/2026/connected-roads/diagonal/1 | refused | same-provider (0/0) | same-provider (0/0) |
| large/2026/connected-roads/diagonal/12 | refused | refused | clearance-same-provider (5/5) |
| large/2026/connected-roads/diagonal/48 | refused | refused | refused |
| large/2026/road-junction/longitudinal/0.1 | direct (0/0) | direct (0/0) | direct (0/0) |
| large/2026/road-junction/longitudinal/1 | direct (0/0) | direct (0/0) | direct (0/0) |
| large/2026/road-junction/longitudinal/12 | refused | refused | refused |
| large/2026/road-junction/longitudinal/48 | refused | refused | refused |
| large/2026/road-junction/perpendicular/0.1 | refused | same-provider (0/0) | same-provider (0/0) |
| large/2026/road-junction/perpendicular/1 | refused | same-provider (0/0) | same-provider (0/0) |
| large/2026/road-junction/perpendicular/12 | refused | refused | clearance-same-provider (3/3) |
| large/2026/road-junction/perpendicular/48 | refused | refused | refused |
| large/2026/road-junction/diagonal/0.1 | refused | same-provider (0/0) | same-provider (0/0) |
| large/2026/road-junction/diagonal/1 | refused | same-provider (0/0) | same-provider (0/0) |
| large/2026/road-junction/diagonal/12 | refused | refused | clearance-same-provider (3/3) |
| large/2026/road-junction/diagonal/48 | refused | refused | refused |
| large/2026/road-served-buildings/longitudinal/0.1 | direct (0/0) | direct (0/0) | direct (0/0) |
| large/2026/road-served-buildings/longitudinal/1 | direct (0/0) | direct (0/0) | direct (0/0) |
| large/2026/road-served-buildings/longitudinal/12 | refused | refused | refused |
| large/2026/road-served-buildings/longitudinal/48 | refused | refused | refused |
| large/2026/road-served-buildings/perpendicular/0.1 | refused | refused | refused |
| large/2026/road-served-buildings/perpendicular/1 | refused | same-provider (0/0) | same-provider (0/0) |
| large/2026/road-served-buildings/perpendicular/12 | refused | refused | clearance-same-provider (3/3) |
| large/2026/road-served-buildings/perpendicular/48 | refused | refused | refused |
| large/2026/road-served-buildings/diagonal/0.1 | refused | same-provider (0/0) | same-provider (0/0) |
| large/2026/road-served-buildings/diagonal/1 | refused | refused | refused |
| large/2026/road-served-buildings/diagonal/12 | refused | refused | clearance-same-provider (1/1) |
| large/2026/road-served-buildings/diagonal/48 | refused | refused | refused |
| large/2026/mixed-neighborhood/longitudinal/0.1 | direct (0/0) | direct (0/0) | direct (0/0) |
| large/2026/mixed-neighborhood/longitudinal/1 | direct (0/0) | direct (0/0) | direct (0/0) |
| large/2026/mixed-neighborhood/longitudinal/12 | refused | refused | refused |
| large/2026/mixed-neighborhood/longitudinal/48 | refused | refused | refused |
| large/2026/mixed-neighborhood/perpendicular/0.1 | refused | same-provider (0/0) | same-provider (0/0) |
| large/2026/mixed-neighborhood/perpendicular/1 | refused | same-provider (0/0) | same-provider (0/0) |
| large/2026/mixed-neighborhood/perpendicular/12 | refused | refused | clearance-same-provider (5/5) |
| large/2026/mixed-neighborhood/perpendicular/48 | refused | refused | refused |
| large/2026/mixed-neighborhood/diagonal/0.1 | refused | same-provider (0/0) | same-provider (0/0) |
| large/2026/mixed-neighborhood/diagonal/1 | refused | same-provider (0/0) | same-provider (0/0) |
| large/2026/mixed-neighborhood/diagonal/12 | refused | refused | clearance-same-provider (4/4) |
| large/2026/mixed-neighborhood/diagonal/48 | refused | refused | refused |
