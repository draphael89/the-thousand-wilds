# The Thousand Wilds

[**Play the game**](https://draphael89.github.io/the-thousand-wilds/) · [**Listen to Songs of the Wilds**](https://draphael89.github.io/the-thousand-wilds/songs.html) · [Practice the Briar Hart](https://draphael89.github.io/the-thousand-wilds/?trial=grove)

Follow the golden bird to the Mother Tree. Press **E** to wake the Hart. Free three guardians in any order to open Vesper Crown. The four hidden watch houses change the blessings you can bring to the final fight. Return a stolen hour to calm its region, or keep a personal gift.

Walk through a seed-generated valley whose roads survived a flood, a landslide or an exodus. One cut in a gold disk connects a traveller's mantle to the face of a gate and eventually to the sky. The world runs without a server or asset downloads in its standalone edition.

## Play

Open the standalone **The Thousand Wilds.html** in a desktop WebGL 2 browser. It runs offline. For the development version use Node 22 or later, run `npm start` in this directory and open [the local game](http://127.0.0.1:4173/). No runtime package installation is needed for the server.

| Input | Action |
| --- | --- |
| WASD, arrows or drag | Walk. Hold Shift or drag farther to run. |
| J or left click | Hold for a three-hit chain. Land hits to build light. |
| Space | Backstep, or dodge in the direction you are moving. |
| K or right click | Mirror a strike just before contact. In a guardian court you risk a light. Move off violet ground before it flares. |
| F / R | Spend four light to cast Sunflight or heal two hearts. In a court a perfect dodge, mirror or uprooted bud restores your healing drop. |
| E / V | Wake a guardian or read a sun. Follow blue moths to a hidden watch. Use V to read when both actions are available. |
| G | Open the chart and choose a destination. |
| M | Toggle the score and ambient sounds. Play starts audio on the first gesture. |
| H or Follow the shadow | Start the optional encounter from spawn. This returns you to the first river. Use movement to take over. |
| Q or Fly | With the companion, use either lit circle to fly between the citadel and this valley's refuge. |
| T | Follow the route from the opening to the observatory. Walk to take control. |
| L or Field guide | Pause, change the seed, visit a location, inspect artwork, change a render pass or set sunlight. Close to resume in the final view. |
| P or Escape | Pause or resume. Escape closes the guide or returns from the overlook. |

Try `solstice` for the first forest, `wild-04` for a divided river, `wild-09` for the reservoir and `wild-21` for the double span. The query `?seed=wild-09` also works. The guide's location selector is a development shortcut. Every named location is connected on foot.

## Three ways home

- **Solstice** leads through the Broken Stair. Take the fallen cut or the rim. Beyond the ridge the road doubles back south into the dark.
- **Wild-05** follows the Drowned Road. Cross the old aqueduct or continue toward the spillway. Floodwater determines both the available route and the behavior of the nest.
- **Wild-03** reaches the Empty City between two channels. The fruit road is an alternate approach if the high street crossing is gone.

The herons give the earliest warning. Walk upstream from the middle of the first crossing after the shadow passes. The stones sink behind you. Losing footing returns you to safety. On the hidden ledge follow the nest, which lies to the left after an exodus and to the right otherwise. In a flooded valley, stand beside the egg until the water retreats. Continue beyond it to reach Vesper Crown, or retrace your steps to the river. The guided shadow walk chooses the return to the river unless you take over.

The hatchling stays with you for this run. Its presence holds the river steps above water and restores a two-way flight to the breach, spillway or orchard. E at Vesper Crown revisits the overlook. The citadel exterior also has an ordinary walking route. Other floating cities are scenery. The field guide offers up to six recent journeys in this browser when local storage is available. Eclipse gives you one life. The art laboratory disables saves for that walk.

## Music and release

The listening room compares two seeds at the same musical position. Space starts playback, A and B switch worlds, S isolates the lead and T begins a tour. The [score](src/music/composition.js) varies a family of melodies, meters and voicings. The [conductor](src/music/conductor.js) schedules on the audio clock and reserves space for combat. [Instruments](src/music/instruments.js) and [environmental sound](src/music/air.js) are synthesized locally.

Run `npm ci`, `npm test` and `npm run site` with Node 24. The [Pages workflow](.github/workflows/pages.yml) publishes the two standalone HTML files from `dist/site` on pushes to main. For a local copy, save both files or run the build. Neither needs a backend.

## What runs where

| Source | Responsibility |
| --- | --- |
| [world.js](src/world.js) | Generation v3. A finite 3,072 × 2,688 projected-pixel domain. Sample a continuous river, path distance, elevation, wetness, shade and regional fields. Place sites, form routes, then fit stands and undergrowth around clearances. |
| [sim.js](src/sim.js), [ford.js](src/ford.js) | Headless 60 Hz motion, collision, nearby inscriptions, route events, timed stepping stones and guided traversal. Simulation reads the semantic world. The renderer never decides where the character may stand. |
| [brush.js](src/brush.js), [terrain.js](src/terrain.js), [flora.js](src/flora.js), [masonry.js](src/masonry.js), [cities.js](src/cities.js), [watch.js](src/watch.js), [traveller.js](src/traveller.js) | Rasterize materials and normal fields in integer pixel space. Crop each generated surface around its occupied pixels while retaining its ground anchor. |
| [scene.js](src/scene.js), [light.js](src/light.js) | Gather intersecting 192 px semantic chunks plus overscan. Cache up to 112 ground patches of 96² pixels and 820 object surfaces. Project shadows and sort by feet and stable ID. Send four RGBA8 textures to WebGL 2 for lighting at 480 × 288. |
| [wildlife.js](src/wildlife.js), [wing.js](src/wing.js), [hatchling.js](src/hatchling.js) | Wading birds, the moving wing mask and the companion. |
| [overlook.js](src/overlook.js), [horizon.js](src/horizon.js), [sound.js](src/sound.js) | An alternate camera over a hand-authored procedural sky and a Web Audio score. |
| [main.js](src/main.js), [index.html](index.html) | Browser input, fixed steps, camera, resize, transient place names, inscriptions and laboratory. |

The [art constitution](DECISIONS.md) sets the visual rules. The [stock Pixelcore trial](experiments/pixelcore/README.md) explains the renderer decision. [Pixelcore](https://github.com/xikhar/pixelcore/tree/d6ed15e496217985402e6ef0f6c37bb6d35d7b42) supplies unmodified `rng.js` and `material.js` under its [MIT license](src/vendor/PIXELCORE-LICENSE). Every shipping world pixel comes from code. The concept sheet and browser screenshots live outside the game.

The Missing Hour art study and patch supplied for this project are the starting point for the revised traveller, tree and flower clusters, silk, eclipse gate, bridge details, lighting, wing, sky, nest and sound. These were adapted to the current generator and its cache, controls, histories and companion state. The study's older game copy and second renderer are excluded from the bundle. The overlook is an intentionally stylized exception to dynamic lighting. Its code paints atmospheric color directly and the WebGL pass presents that color at native resolution.

## Reproduce the evidence

Use `npm ci` for the three development tools. A Playwright Chromium headless shell is required for browser captures. Set `WILDS_CHROMIUM` to its executable if it is outside the usual Playwright install. Recording uses ffmpeg. Run from this directory, with an output directory of your choice.

```sh
OUT="$HOME/Scratch/codex/wilds-genesis/review"
npm test
node tools/reachability.mjs
npm run build -- "$OUT"
node tools/verify-build.mjs "$OUT"
node tools/inspect.mjs "$OUT/evidence" all
node tools/soak.mjs "$OUT/evidence"
node tools/journeys.mjs "$OUT/evidence"
node tools/encounter.mjs "$OUT/evidence"
node tools/atlas.mjs "$OUT"
```

Use `quick` for the opening at 1× and 2×. `corpus` produces 32 predetermined openings, the galleries, lighting sweep, traversal samples, diagnostic views and three viewport comparisons. `perf` checks fixed-time camera offsets, repeat captures, actual keyboard input and one full real-time route. `video` records one frame per two ticks. `all` runs those modes together. `soak.mjs` deliberately forces repeated cache evictions while time is held. Its accelerated timings measure a different workload.

The journey runner steps every road and encounter across the corpus, samples the actual forks and destinations, takes the citadel exit, checks the recovered flights and repeats the supplied one-pixel lighting regression. The encounter recorder takes over the guided walk and goes to Vesper Crown. It renders audio offline from the same controls, verifies motion at every video sample and decodes both streams. The atlas pairs browser frames with terrain sampled from the same world. Run the corpus and journey tools before building it.

Open `?lab=1` for a paused, scriptable canvas. The following example can be run in a development browser console. The guide provides the same visual studies without code.

```js
wilds.reset('wild-04')
wilds.tour(true)
wilds.tick(180)
wilds.view('normal')
wilds.render()
console.log(wilds.stats())
```

The depth display encodes local relief and contact order. Occlusion shows baked crevices and projected shadows. Ecology uses red for elevation, green for wetness and blue for underground influence plus shade. Chunks marks semantic boundaries. Use albedo to evaluate the cluster work independently of lighting.

## Extend the valley

1. **Generation.** Add an independent domain below the master seed. Derive stable IDs from feature coordinates or site roles. Keep cross-chunk plans global and let the chunk containing an anchor own the object. Look across the boundary for exclusions. Use `createWorld(seed, {removed: ['bridge:0']})` for a reversible deletion. The caller owns that delta. Saves rebuild landmarks and combat state from the seed. Change `VERSION` for incompatible world changes. V3 retains the v1 master family salt for comparable opening layouts. Use the matching source version for a replay.
2. **Ecology and biomes.** Add a continuous factor to `sample`, choose transition bands in the biome classifier and terrain, and let it affect density, form, water or route geometry. Supply the associated ground, road, water, stone and botanical ramps. Preserve the approach test and add a representative seed to the lab. There is one compositor for all regions.
3. **Materials.** Add a semantic ID in `MAT`, configure its receive, gloss, transmission or reflection in `response` and size the matching uniform table. Reuse a response when properties match. In a painter call `ink(rgb, material, nx, ny, visibility, emission)` before an integer shape. Inspect normal and light separately at noon and dusk.
4. **Structures.** Place a semantic site before foliage, reserve the walkable aperture and the projected crown gap, then compose courses, fluted supports, voussoirs, disks, cloth and growth. Declare the anchor and bounds in `scene.js`. The four watch houses and the upper city reuse these operations. Their repairs, water damage and missing parts depend on the dynasty's history.
5. **Verification.** Check the opening, gate crossing, both sides of the climate transitions and a side spur. Compare all seeds, then recheck any changed grammar in isolation. An identical pan is evidence about camera stability only. Review motion and route legibility separately.
