# The Thousand Wilds • The Sunless Meridian

Deliverable: game, a continuous walk from a flooded solar road to its buried observatory.
Anchor: bright-day, with the measured cluster discipline of the Pixelcore glasshouse. The generated triptych is a reference only.

## Constitution and opening plan

The people who made the road cut a wedge from every sun. Where the iron has gone, a red vine or a length of votive silk fills the gap. Start with a warm grove, turn that warmth into rust on the heights, let the last gold survive underground as living light. The white cloud garden's airy horizon depends on a scenic camera. Reject it. Take the grotto's luminous gills into the deep.

- **Frame** is 480 × 288 art pixels. The smallest blossom reads as a 3 × 2 cup and a gold core. A traveller is roughly 23 pixels high. Preserve one world pixel per sample. Present at integer scale, with a smaller fit only on short screens. No bilinear sampling. World coordinates already contain the oblique projection. Shallow ground ellipses, exposed south faces and compressed vertical travel sell the pitch.
- **Key** comes from high northwest toward the viewer. Blue-green ambient, warm breaks in the leaves, amber points over actual emitters, inky violet crevices. Never apply a screen-space vignette to moving terrain. Author occlusion in joints and under overlaps, use normals for incident light. Sweep day to dusk before approving a material.
- **Marks** follow grain, masonry courses or leaf fans. Reserve one-pixel lines for joints, torn edges, polished trim, scintillation and eyes. Avoid uniform outlines. Reserve the darkest contiguous keyline for the traveller. Hold the middle of the road quiet against busy margins.
- **Motion** runs at 60 simulation ticks per second. Quantize wind and ripples to lower held rates. Keep feet and the camera on the same final integer grid. Sort bodies by ground contact, with ties resolved by stable identity. Preserve the traveller's silhouette when behind a crown.
- **Inputs** are movement, run, inspect, and the lab. No combat or inventory. Review the river lip, broken disk, root junctions, bridge contact, cape, and gaps between canopies at native size and enlarged.

| Plane and frame share | Silhouette and form | Material and interval | Light and movement |
| --- | --- | --- | --- |
| Ground across frame | Broken arcs of track, flat with bevels | Ochre paths, courses 8–19 px | Quiet ochre in light, blue shade |
| Channel x .3–.7, full height | Undulating cut, low terraced lips | Petrol to mint, long horizontal strokes | Ripples drift downstream under banks |
| Span around .7 height | Thin deck, voussoirs under tread | Lichen, pale blocks at 8–15 px | Sunlit crown, dark throat |
| Gate on far third, foot near .49 | Two shafts, open arch, split radial crown | Limestone, gilt, hanging madder, 3–9 px mouldings | Highest value, bronze glints and wind |
| Framing sides and corners | Forks, buttresses, canted lobes | Teal underleaf into yellow leaf, clusters 3–12 px | Filter light across grass, shared breeze |
| Near approach at .7 | Small pointed hood and streaming mantle | Vermilion and warm bone | Stride from distance, readable at dusk |

All marks must originate in source. Review entire seed sets when changing framing. No hand fixes keyed to a seed.

## Final visual rules

Keep the two materials that attract the eye apart. The moving accent is the vermilion cloak. The static one is gold with a slice missing at the dynasty's angle. Additional red offerings grow scarce away from the river. The underground analogue of the forest's whitewater is a row of luminous gills beneath a dark cap.

| Family | Dark | Body | High | Pattern |
| --- | --- | --- | --- | --- |
| Old growth | #0D2638 | #106B61 | #9BD957 | Overlapping leaf sprays, furrows following the limb |
| Sunwash | #133E40 | #509443 | #ECD86D | Compressed grass fans, flowers on patch boundaries |
| Copperpine | #462F47 | #A56E4A | #F0C883 | Long bare shelves and raked needles |
| Undersky | #141832 | #343D6D | #5CB0AC | Cold mineral seams, warm bioluminescence |
| Travertine | #1C323F | #ADB29A | #F2E6BC | Pale lids, dark recessed joints, offset damage |
| Sun metal | #4C2533 | #E49026 | #FFED99 | Radial ribs and small polished facets |
| Votive silk | #501532 | #EE3526 | #FFA360 | Narrow folds and torn hems |

The geometry uses authored albedo steps plus explicit local occlusion and form normals. Stylized foliage interiors, masonry reveals and the coat keep value differences in the base color for readability. Sun, skylight, lamps, water glints and cast shadows are computed. The final grade with 44 levels per channel permits many more than 256 mixed colors. A separate 240-swatch Oklab study on the first build reduced the distinct color count, but displaced the cool dusk shadows on the bridge and shore. Keep that experiment separate. Avoid dithering lit falloff.

