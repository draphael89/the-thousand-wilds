// Four ways off the processional road. Site anchors and route samples are feet.
// This file never calls a painter or asks whether a particular chunk is loaded.
import { makeRng, valueNoise as noise } from './vendor/rng.js'

const { abs, max, min, round, sin, PI } = Math
const clamp = (x) => max(0, min(1, x))
const smooth = (x) => {
  const t = clamp(x)
  return t * t * (3 - 2 * t)
}
const point = (x, y) => ({ x: round(x), y: round(y) })

// Words are evidence of the same disaster that shaped the site. The watch
// houses, read() IDs and surviving inscriptions predate these new districts.
const keepers = [
  {
    origin: 'drowned',
    kind: 'salt',
    name: 'The Salt Mirror',
    omen: 'Follow the white ribs to the sea.',
    flood: 'The tide put a whale on our roof. Our divers found the rest of it under the mountains.',
    landslide: 'The mountain split. The white stone inside was bone. Here is the other end of it.',
    exodus: 'There were ribs all the way to the horizon. The last boat never left the mouth.',
  },
  {
    origin: 'gate',
    kind: 'bower',
    name: 'The Walking Wood',
    omen: 'Where pink petals fall, look for tracks too large to be footprints.',
    flood: 'We tied our boats to the cedars and slept. At dawn the trees had carried us uphill.',
    landslide: 'The cedars lifted their roots before the hill fell. They are still holding them up.',
    exodus: 'I carved our door into the oldest tree. Last night there was a knock from the other side.',
  },
  {
    origin: 'source',
    kind: 'basalt',
    name: 'The Red Stair',
    omen: 'The road of black pillars leads out over the clouds.',
    flood:
      'When the water broke over the rim, the city below lit its windows. We had buried it a century ago.',
    landslide: 'The road fell at noon. The stones have hung there ever since. Sometimes I hear a cart.',
    exodus: 'We lowered the last basket into the clouds. It came back full of warm bread.',
  },
  {
    origin: 'buried',
    kind: 'abyss',
    name: 'The Inverted Sky',
    omen: 'Follow the fallen stars. Keep one eye on the ground.',
    flood: 'We drained the sky into this well. The stars blinked first.',
    landslide: 'The miners broke through the last layer of stone. Something on the other side shut its eye.',
    exodus: 'There were eight lamps for eight survivors. I put mine out. There are still eight.',
  },
]

// The old road out to a district must leave dry ground on the right bank.
// Prefer the surviving road nearest the mountain or coast, without letting
// the exit cut back through a cliff portal, an island house or the citadel.
function spur(e, network, row, places, aim, rng, roundBends, firstTurn, opening) {
  const d = e.dir
  const choices = []
  for (const trail of network) {
    for (const p of trail.points) {
      if (e.kind === 'salt' && p.y < places.grove.y - 17) continue
      if (e.kind === 'bower' && p.y > places.ford.y - 40) continue
      if (
        firstTurn &&
        (abs(p.y - firstTurn.y) < 163 ||
          (abs(p.x - opening.x) < 352 && p.y >= opening.y - 207 && p.y < opening.y + 273))
      )
        continue
      const r = row(p.y)
      const shore = (p.x - r.x) * d - r.half
      const reach = d * (e.x - p.x)
      if (shore < 32 || reach < 270 || abs(p.y - aim) > 300) continue
      const loss = abs(p.y - aim) + reach * 0.54 + abs(e.y - p.y) * 0.26
      choices.push({ p, loss })
    }
  }
  choices.sort((a, b) => a.loss - b.loss)
  const curve = rng.pick([-1, 1]) * rng.int(31, 75)
  const bend = rng.range(0.55, 1.25)
  const off = [
    [places.gate, 78, 22],
    [places.citadel, 68, 25, -36],
    [places.breach, 128, 20],
    [places.entrance, 158, 21],
    [places.grotto, 47, 30, -31],
    [places.shrine, 40, 26, -31],
    [places.spring, 36, 27, -31],
  ].filter(([p]) => p)
  function clear(points) {
    for (let i = 1; i < points.length; i++) {
      const a = points[i - 1],
        b = points[i]
      const n = Math.ceil(Math.hypot(a.x - b.x, a.y - b.y) / 5) || 1
      for (let k = 0; k <= n; k++) {
        const x = a.x + ((b.x - a.x) * k) / n,
          y = a.y + ((b.y - a.y) * k) / n
        const r = row(y)
        if (d * (x - r.x) - r.half < 13) return false
        for (const [p, w, h, shift = 0] of off) {
          if (abs(x - p.x) < w && abs(y - p.y - shift) < h) return false
        }
      }
    }
    return true
  }
  for (const { p } of choices) {
    // Walk away from the bank first. A bad bend can be retried in the
    // other direction without advancing another stream in the generator.
    for (const amplitude of [curve, -curve, 0]) {
      const pts = [p, point(p.x + 46 * d, p.y)]
      const extent = abs(e.x - p.x) - 143
      for (let j = 1; j < 9; j++) {
        const t = j / 9
        const v = p.y + (e.y + 21 - p.y) * smooth(t)
        const slalom = sin(t * PI) * sin(t * PI * 2.5 + bend)
        pts.push(point(p.x + (46 + extent * t) * d, v + slalom * amplitude))
      }
      const end = point(e.x, e.y)
      pts.push(point(e.x - d * 97, e.y + 21), point(e.x - d * 39, e.y + 8), end)
      const points = roundBends(pts, new Set())
      if (!clear(points)) continue
      e.start = p
      return { points, hidden: true, watch: e.id, radius: firstTurn ? 6 : e.kind === 'basalt' ? 10 : 8 }
    }
  }
  if (!firstTurn) throw new Error('No outward crossing from ' + e.name)
}

