# Can Pixelcore scroll a forest crossing?

**Yes, with a caveat about occlusion.** The stock WebGL2 renderer handled an elevated bridge, local lights, a moving camera and replacement of a resident patch. A contact order encoded into the same byte as surface relief produced a visible error. Explicit sorting repaired it.

## Reproduce

The [upstream tree](https://github.com/xikhar/pixelcore/tree/d6ed15e496217985402e6ef0f6c37bb6d35d7b42) is Pixelcore 0.2.0. Copyright © 2026 Shikhar, [MIT](LICENSE.pixelcore). The test serves its modules directly from a clean checkout. It leaves the checkout untouched. The two production modules in `src/vendor` match this pin. The gallery’s `source/` side-view frames and `made-with-engine/` glasshouse and tower loops show real engine output. The `generated/` isometric teahouse is a concept. None supplied pixels to this experiment.

Use Node 22+ and the Playwright Chromium headless shell. The default paths match this Mac. Elsewhere set `PIXELCORE` to the root of a clean checkout at the pin and `WILDS_CHROMIUM` to the Playwright shell executable. The runner checks both before opening a loopback server. From the Wilds repository root run

```sh
node experiments/pixelcore/run.mjs "$HOME/Scratch/codex/wilds-genesis/engine/results"
```

The program uses Pixelcore’s CDP harness to start its own browser, capture the scene at three instants and two scales, isolate eight render views, test the camera and occluder, and record measurements to `stock.json` beside the images. The server and browser close on exit. There is no npm dependency for this experiment.

## What happened

Tested December 12, 2026 on Apple M5 Max, ANGLE Metal, Playwright Chromium 158.0.8127.18. Internal size was 480 × 288 at 2× integer presentation. Seed 821 produced 214 trees and 4,102 calls to `paintSurface`, plus direct brush geometry, on a 960 × 576 field. The synchronous bake took 124.8 ms. The two four-second samples used the upstream harness with the frame cap disabled.

| Run | Dynamic instances | Point lights | rAF samples | p50 / p95 / p99 ms | JS heap at end |
| --- | ---: | ---: | ---: | --- | ---: |
| Crossing | 85 | 2 | 2,137 | 2.7 / 3.3 / 4.1 | 36.1 MiB |
| Stress | 2,085 | 12 | 1,872 | 2.8 / 3.8 / 4.4 | 36.8 MiB |

These are browser callback intervals. Some timestamps coincided. They cannot establish physical display cadence or direct GPU time. The renderer estimated 41,644,481 GPU bytes in both samples. There were zero page errors, failed requests, console warnings or errors, or renderer-reported GL errors. Pixelcore’s separate environment self-test also passed.

- **Ordering.** The field maps foot rows 0–575 linearly to z 0.50–0.30, yielding 52 distinct bytes. A red marker at row 240 belongs behind a beam at 241. Both quantize to 106. The engine draws the dynamic batch last and accepts equal depth. In `unsorted.png` the marker leaks over the beam at native pixel (364, 39). In `sorted.png` the same visible geometry was resubmitted in contact order. That removed the error at 240 and passed all five sampled rows. This repair involved two flat shapes. Forms and patterns can also shift depth by up to six bytes, so a sorted tie test alone cannot certify complex relief.
- **Streaming.** The three retained field arrays took 5,529,600 bytes. The stock dirty upload replaced a 128² region, changing 15,134 visible albedo pixels. Restoring all channels reproduced all 138,240 albedo and final pixels. This tests resident replacement. Eviction, cross-page feature ownership and large-world coordinates remain the caller’s responsibility. A single 8,192² layer at 10 bytes per pixel would require 640 MiB of CPU buffers.
- **Movement.** Pixelcore’s `rigid.mjs` targets parallax below 1. Here the whole play plane scrolls at 1. The runner instead shifts the camera by (17, 11) with time held, aligns the world coordinates and discards a 32 px border. Albedo and normals matched at all 84,987 shared pixels. Light changed at 300, only one by more than 10 channel levels. Final color changed at eight, maximum 15. This is a single settled comparison. It cannot rule out shimmer during motion.
- **Light.** Turning off both point lights changed 82,817 pixels of the light diagnostic, 14,080 by more than 10 channel levels. The early stress pass placed lamps inside trees. The repeat uses the open path for lamp positions. The probe deliberately exceeded both limits and caught the resulting errors at color 257 in `buildPalette` and row 33 in `materialId`. The actual scene used 143 palette entries and three response rows.
- **Art.** At 1× the first path did not meet the deck cleanly. The second pass shared its bend with the walking route and aligned the ramp. The third pass separated the river shelf and deep current. Pixelcore’s `look.mjs` still flags a 4.42% single-color grass patch against a 2.5% generic limit. At 2× the regular canopy lobes, bare shaft ends, flat path and pale figure under the lamp still read as a blockout. These are art limitations of this recipe.

## Decision

1. **Stock** is viable for bounded chambers or a short scrolling scene. Retaining a complete bake and interleaving actors by light depth constrain world scale and exact overlap.
2. **Selective reuse** fits this game. Keep Pixelcore’s deterministic coordinate functions, material table, separate form channels and diagnostic method. Let the world own its cache and sort by full contact coordinate and stable identity before lighting. Separate painter order from each surface’s local relief. This also permits a crown to reveal the traveller without modifying collision.
3. **A general replacement engine** has no support in the results. A focused world compositor is enough. The trial establishes a correctness issue and its local repair. The production world has different recipes and scene complexity, so this is not a comparative speed claim.