The camera rounds only the final world-to-screen translation. Vertical movement is 0.78 of equivalent horizontal travel. Flow and canopy phases hold at 9 Hz. When an opaque body would cover the walker, retain a cool version of the coat in its silhouette. Never erase the whole tree. The traveller's cutout and contact sort are stylizations. World height biases ecology, while cliffs, steps and projected shapes express rise. There is one walkable surface at each coordinate.

### Composition families

An avenue reveals the arch across a narrow river. The island court interrupts a divided river with two offset crossings. The reservoir terrace puts the broken sun between survey needles on the starting shore, before the bridge. The estuary carries a second pier and a small votive disk. Keep the approaches, bridge throats and far side of every gate readable. Let the trees hide part of a secondary path. Travel should reveal its destination in stages.

### Reference decisions

These are design readings from published material, not a side-by-side playtest. Use the forest warmth of [Secret of Mana](https://jgeekstudies.org/wp-content/uploads/2016/09/o_shea-wheller_2016_dendrology.pdf) and the rich edges in [Sephiria](https://store.steampowered.com/app/2436940/Sephiria/) as tests of a whole grove. [Children of Morta](https://store.steampowered.com/app/330020/Children_of_Morta/) motivates strong colored silhouettes and local pools of light. The red traveller against the jade floor is a palette constraint inspired by [Heart Machine's discussion of Hyper Light Drifter](https://www.gamedeveloper.com/design/road-to-the-igf-heart-machine-s-i-hyper-light-drifter-i-).

Judge open floors against [Wizard of Legend](https://store.steampowered.com/app/445980/Wizard_of_Legend/) and [Enter the Gungeon](https://store.steampowered.com/app/311690). Use [Hades](https://www.supergiantgames.com/games/hades/) as a reminder to put dense ornament at architectural edges. In the spirit of [World of Warcraft's zone introductions](https://worldofwarcraft.blizzard.com/en-gb/news/10047330/world-of-warcraft-mists-of-pandaria-round-up), make distant color predict a change of place before the traveller crosses it.

Borrow the connection between past events and present places from [Dwarf Fortress](https://www.bay12games.com/dwarves/) and the [Caves of Qud history talk](https://gdcvault.com/play/1025379/). Use one event to drive repeated physical evidence and different accounts in the same world. Take material interaction from [Noita](https://noitagame.com/) at the scale this game needs. Water informs bank plants, surface response, wear and route choice. There is no cellular fluid simulation.


## The Missing Hour and generator v2

Scale is a relationship. A 24-pixel walker passes a bound elder more than ten times as high. Herons flee before the shadow of a creature that mostly lies outside the frame. At the overlook its silhouette crosses a broken sun above a distant city. Preserve the same missing angle on the cloak, the instrument and the disk in the sky. The ringed dome, two falls and dark buttresses should identify the city again when standing below its steps.

- **History precedes hydrology.** A rockfall opens a fault and sends the final descent south. A flood creates a roof crossing and a longer dry detour. A departure leaves shutters, an orchard and a second way through town. At the citadel these same events produce a collapsed wing, water wheels or furled colors.
- **A threshold has two sides.** Hold daylight on the approach side of the rock arch. Blend into chamber light as the walker passes beneath it. A cavern occupies a local basin. Its boundary should allow a walk back into daylight at the same latitude.
- **An omen is a sequence.** The flock rises, river noise drops, a wing crosses the stones, then a temporary route gleams. The ordinary bridge remains available. Use the current to communicate the cost of waiting. The companion permanently holds the stones for the current run.
- **An alternate camera has a purpose.** The overlook uses procedural parallax-like depth bands with held cloud color, projected architecture and a short walkable shelf. The silhouette seen there is a promise. The nearest citadel can be reached by ordinary road or via the companion passage. Its portal is a scene change, not continuous flight. Preserve the ordinary approach in tests.
- **Composition includes the first second.** A crown can hide a player whose feet are far from a trunk. Reserve the full projected arrival area. Fail a corpus capture if the character needs the hidden-coat treatment when the game opens.

The visual basis for this pass was the supplied Missing Hour patch and recording. New special-purpose studies in the guide include elder trees, orchard forms, village roofs and Vesper Crown. Keep the three sky histories testable in the journey runner. The valley's lighting diagnostics do not decompose the atmospheric lookout.