export function planDistricts({ domain, era, side, places, trails, high, low, row, roundBends, startCam }) {
  const flood = era.cause === 'flood',
    fall = era.cause === 'landslide'
  const e = keepers.map(({ origin, kind, name, omen, [era.cause]: account }, i) => {
    const seed = domain('expedition/' + kind)
    const r = makeRng(seed)
    const dir = side * (i % 2 ? 1 : -1)
    const reach = r.int(685, 1059)
    const north = places.citadel
    const y = [
      low + r.int(201, 349),
      r.int(-199, 84),
      high - (fall ? r.int(209, 371) : r.int(66, 322)),
      north.y - r.int(181, 346),
    ][i]
    const x =
      dir *
      (i === 3 ? max(reach, north.x * dir + 405) : i === 2 ? max(reach, places.grotto.x * dir + 279) : reach)
    return {
      id: 'watch:' + i,
      key: 'watch' + i,
      kind,
      origin,
      name,
      omen,
      account,
      seed,
      dir,
      x,
      y,
      age: era.age,
      cause: era.cause,
      breakAngle: era.breakAngle,
    }
  })
  const aim = [
    low - (flood ? 146 : 62),
    e[1].y > -44 && !fall ? places.shrine.y - 39 : high + 254,
    high - (fall ? 215 : flood ? 148 : 67),
    places.citadel.y + 59,
  ]
  const branches = e.map((o, i) => spur(o, trails, row, places, aim[i], makeRng(o.seed ^ 8037), roundBends))
  for (const [i, place] of e.entries()) places[place.key] = branches[i].points.at(-1)
  // The flood takes the low paths. The slide severs the high road. The
  // emigrants walk out under the trees and up to the observatory instead.
  // Join a surviving branch beyond the foot of the hill. The second leg
  // must have real separation from the first, or there is no fork to read.
  const detours = []
  for (const i of flood ? [2, 3] : fall ? [0, 1] : [1, 3]) {
    const place = e[i],
      r = makeRng(place.seed ^ 304)
    if (i === 3 && r.chance(0.22)) continue
    const branch = branches[i].points
    const join = branch[round((branch.length - 1) * r.range(0.64, 0.79))]
    const northward = i === 0 || i === 2 || (i === 1 && place.start.y > -50)
    const aim = place.start.y + (northward ? -243 : 264)
    const alternative = spur(
      { ...place, ...join },
      trails,
      row,
      places,
      aim,
      r,
      roundBends,
      place.start,
      startCam
    )
    if (!alternative) continue
    alternative.bypass = true
    place.bypass = { start: alternative.points[0], join }
    detours.push(alternative)
  }
  trails.push(...branches, ...detours)
  return e
}

