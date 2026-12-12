# The Thousand Wilds · Generation 2 · 12 December 2026

This historical assessment predates the guardian fights, chart, four watch districts and adaptive score in generation 3.

**90/100 in independent model review of generation 2.** This is a qualitative judgment about a playable foundation. The supplied 81/100 assessment covered a 09:45 snapshot. A later first-generation pass scored 83. The new reviewer initially gave v2 an 88, then reassessed after the changes to the nest, the citadel, return travel and small-screen controls. The reviewers and snapshots differ. There has been no human route-recall or enjoyment study.

## Can you predict the next valley?

The drawing system survived the review. The fixed itinerary did not. A dynasty event is now chosen before hydrology. It determines what was damaged, the shape of the uplands, which crossings survived, the location of the descent, how the nest works and where a recovered flight can land. These are the actual 32 prescribed seeds.

| History | Seeds | Permanent bridges | Trails | Named stops | Grotto relative to ridge | Decision and consequence |
| --- | ---: | ---: | ---: | ---: | --- | --- |
| Landslide | 15 | 3–4 | 6 | 11 | 107–167 px south | Take the glowing cut or skirt the rim. Turn south into the mountain. The companion restores flight to the breach. |
| Exodus | 12 | 5–6 | 7 | 13 | 287–369 px north | Enter the empty island town by the high street or the orchard. Search west on the hidden ledge. The fruit road is the companion's return point. |
| Flood | 5 | 4–5 | 6 | 12 | 386–491 px north | Cross on the aqueduct or go on to the spillway. Wait at the tidal nest. Flight restores the connection to the spillway. |

The former fixed 367 px separation has become 28 signed offsets. Removing the high street bridge still leaves the orchard approach connected in all 12 exodus worlds. Arch tests check light on both sides. The altitude field and projected faces support the illusion of a descent. Ground collision remains two-dimensional.

The first 32-seed pass exposed a wall-like bridge, bright columns and repeated gate. The next introduced a shallow deck over a real opening, reserved sight lines for crowns and gave each initial layout a different crossing. The supplied Missing Hour study then motivated a larger change of scale. The reconstructed river passage, moving silk, waders, branch gardens, chamber reveal and city belong to one run. The code-generated overlook deliberately uses a painted color pass instead of the valley's dynamic light pass. The nearest city is reachable by ordinary trail or by a portal on the ledge. The other distant spires remain scenery.

## Evidence for the grade

The reviewer inspected all 32 openings, 160 journey captures and the subsequent vistas and citadels, plus the diagnostics, galleries, source, reports, reference study and sampled encodes. They also tested keyboard and tap input on two branches at 844 × 390 in touch emulation. Commercial comparisons were qualitative. No equivalence with a released game is claimed.

| Criterion | Earned | Observations |
| --- | ---: | --- |
| Pixel craftsmanship | 23 / 25 | Branch structure, gills, roots, cloth and moving water read at native size. Fine high-value details still compete in places. |
| Originality and identity | 14 / 15 | A missing wedge links the cloak and gate to a fracture in the sky. The same city profile survives three distinct kinds of damage. |
| Procedural expressiveness | 13 / 15 | Four opening families combine with three histories. All journeys still share a water spine and one broad encounter structure. |
| Composition | 9 / 10 | Scale and route clarity improved. Some arrivals reveal the instrument early or press it against an edge. |
| Geography and ecology | 8 / 10 | Water, slope, meadow cover, shade and local bedrock shape the valley. Region and drainage options still come from a modest family. |
| Exploration and discovery | 9 / 10 | Separate fork, refuge and hatchling choices change later travel. The upstream crossing steers laterally for the player. |
| Lighting and life | 5 / 5 | Wading, flight, silence, shadow, foam, shared wind and bioluminescence form a readable sequence. |
| Architecture | 4 / 5 | Headless semantics, collision and bounded art caches stay separate. A few site IDs still select painting behavior. |
| Performance and correctness | 5 / 5 | Exact repeated camera samples, full traversal checks and measured cache churn on one device. |

### Reading the distribution

The corpus uses solstice and wild-01 through wild-31. Nine avenues, nine island courts, ten terraces and four causeways were inspected. The grade applies to the system and the evidence as a whole. It is not a mean of 32 subjective ratings.

