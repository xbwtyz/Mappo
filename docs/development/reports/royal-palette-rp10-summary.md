# RP-10 automated qualification evidence

Owner visual review pending. No merge/release authority.

Distinct heterogeneous actions; Node work/timing from exact-source observer mirror, browser input to canvas and two-rAF opportunity; host elapsed includes harness overhead. Not FPS, compositor timing or an unmeasured speedup. Five event samples/category/session; p95 is low confidence. Manual owner visual acceptance and separate release authority remain outstanding.

| Browser / scene | Buildings | Source / destination actions | Undo / Redo | Seconds including harness | Peak Review / Apply / independent work |
| --- | ---: | ---: | ---: | ---: | ---: |
| chromium / village | 13 | 30 / 4 | 34 / 34 | 26.4 | 38798 / 56605 / 26432 |
| chromium / connected | 2048 | 30 / 4 | 34 / 34 | 215.0 | 38798 / 3340919 / 2769306 |
| chromium / sparse | 2048 | 30 / 4 | 34 / 34 | 224.8 | 38798 / 3411371 / 2839967 |
| chromium / irregular | 2048 | 30 / 4 | 34 / 34 | 209.4 | 38798 / 3341448 / 2769798 |
| firefox / village | 13 | 30 / 4 | 34 / 34 | 27.2 | 38798 / 56605 / 26432 |
| firefox / connected | 2048 | 30 / 4 | 34 / 34 | 140.4 | 38798 / 3340919 / 2769306 |
| firefox / sparse | 2048 | 30 / 4 | 34 / 34 | 173.8 | 38798 / 3411371 / 2839967 |
| firefox / irregular | 2048 | 30 / 4 | 34 / 34 | 178.4 | 38798 / 3341448 / 2769798 |

Accepted primary/destination transactions: 272. Undo: 272; Redo: 272. Pressure and physical supplements are counted separately.