// Smooth, finite natural fields. Each has a broad district and a smaller
// landform. The old causeways and the plinths form high ground inside them.
// Negative values mean open water or air, never a change to a walking speed.
export function districtField(districts, side, low) {
  const [salt, bower, basalt, abyss] = districts
  const coast = low + 48
  const reach = (x, y) => y > coast || x * side > 353 || (x * side < -357 && y < -205)
  function alter(x, y, out) {
    out.district = null
    out.influence = 0
    out.chasm = 100
    if (!reach(x, y)) return
    const across = x * side
    const e = y > coast ? salt : across < 0 ? basalt : y < -540 ? abyss : bower
    const u = (x - e.x) * e.dir,
      v = y - e.y
    const seed = e.seed
    const flood = e.cause === 'flood'
    const uplift = e.cause === 'landslide'
    const r = noise(x / 126, y / 81, seed) - 0.5
    // All four climates have an outer edge. In the south it is a coastline,
    // elsewhere a rain shadow that tapers towards the settled valley.
    let weight
    if (e === salt) {
      weight = smooth((y - coast + min(0, 96 * r)) / 141)
    } else {
      const climate = e === basalt ? 323 : e === abyss ? 342 : 347
      weight =
        smooth((u + 421 + r * 121) / 238) *
        smooth((climate - abs(v) + r * 162) / 112) *
        smooth((abs(across) - 360) / 170)
      if (e === bower) weight *= smooth((coast - y) / 130) * smooth((y + 540) / 125)
      else weight *= smooth(((e === abyss ? -540 : -205) - y) / 148)
    }
    if (weight <= 0) return
    out.district = e.kind
    out.influence = weight
    const grain = noise(x / 38, y / 31, seed + 3) - 0.5
    const warp = r * 47 + grain * 17
    const islet = 47 * (1 - ((u + 0.24 * v) / 96) ** 2 - ((v + 21) / 68) ** 2)
    const shelf = e === basalt ? 1.22 : 0.8
    const high = max(19 - out.path + 0.21 * warp, islet + shelf * warp, min(39 - abs(u), 47 - abs(v + 14)))
    if (e === salt) {
      // Drowned and uplifted shores have different extents of exposed
      // salt. Irregular pannes and narrow bars interrupt the long shore.
      const tide = flood ? 105 : uplift ? 21 : 59
      const shelf = noise(x / 277, y / 172, seed + 7) - 0.5
      const rim = -v - tide + 203 * shelf + warp * 1.87
      const bar = 19 - abs(v - 78 + 90 * shelf) + warp
      // Sand collects behind the skeleton. A ridge at the shoulder and
      // another below the jaw give the strand a way back around the pools.
      const lee = max(
        min(29 - abs(u + 105 + 0.32 * v + 0.37 * warp), v + 2, 121 - v),
        min((flood ? 20 : 27) - abs(u - 49 + 0.13 * v + 0.48 * warp), v + (flood ? 145 : 71), 110 - v)
      )
      const bank = max(rim, bar, lee, high, coast + 92 - y)
      out.river = min(out.river, bank)
      out.wet += (0.45 + 0.55 * smooth(1 - bank / 64) - out.wet) * weight
      out.shade *= 1 - weight * 0.82
      out.height *= 1 - weight * 0.77
    } else if (e === bower) {
      const inner = max(0, 1 - (u / 134) ** 2 - ((v + 5) / 109) ** 2)
      out.shade += (0.78 - 0.59 * inner + r * 0.28 - out.shade) * weight
      out.wet += (0.81 - out.wet + grain * 0.13) * weight
      if (flood) {
        const pond = 13 + 72 * r + 24 * grain
        out.river = min(out.river, max(high, pond, (0.76 - weight) * 69))
      }
    } else if (e === basalt) {
      const scar = abs(v + 22 + u * (uplift ? 0.19 : -0.27) + warp) - (uplift ? 155 : 114)
      const gorge = max(scar, (0.66 - weight) * 114)
      out.chasm = max(gorge, high)
      out.ridge = max(out.ridge, weight * (1 - out.grotto))
      out.height += (0.94 - out.height) * weight
      out.wet *= 1 - 0.71 * weight
      out.shade *= 1 - weight * 0.7
    } else {
      // A collapse on the far rim of the roof. A wide dark eye sits under
      // the eastern or western lip, always apart from the surviving road.
      const depth = 83 * (((u - 61) / 303) ** 2 + ((v + 27) / 163) ** 2 - 1)
      out.chasm = max(high, depth + 0.87 * warp, (0.64 - weight) * 104)
      out.shade += (0.79 - out.shade) * weight
      out.magic = max(out.magic, weight)
      out.wet += (0.51 - out.wet) * weight
    }
  }
  return { alter, reach }
}