- **Solstice** frames the first bridge with an elder on the left, a broken ring above the road and a moving red accent. The breach and southbound descent are the clearest changes from the external review.
- **Wild-15 and wild-07** bracket the median of scene luminance medians. In the first, an offset bridge reveals the second bank. In the other, a single sunlit road bends behind a broken pier. Brightness is a sampling aid only.
- **Wild-01, wild-03, wild-12, wild-29 and wild-31** initially lost part of the player beneath a giant crown. The reservation now includes projected tree height, buttress spread and undergrowth. All 32 start with zero occluded traveller pixels.
- **Wild-20 and wild-30** still put pressure on the visual hierarchy. In one, whitewater crowds the instrument. In the other, the gate lies close to the left edge. Both remain walkable. Test a negative-space rule around the entire crown before adding detail.

## Verification

- **World.** Seventeen headless tests passed. All 224 in-bounds chunks per seed matched in forward and reverse order. Tests check route centers and shoulders, island and orchard alternatives, the two sides of a cave threshold, timed failure and retry, manual nest interaction, companion and shortcut state. A separate 8 px grid search checked each intervening pixel and connected all 128 watch houses to a tested trail.
- **Browser.** Every seed completed the ordinary route, guided encounter, return to the bridge, second crossing, entry to the citadel and two-way flight. The corpus runner steps every simulation tick and renders samples. Solstice also has a real-time pacing run and two 30 fps recordings. The shadow recording takes over the guided walk at the nest and goes to the citadel. Its Web Audio replay matched the state of all 452 sampled frames and both streams decoded.
- **Lighting.** An early 24-lamp limit dropped visible fungi during scrolling. The renderer now culls by reach and allows up to 144 local sources. Sixty aligned camera comparisons matched exactly across albedo, light and final views. The supplied regression starts at the grotto with the camera offset by (30, 4) and pans south one pixel per step. Five seeds, 60 steps each, zero changed pixels in the full overlaps. No border was excluded.
- **Controls.** With browser networking disabled, ten native captures in the single-file build matched the source game. The script verifies guide, seed entry, pause, manual takeover, tap or pointer controls, the Q shortcut and the E return. Hints originally covered the egg in short landscape windows. They now sit above the action. After review, movement held through a camera transfer was cleared on arrival. An additional 50-tick held-key check confirmed that the traveller remained on the flight circle.
- **Pacing.** Apple M5 Max, 128 GiB, Darwin 27.2.0, Playwright Chromium headless shell 158.0.8127.18, ANGLE Metal, 480 × 288 internal, 960 × 576 viewport. One 60 Hz tick per callback. Across 1,229 intervals, mean 16.666 ms, median 16.7, p95 16.7, p99 16.8. CPU update plus submit p95 was 3.0 ms. This is browser callback cadence, not display scanout. No page, console, network or GL errors in the completed gameplay run.
- **Memory.** Once-per-second samples covered 318–413 gathered objects including overscan, 4–14 lamps, 71.8–135.3 MiB of browser-reported JS heap and up to 29.7 MiB of counted terrain and object buffers. These overlap and exclude total GPU residency. Eight accelerated camera circuits across two seeds made 1,464 renders with zero checkpoint mismatches. Peak counted buffers reached 43.0 MiB. First and last circuits with matching order restored identical backing-store byte counts after garbage collection. At 48-pixel camera leaps the p95 CPU time ranged from 19.1 to 22.6 ms, above the 60 Hz frame budget for this artificial stress.
- **Pixel discipline.** Pixelcore's generic look checks flagged two of nine bands. The opening has 5,190 distinct colors and 19.22% of pixels with no exactly equal four-neighbor, down from 6,590 and 32.10% in the previous treatment. Small lighting differences count here. An earlier 240-swatch Oklab trial reduced the count but flattened dusk masonry and shifted hues. The final game uses authored ramps and a 44-level per-channel grade. It does not pass the stock 256-color rule.

## Next evidence worth buying with development time

1. Put the game in front of players without the guide. Check whether they infer danger from the birds, find the hidden route, understand the return circle and can draw each journey afterward.
2. Change the entire drainage and regional order. Try a broken coastline and a broad shelf with no central river. Move the optional discovery away from the first bridge and give different ecologies their own warnings.
3. Explore walkable interiors behind the Vesper Crown facade, a second sky composition and routes between the distant peaks. Keep the contrast between an intimate canopy and a large reveal.
4. Run sustained tests on lower-end hardware, another browser engine and a physical phone. Combat and progression remain outside this phase.