// Every large silhouette belongs to a particular side of the clearing.
// Keep the opposing side lower so the crossing and doorway stay legible.
export function populateDistricts(expeditions, build, road, sample) {
  for (const e of expeditions) {
    const r = makeRng(e.seed ^ 151)
    const at = (u, v) => point(e.x + e.dir * u, e.y + v)
    const where = (p) => sample(p.x, p.y)
    const formation = (id, kind, u, v, width, height, extent, extras = {}) => {
      const p = at(u, v)
      const t = where(p)
      for (let i = -width / 2; i < width / 2 + 5; i += 5) if (road(p.x + i, p.y) < 18) return
      if (abs(u) < 42 + width / 2 && abs(v) < 70) return
      return build(e.kind + ':' + id, 'cliff', p, 1, {
        formation: kind,
        width,
        height,
        extent,
        dir: e.dir,
        submerged: t.river < 0,
        hanging: t.chasm < 0,
        ...extras,
      })
    }
    if (e.kind === 'bower') {
      // The fallen log rots out, leaving a procession of raised trees.
      // Members of the same stand lean across the vanished root line.
      for (const d of [-1, 1]) {
        const u = d * r.int(139, 171),
          v = d < 0 ? -r.int(29, 52) : r.int(-3, 36)
        const p = at(u, v)
        const size = d < 0 ? r.range(0.86, 1.04) : r.range(1.04, 1.28)
        if (where(p).path < 28) p.y -= 54
        if (where(p).path < 28) continue
        build('cedar:' + d, 'tree', p, size, {
          species: 'stilt',
          ancient: true,
          width: 52,
          lean: -d * e.dir,
          extent: [374, 354, 187, 326],
          breakAngle: e.breakAngle,
        })
      }
      // Recruit a younger generation along the trunk's original bearing.
      const tilt = r.range(-0.33, 0.33)
      for (let i = -6; i <= 6; i++) {
        const p = at(i * 58 + r.int(-13, 13), -r.int(123, 159) + tilt * i * 51)
        const t = where(p)
        if (t.path < 30 || t.river < 5 || t.influence < 0.31) continue
        build('sapling:' + i, 'tree', p, r.range(0.39, 0.6), { species: 'stilt', lean: e.dir, width: 20 })
      }
    }
    if (e.kind === 'salt') {
      const size = r.int(77, 97)
      const spacing = r.int(27, 36)
      // The procession road enters between the animal's paired ribs. Its
      // head lies beyond the shrine, on the seaward side of the last bar.
      for (let j = 0; j < 7; j++) {
        const u = -97 - j * spacing,
          v = -45 + round(24 * sin(j * 0.47))
        const h = round(size * (1 - 0.085 * j) + r.signed() * 5)
        formation('rib:' + j, 'rib', u, v, 13, h, [180, 137, 90, 119], {
          fracture: j === 3 || r.chance(0.21),
        })
        if (j < 5 && (j !== 2 || e.cause === 'flood'))
          formation('short:' + j, 'rib', u - 14, v + 104, 14, round(h * 0.47), [152, 108, 76, 89], {
            dir: -e.dir,
            fracture: true,
          })
      }
      formation('skull', 'skull', 154, r.int(-6, 27), 101, 75, [212, 153, 106, 132])
    }
    if (e.kind === 'basalt') {
      for (let i = 0; i < 5; i++) {
        const u = [-195, 207, -289, 311, 102][i] + r.int(-17, 18)
        const toward = i === 2 || i === 3 ? -1 : 1
        let v = 37 * toward
        // Columns rise from the lip. Do not put a floating block in front
        // of a distant building or suggest a walkable ledge where none is.
        while (abs(v) < 222 && where(at(u, v)).chasm < 5) v += toward * 5
        const h = [102, 119, 78, 96, 43][i] + r.int(-15, 12)
        formation('shelf:' + i, 'basalt', u, v, r.int(52, 84), h, [164, 237, 82, 179], {
          falls: i === 1 || e.cause === 'flood',
        })
      }
      const wind = r.fork(200)
      for (const i of [1, 2]) {
        const p = at(wind.int(56, 79), -61 + 27 * i)
        const t = where(p)
        if (t.chasm < 5 || t.path < 19) continue
        build('pine:rim:' + i, 'tree', p, wind.range(0.37, 0.61), { species: 'pine', biome: 'ridge' })
      }
    }
    if (e.kind === 'abyss') {
      for (const [i, [u, v]] of [
        [-71, -32],
        [-214, -103],
        [-146, 141],
        [147, 133],
        [308, -8],
      ].entries()) {
        const h = i === 1 ? r.int(58, 90) : r.int(27, 53)
        let y = v
        while (abs(y) < 175 && where(at(u, y)).chasm < 2) y += v < 0 ? -4 : 4
        formation('spine:' + i, 'crystal', u, y, r.int(18, 31), h, [138, 194, 69, 154])
      }
    }
  }
}
