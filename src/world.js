// Projected ground coordinates in art pixels. Positions are feet, including for
// architecture. This module contains no image, renderer, clock or input state.
import { hash2, hashString, makeRng, valueNoise } from './vendor/rng.js'
import { districtField, planDistricts, populateDistricts } from './districts.js'

export const SIZE = 192
export const VERSION = 3
// Retain the v1 dynasty, opening and individual art seeds as new laws evolve.
const SEED_FAMILY = 1
const { abs, floor, round, min, max, sin } = Math
const point = (x, y) => ({ x: round(x) || 0, y: round(y) || 0 })
const clamp = (n) => max(0, min(1, n))
const smooth = (n) => {
  const t = clamp(n)
  return t * t * (3 - 2 * t)
}
const biome = (t) => (t.grotto > 0.5 ? 'grotto' : t.ridge > 0.5 ? 'ridge' : 'forest')

// Round the corners of a procession without moving its destinations. The
// control distance is limited by both adjacent spans to protect abutments.
function roundBends(points, fixed) {
  const out = [points[0]]
  for (let i = 1; i < points.length - 1; i++) {
    const a = points[i - 1],
      p = points[i],
      b = points[i + 1]
    if (fixed.has(p)) {
      out.push(p)
      continue
    }
    const t = min(0.34, 16 / max(Math.hypot(a.x - p.x, a.y - p.y), Math.hypot(b.x - p.x, b.y - p.y)))
    const mid = (u, v) =>
      point(p.x + t * ((a.x - p.x) * u + (b.x - p.x) * v), p.y + t * ((a.y - p.y) * u + (b.y - p.y) * v))
    out.push(mid(1, 0), mid(0.25, 0.25), mid(0, 1))
  }
  out.push(points.at(-1))
  return out
}

// Bucket the road segments once. Distances are continuous across buckets up
// to the edge of the reservation band. Nothing outside it needs a road query.
function trailField(trails) {
  const cells = new Map()
  const key = (x, y) => (x << 16) ^ (y & 65535)
  for (const { points, radius, watch } of trails) {
    for (let k = 1; k < points.length; k++) {
      const { x, y } = points[k - 1],
        b = points[k]
      const dx = b.x - x,
        dy = b.y - y,
        inv = 1 / (dx * dx + dy * dy || 1)
      const margin = radius + 40
      const segment = { x, y, dx, dy, inv, radius, watch }
      for (let j = (min(y, b.y) - margin) >> 5; j <= (max(y, b.y) + margin) >> 5; j++) {
        for (let i = (min(x, b.x) - margin) >> 5; i <= (max(x, b.x) + margin) >> 5; i++) {
          const id = key(i, j)
          if (!cells.has(id)) cells.set(id, [])
          cells.get(id).push(segment)
        }
      }
    }
  }
  return (x, y, out) => {
    const segments = cells.get(key(floor(x / 32), floor(y / 32)))
    let distance = 40,
      watch
    if (segments)
      for (const s of segments) {
        const ax = x - s.x,
          ay = y - s.y
        const t = clamp((ax * s.dx + ay * s.dy) * s.inv)
        const dx = ax - t * s.dx,
          dy = ay - t * s.dy
        const delta = Math.sqrt(dx * dx + dy * dy) - s.radius
        if (delta < distance) {
          distance = delta
          watch = s.watch
        }
      }
    if (out) out.spur = watch
    return distance
  }
}

export function createWorld(seed = 'solstice', changes = {}) {
  seed = String(seed)
  const master = hashString(`wilds:${SEED_FAMILY}:${seed}`)
  const domain = (name) => (master ^ hashString(name)) >>> 0
  const stream = (name) => makeRng(domain(name))
  const removed = new Set(changes.removed ?? [])
  const bounds = { left: -1536, top: -1536, right: 1536, bottom: 1152 }
  const history = stream('dynasty')
  const era = {
    age: history.int(280, 940),
    cause: history.pick(['flood', 'landslide', 'exodus']),
    breakAngle: history.range(-2.85, -0.29),
  }
  const flood = era.cause === 'flood',
    slide = era.cause === 'landslide',
    exodus = era.cause === 'exodus'
  const scar = stream('aftermath')
  const precinct = stream('precinct')
  const form = precinct.pick(['court', 'causeway', 'avenue', 'terrace'])
  const court = form === 'court'
  const terrace = form === 'terrace'
  const shelf = stream('shelf')
  const crossingY = terrace ? shelf.int(-254, -222) : 0
  const reach = shelf.int(86, 142)

  // One watershed. Glacial basins and bends are upstream of the floodplain.
  // Pin small fords where the builders chose to cross, not the entire river.
  const hydro = stream('river'),
    side = hydro() < 0.5 ? -1 : 1
  const wavelength = hydro.range(74, 180),
    amplitude = hydro.range(34, 83)
  const phase = hydro.range(-2.5, 2.5),
    breadth = hydro.range(27, 45)
  const high = hydro.int(-566, -434),
    low = hydro.int(320, 515)
  const overflow = high - scar.int(187, 235)
  const depth = flood ? scar.int(386, 492) : slide ? -scar.int(105, 172) : scar.int(283, 374)
  const lake = hydro.int(92, 205),
    basin = hydro.range(18, 74)
  const banks = domain('banks')
  const axis = (y) =>
    amplitude * (sin(y / wavelength + phase) - sin(phase)) +
    142 * (valueNoise(0.25, y / 310, banks) - valueNoise(0.25, 0, banks))
  const rows = []
  const first = bounds.top - SIZE * 2
  for (let y = first; y <= bounds.bottom + SIZE * 2; y++) {
    const crossing =
      flood && y < (overflow + high) / 2
        ? overflow
        : y < (high + crossingY) / 2
          ? high
          : y > (low + crossingY) / 2
            ? low
            : crossingY
    const dist = abs(y - crossing)
    const rapids = smooth((dist - 14) / 65)
    const eddy = (valueNoise(0.68, y / 44, banks) - 0.5) * 25
    const gravel = (valueNoise(0.74, y / 10, banks + 1) - 0.5) * 6
    const pool = basin * smooth(1 - abs(y - lake) / 104) + 43 * smooth(1 - abs(y - high + 360) / 122)
    let x = axis(crossing) * (1 - rapids) + (axis(y) + eddy + gravel) * rapids
    const estuary = form === 'causeway' ? 33 * smooth(1 - abs(y) / 205) : 0
    let half = breadth + estuary + rapids * (pool + 20 * (valueNoise(0.12, y / 64, banks + 2) - 0.5) + gravel)
    // Where the channel divides around a bedrock bar, the builders raised
    // the court on it. The outer banks spread before the inner banks part.
    let bar = 0
    if (court) {
      const d = abs(y + 39)
      const split = smooth((224 - d) / 154)
      x += split * (eddy * 0.6 - x)
      half += split * (120 + breadth + gravel - half)
      if (d < 104) bar = 99 * Math.sqrt(1 - (d / 104) ** 2) + gravel
    }
    // A hard spur projects into a reservoir. Below its tip the near bank
    // curves sharply west or east and the inlet widens across the valley.
    if (terrace) {
      const fill = smooth((y - crossingY - 22) / 84) * smooth((274 - y) / 164)
      const bay = smooth(1 - abs(y - 47) / 134)
      const tip = smooth(1 - abs(y + 58) / 75)
      const near = -58 + 40 * tip - reach * bay + eddy * 0.51 + gravel
      const far = 57 + 91 * bay + (eddy + gravel) * 0.85
      x += fill * ((side * (near + far)) / 2 - x)
      half += fill * ((far - near) / 2 - half)
    }
    const cut = abs(y - high)
    if (flood) {
      // The reservoir drowned two banks. Only the aqueduct and the upstream
      // spillway still carry traffic across it.
      const spread = smooth((175 - cut) / 109)
      half += spread * (78 + gravel - half)
    } else if (exodus) {
      // The former high street occupies an isolated mesa between channels.
      const split = smooth((209 - cut) / 121)
      x += split * (axis(high) + eddy * 0.28 - x)
      half += split * (169 + gravel - half)
      if (cut < 125) bar = 112 * Math.sqrt(1 - (cut / 125) ** 2) + gravel
    } else if (cut < 169) {
      // Fallen scree formed a small lake below a narrow saddle.
      half += smooth(1 - abs(y - high - 86) / 76) * 46
    }
    rows.push({ x, half, bar, rise: (bounds.bottom - y) / (bounds.bottom - bounds.top) })
  }
  const row = (y) => rows[max(0, min(rows.length - 1, round(y) - first))]
  const shore = (r, x) => {
    const dx = abs(x - r.x)
    return r.bar ? max(dx - r.half, r.bar - dx) : dx - r.half
  }
  function arm(y, direction) {
    const r = row(y)
    return { ...point(r.x + (direction * (r.half + r.bar)) / 2, y), width: round(r.half - r.bar) }
  }
  const falls = stream('falls')
  const cascades = [falls.int(-121, -85), terrace ? crossingY - 98 : high + 192, high - 284, low + 135].map(
    (y, i) => {
      const r = row(y)
      const channel = r.bar ? arm(y, -side) : { x: round(r.x), y, width: round(2 * r.half) }
      return { ...channel, height: falls.int(14, 32), seed: domain('fall:' + i) }
    }
  )
  const bank = (y, setback, direction = side) => {
    const r = row(y)
    return point(r.x + (r.half + setback) * direction, y)
  }

  const plan = stream('roads')
  const arrival = plan.int(15, 43),
    apron = plan.int(39, 70)
  const spawn = court ? bank(arrival, 27, -side) : bank(arrival, apron, -side)
  const offset = court ? -plan.int(7, 21) : plan.int(21, 56)
  const setback = form === 'causeway' ? 163 : 115
  const gate = point(side * plan.int(setback, max(174, setback + 36)), -plan.int(24, 47))
  if (court) Object.assign(gate, point(row(-39).x, -39))
  if (terrace) {
    Object.assign(spawn, bank(arrival, apron + 24, -side))
    Object.assign(gate, bank(-shelf.int(43, 61), shelf.int(86, 118), -side))
  }
  // Vary the lake's share of the composition but never push the traveller
  // against the frame. The camera has no effect on generation.
  const run = abs(spawn.x - gate.x)
  const view = terrace
    ? gate.x + side * max(76 - run, min(161 - run, stream('sightline').int(-44, 47)))
    : side * offset
  const startCam = point(view, (spawn.y - 58 + gate.y) / 2)
  const ridge = bank(high, plan.int(82, 125), slide ? side : -side)
  const grotto = bank(high - depth, plan.int(93, 142) + (slide ? 242 : 0), -side)
  const shrine = bank(plan.int(145, 270), plan.int(190, 335))
  const ford = bank(low, 55)
  const spring = bank(slide ? high - scar.int(230, 332) : grotto.y - scar.int(115, 193), 83, -side)
  const citadel = bank(high - scar.int(309, 392), scar.int(252, 342), side)
  const places = { forest: spawn, gate, ridge, grotto, shrine, ford, spring, citadel }
  // The old processional road crosses twice on the climb, then loops back
  // past a drowned sanctuary. The unpaved spur only leaves a faint trace.
  const exit = bank(terrace ? crossingY : -78, 27)
  const approach = bank(crossingY, 35, -side)
  const main = terrace
    ? [
        spawn,
        point(spawn.x - side * 16, spawn.y - 25),
        point((gate.x + spawn.x) / 2, gate.y + 51),
        point(gate.x, gate.y + 32),
        gate,
        point(gate.x, gate.y - 31),
      ]
    : court
      ? [
          spawn,
          bank(0, 17, -side),
          point(-side * 58, 0),
          point(gate.x, -9),
          gate,
          point(gate.x, -78),
          point(side * 56, -78),
          exit,
        ]
      : [
          spawn,
          bank(5, 26, -side),
          bank(0, 13, -side),
          bank(0, 15),
          point(gate.x - side * 29, 3),
          point(gate.x, gate.y + 22),
          gate,
          point(gate.x, gate.y - 34),
        ]
  function follow(points, end, direction, width, swing) {
    const a = points.at(-1),
      n = Math.ceil(abs(end.y - a.y) / 38)
    const initial = abs(a.x - row(a.y).x) - row(a.y).half
    const final = abs(end.x - row(end.y).x) - row(end.y).half
    const phase = plan.range(0, Math.PI * 2)
    for (let i = 1; i < n; i++) {
      const t = i / n
      const gap = initial + (final - initial) * t
      const arc = width + sin(t * 7 + phase) * swing
      points.push(bank(round(a.y + (end.y - a.y) * t), gap + (arc - gap) * sin(t * Math.PI), direction))
    }
    points.push(end)
  }
  if (terrace) {
    follow(main, approach, -side, 104, 18)
    main.push(exit)
  }
  // Routes are written as connected paths of feet. Every branch starts on
  // another surviving road, so a player can make the same trip as the guide.
  function skirt(p) {
    return [point(p.x - side * 53, p.y), point(p.x - side * 53, p.y - 57)]
  }
  const east = bank(high, 33),
    west = bank(high, 40, -side)
  const ascent = slide ? [] : [grotto, ...skirt(grotto)]
  const roads = []
  let decision, homeward, entrance, stops, name
  if (slide) {
    name = 'The Broken Stair'
    const breach = bank(high + scar.int(109, 157), 132)
    places.breach = breach
    decision = bank(breach.y + 58, 114)
    follow(main, decision, side, plan.int(75, 205), 54)
    main.push(point(breach.x, breach.y + 24), breach, point(breach.x, breach.y - 34))
    follow(main, ridge, side, 132, 26)
    main.push(east, west)
    ascent.push(west)
    // Descend back to the south, beneath the fallen ridge. Approach the
    // buried dial on its open side rather than walking through its plinth.
    // Leave a full observatory silhouette between the downhill exit
    // and the shrine. The traveller must read against an open threshold.
    entrance = point(grotto.x - side * 53, min(high + 11, grotto.y - 166))
    main.push(
      point(entrance.x + side * 78, entrance.y - 49),
      point(entrance.x, entrance.y - 32),
      entrance,
      ...skirt(grotto).reverse(),
      grotto
    )
    const rim = [
      decision,
      point(breach.x + side * 105, breach.y + 36),
      point(breach.x + side * 141, breach.y - 22),
      point(ridge.x + side * 86, ridge.y + 31),
      ridge,
    ]
    roads.push({ points: rim, radius: 7 })
    homeward = grotto
    stops = ['forest', 'gate', 'breach', 'ridge', 'entrance', 'grotto']
  } else {
    name = flood ? 'The Drowned Road' : 'The Empty City'
    decision = east
    follow(main, east, side, plan.int(83, 196), 43)
    if (flood) {
      places.aqueduct = point(row(high).x, high)
      main.push(places.aqueduct)
      stops = ['forest', 'gate', 'aqueduct', 'ridge', 'spillway', 'entrance', 'grotto']
    } else {
      const village = point(row(high).x, high)
      places.village = village
      places.orchard = point(village.x, high + 74)
      places.pass = point(village.x, high - 74)
      main.push(village)
      // A spur of the old fruit road still reaches the bank. The orchard
      // gives access to the settlement if the high street bridge has fallen.
      const landing = bank(places.orchard.y, 33)
      roads.push(
        { points: [village, places.orchard, landing, bank(high + 38, 64), east], radius: 7 },
        { points: [village, places.pass], radius: 6 }
      )
      stops = ['forest', 'gate', 'village', 'ridge', 'entrance', 'grotto']
    }
    main.push(west, ridge)
    if (flood) {
      places.spillway = bank(overflow, 45, -side)
      follow(main, places.spillway, -side, 153, 54)
    }
    entrance = bank(grotto.y + scar.int(108, 131), 128, -side)
    follow(main, point(entrance.x, entrance.y + 27), -side, 131, 32)
    main.push(entrance, point(entrance.x, entrance.y - 27))
    follow(main, grotto, -side, 141, 34)
    homeward = west
  }
  places.entrance = entrance
  follow(ascent, spring, -side, slide ? 139 : 110, 33)

  const loop = [spawn]
  follow(loop, bank(low, 81, -side), -side, plan.int(67, 206), 46)
  places.grove = loop[Math.max(1, floor(loop.length * 0.45))]
  loop.push(ford)
  follow(loop, shrine, side, 153, 54)
  loop.push(...skirt(shrine))
  follow(loop, court || terrace ? exit : point(gate.x, gate.y + 22), side, plan.int(102, 217), 54)
  const byway = [homeward]
  follow(byway, terrace ? approach : spawn, -side, slide ? 227 : 155, 46)
  const lookout = [east]
  if (flood) {
    const sluice = bank(overflow, 43)
    follow(lookout, sluice, side, 149, 34)
    roads.push({ points: [places.spillway, sluice], radius: 9 })
  }
  follow(lookout, citadel, side, 264, 47)
  const fixed = new Set([
    ...Object.values(places),
    east,
    west,
    decision,
    exit,
    approach,
    ...lookout.filter((p) => p.y === overflow),
  ])
  const trails = [
    { points: main, radius: form === 'causeway' ? 15 : 12 },
    { points: loop, radius: 8 },
    { points: byway, radius: 6 },
    { points: ascent, radius: 5 },
    { points: lookout, radius: 7 },
    ...roads,
  ].map(({ points, radius }) => ({ points: roundBends(points, fixed), radius }))
  const route = trails[0].points
  const expeditions = planDistricts({
    domain,
    era,
    side,
    places,
    trails,
    high,
    low,
    row,
    roundBends,
    startCam,
  })
  const districts = districtField(expeditions, side, low)
  const road = trailField(trails)
  const slope = domain('slope'),
    canopy = domain('canopy')
  // The ridge follows an eroded shoulder, while the darkness belongs only to
  // bedrock chambers. Walk east or west at the same latitude to return to sun.
  const basinAt = (x, y, center, rx, ry) => ((x - center.x) / rx) ** 2 + ((y - center.y) / ry) ** 2
  function sample(x, y, out = {}) {
    const r = row(y)
    const river = shore(r, x)
    const relief = valueNoise(x / 203, y / 168, slope)
    const crag = min(basinAt(x, y, places.ridge, 645, 255), basinAt(x, y, citadel, 375, 295))
    const shade = valueNoise(x / 107, y / 83, canopy)
    // A landslide exposes a ragged diagonal cut across the road. In the
    // other histories the spring, rather than a fault, extends the cavern.
    let chamber = basinAt(x, y, places.grotto, slide ? 211 : 316, slide ? 177 : 228)
    if (slide) {
      const u = side * (x - places.breach.x)
      const v = y - places.breach.y - 0.16 * u + 39 * (shade - 0.5)
      chamber = min(chamber, ((u - 27) / 203) ** 2 + (v / 65) ** 2)
    } else chamber = min(chamber, basinAt(x, y, spring, 226, 181))
    let grotto = smooth((1.25 - chamber + (relief - 0.5) * 0.46) * 1.24)
    // The arch separates open air from the cave. The reveal faces south
    // for the downhill stair and north for the two ascending routes.
    const inward = (slide ? 1 : -1) * (y - entrance.y)
    const lip = smooth((181 - abs(x - entrance.x)) / 111) * smooth((151 - abs(inward)) / 79)
    const threshold = smooth((inward + 18 + 13 * (relief - 0.5)) / 47)
    grotto += (threshold - grotto) * lip
    const ridge = smooth((1.19 - crag + (relief - 0.5) * 0.52) * 1.34) * (1 - grotto)
    out.river = river
    out.path = road(x, y, out)
    out.wet = clamp(0.17 + 0.28 * shade + 0.55 * smooth(1 - river / 101) - 0.18 * ridge + 0.32 * grotto)
    const meadow = max(0, 1 - basinAt(x, y, places.grove, 142, 88))
    out.shade = clamp(0.07 + 0.94 * shade - 0.23 * ridge + 0.25 * grotto - meadow * 0.46)
    out.ridge = ridge
    out.grotto = grotto
    out.magic = grotto * (0.5 + 0.5 * out.wet)
    out.height = clamp(
      r.rise * 0.55 + smooth(river / 97) * (0.1 + 0.21 * relief) + ridge * 0.23 - grotto * 0.18
    )
    districts.alter(x, y, out)
    return out
  }

  const sites = []
  function entity(id, type, x, y, size, extras) {
    const t = sample(x, y)
    return {
      id,
      type,
      x,
      y,
      seed: domain(id),
      size,
      wet: t.wet,
      biome: biome(t),
      district: t.influence > 0.43 ? t.district : undefined,
      ...extras,
    }
  }
  function build(id, type, p, size = 1, extras) {
    const o = entity(id, type, p.x, p.y, size, extras)
    const damage = era.cause === 'flood' ? o.wet : era.cause === 'landslide' ? sample(p.x, p.y).ridge : 0
    o.age = clamp(era.age / 1300 + 0.16 * o.wet + 0.22 * damage)
    if (type === 'gate' || type === 'shrine') o.breakAngle = era.breakAngle
    sites.push(o)
    return o
  }
  const bridges = [
    crossingY,
    high,
    low,
    ...(court ? [exit.y] : []),
    ...(flood ? [overflow] : []),
    ...(exodus ? [high, places.orchard.y] : []),
  ].map((y, i) => {
    const r = row(y)
    const p = r.bar ? arm(y, (y === high ? i === 1 : i !== 0) ? side : -side) : point(r.x, y)
    const width = r.bar ? round(p.width / 2 + 19) * 2 : round(r.half + 21) * 2
    return build(`bridge:${i}`, 'bridge', p, 1, { width, aqueduct: flood && y === high })
  })
  const journey = { name, cause: era.cause, decision, entrance, return: homeward, stops, crossings: bridges }
  build('citadel', 'citadel', point(citadel.x, citadel.y - 36), 1, { width: 108, breakAngle: era.breakAngle })
  if (exodus) {
    const district = stream('village')
    for (const direction of [-1, 1])
      for (const rank of [-1, 1]) {
        const p = point(
          places.village.x + direction * district.int(53, 63),
          high + rank * district.int(35, 49)
        )
        build('house:' + direction + ':' + rank, 'house', p, 1, { width: 64, breakAngle: era.breakAngle })
      }
    for (const [i, [u, v]] of [
      [-61, -5],
      [-32, 14],
      [-6, 31],
      [24, 25],
      [52, 22],
    ].entries()) {
      const p = point(
        places.orchard.x + u * side + district.int(-3, 3),
        places.orchard.y + v + district.int(-2, 2)
      )
      if (sample(p.x, p.y).river > 6 && road(p.x, p.y) >= 8)
        build('orchard:' + i, 'fruit', p, district.range(0.78, 1.02))
    }
  }
  build('gate', 'gate', gate, 1, { form })
  if (terrace) {
    // The long wall inland steps down in shorter shelves toward the lake.
    for (const [i, [dx, dy, width, height]] of [
      [-183, -21, 108, shelf.int(51, 71)],
      [-103, 2, 86, shelf.int(35, 48)],
      [67, -4, 44, shelf.int(26, 42)],
      [42, 35, 51, shelf.int(14, 22)],
    ].entries()) {
      const p = point(gate.x + side * dx, gate.y + dy)
      if (road(p.x, p.y) > 19 && road(p.x - (Math.sign(dx) * side * width) / 2, p.y) > 17)
        build('terrace:' + i, 'cliff', p, 1, { width, height })
    }
  }
  const ruins = stream('masonry')
  for (const [id, p, size] of [
    ['buried', grotto, 1.12],
    ['drowned', shrine, 0.94],
    ['source', spring, 0.81],
  ]) {
    build(id, 'shrine', point(p.x, p.y - 31), size)
  }
  for (const [id, p] of Object.entries({ gate, ridge, grotto, shrine })) {
    const span = id === 'gate' ? 78 : 48
    for (const sign of [-1, 1]) {
      const flank = point(p.x + sign * (span + ruins.int(-6, 11)), p.y + ruins.int(-19, 16))
      const t = sample(flank.x, flank.y)
      if (!(terrace && id === 'gate') && t.path > 15 && t.river > 9)
        build(id + ':pillar:' + sign, 'pillar', flank, ruins.range(0.72, 1.2))
      const lamp = point(p.x + sign * 33, p.y + 17)
      if (road(lamp.x, lamp.y) > 8) build(id + ':torch:' + sign, 'torch', lamp, 0.9)
    }
  }

  // What survived the collapse? The road dictates where a procession can
  // fit between columns. A flooded district loses its lowest courses first.
  function remnant(id, p, size) {
    const t = sample(p.x, p.y)
    if (t.path < 16 || t.river < (era.cause === 'flood' ? 34 : 9)) return
    if (sites.some((o) => abs(o.x - p.x) < 24 && abs(o.y - p.y) < 20)) return
    build(id, 'pillar', p, size)
  }
  const span = form === 'court' ? 94 : 66
  for (const sign of [-1, 1]) {
    for (let j = 0; j < 3; j++) {
      const a = 0.42 + j * 0.45
      remnant(
        `apse:${sign}:${j}`,
        point(grotto.x + sign * 82 * sin(a), grotto.y - 31 - 51 * Math.cos(a)),
        1.16 - j * 0.13
      )
      if (terrace || form === 'causeway') continue
      const x = gate.x + sign * (span + (form === 'avenue' ? 0 : 25 * j))
      const y = gate.y + 38 * j + 5
      remnant(`wing:${sign}:${j}`, point(x, y), precinct.range(0.55, 1.09))
    }
  }
  // The same broken dials survive miles apart. The reachable destination
  // is the open court, 32 pixels south of each house's ground contact.
  for (const { x, y, id } of expeditions) {
    const p = point(x, y - 32)
    build(id, 'shrine', p, 0.98, { forecourt: true })
  }
  populateDistricts(expeditions, build, road, sample)

  // Broken scarps run along contour lines. Do not bridge channels, cut a
  // switchback or drop an outcrop on a temple. Their contact spans block feet.
  const strata = stream('strata')
  // A shoulder can only occupy land if no surviving path intersects it.
  function unbroken(p, width, depth = 18) {
    if (sites.some((o) => o.forecourt && abs(o.x - p.x) < width / 2 + 28 && abs(o.y - p.y) < 64)) return false
    for (let dx = -width / 2; dx <= width / 2 + 4; dx += 4) {
      if (road(p.x + dx, p.y) < depth || sample(p.x + dx, p.y).river < 3) return false
    }
    return true
  }
  for (const lip of slide ? [entrance, places.breach] : [entrance]) {
    let gap = 34
    for (const q of route) {
      if (abs(lip.y - q.y) < 24 && abs(lip.x - q.x) < 91) gap = max(gap, abs(lip.x - q.x) + 12)
    }
    const id = lip === entrance ? 'descent' : 'breach'
    build(id, 'mouth', lip, 1, { width: 2 * gap + 80, gap, biome: 'grotto' })
    for (const sign of [-1, 1]) {
      const broken = lip === places.breach
      const height = broken ? strata.int(39, 57) : strata.int(58, 77)
      const width = broken ? strata.int(32, 42) : strata.int(50, 83)
      const p = point(lip.x + sign * (gap + (broken ? 8 : 34) + width / 2), lip.y)
      if (unbroken(p, width)) {
        build(id + ':shoulder:' + sign, 'cliff', p, 1, { width, height })
        remnant(id + ':sentinel:' + sign, point(lip.x + sign * 35, lip.y + 21), 1.17)
      }
    }
  }
  for (const line of [high + 218, high + 59, high - 185, high - 310, high - 467, high - 655]) {
    let x = bounds.left
    while (x < bounds.right) {
      const width = strata.int(44, 117),
        height = strata.int(28, 69)
      const y = round(line + 94 * (valueNoise(x / 168, line / 118, slope) - 0.5))
      let clear = true
      for (let dx = -width / 2; dx <= width / 2 + 10; dx += 10) {
        const t = sample(x + dx, y)
        if (t.river < 17 || t.path < 22 || t.influence > 0.33 || road(x + dx, y - height * 0.65) < 13)
          clear = false
      }
      if (
        clear &&
        !sites.some(
          (o) => o.type !== 'cliff' && abs(o.x - x) < width / 2 + 26 && abs(o.y - y) < (o.forecourt ? 64 : 52)
        )
      )
        build(`strata:${line}:${x}`, 'cliff', point(x, y), 1, { width, height })
      x += width + strata.int(-12, 23)
    }
  }

  // Thin a jittered stand using local priority, including neighbors outside
  // the chunk. New object families consume an independent seed domain.
  const stands = domain('trees'),
    ground = domain('ground')
  // The oldest survivors grow at the edge of the river meadow. Require
  // room for the full buttress and reject trees that would mask the gate.
  const elders = stream('elders')
  const verge = places.grove
  function oldGrowth(id, desiredX, desiredY) {
    let best,
      loss = Infinity
    for (let k = 0; k < 64; k++) {
      const p = point(desiredX + elders.signed() * 98, desiredY + elders.signed() * 50)
      const t = sample(p.x, p.y)
      if (t.river < 32 || t.path < 31 || t.ridge > 0.25 || abs(p.x - gate.x) < 160) continue
      // A 2.6x tree can reach 173px past its feet. Protect the full
      // projected arrival silhouette, including the traveller's scarf.
      const dy = p.y - spawn.y
      if (dy > 0 && abs(p.x - spawn.x) < (dy > 48 ? 194 : 108)) continue
      if (dy > -21 && abs(p.x - spawn.x) < 86) continue
      if (sites.some((o) => abs(p.x - o.x) < (o.ancient ? 128 : 79) && abs(p.y - o.y) < 110)) continue
      const d = (p.x - desiredX) ** 2 + (p.y - desiredY) ** 2
      if (d < loss) {
        best = p
        loss = d
      }
    }
    if (best)
      build(id, 'tree', best, elders.range(2.31, 2.62), {
        ancient: true,
        species: 'oak',
        votive: true,
        width: 58,
      })
  }
  oldGrowth('elder:meadow', verge.x - side * 173, verge.y - 24)
  oldGrowth('elder:gate', startCam.x - side * 211, startCam.y + 22)

  // A field lesson at the edge of the clearing. Twin scratches terminate in
  // one split knot. A second root beside the scar still holds its amber.
  // Fit to dry meadow, away from all roads, including newly opened spurs.
  function hartSign() {
    for (const shadow of [95, 55])
      for (const d of [-side, side]) {
        for (const reach of [75, 57, 88, 44])
          for (const rise of [41, 31, 52]) {
            const end = point(verge.x + d * reach, verge.y + rise)
            const bud = point(end.x + d * (shadow === 95 ? -9 : 19), end.y - 47)
            const start = point(verge.x + d * 24, max(verge.y - 34, startCam.y + 158))
            const free = (p) => {
              if (road(p.x, p.y) < 13 || sample(p.x, p.y).river < 27) return false
              if (sites.some((o) => abs(o.x - p.x) < (o.ancient ? shadow : 50) && abs(o.y - p.y) < 36))
                return false
              return true
            }
            if (!free(end) || !free(bud) || bud.y - startCam.y < 178) continue
            let clear = true
            for (let i = 0; i < 8; i++) {
              const t = sample(start.x + ((end.x - start.x) * i) / 8, start.y + ((end.y - start.y) * i) / 8)
              if (t.river < 14) clear = false
            }
            if (clear) return { start, end, bud }
          }
      }
  }
  const hart = hartSign()
  function sapling(i, j) {
    return point((i + hash2(i, j, stands)) * 40, (j + hash2(i, j, stands + 1)) * 34)
  }
  function dominant(i, j, x, y) {
    const priority = hash2(i, j, stands + 2)
    for (let u = i - 1; u <= i + 1; u++)
      for (let v = j - 1; v <= j + 1; v++) {
        if (hash2(u, v, stands + 2) <= priority) continue
        const p = sapling(u, v)
        if ((p.x - x) ** 2 + 1.6 * (p.y - y) ** 2 < 31 ** 2) return false
      }
    return true
  }

  function reserved(x, y, crown, near) {
    for (const o of near) {
      const dx = abs(o.x - x),
        dy = y - o.y
      const width = o.width ? o.width / 2 : o.type === 'gate' ? 61 : o.type === 'shrine' ? 28 : 11
      // Keep the throat of an arch visible all the way down to the water.
      // A large crown rooted a full screen-third away can still cover it.
      if (crown && o.type === 'bridge' && dy > 0 && dy < 38 + 104 * crown && dx < width * 0.59 + 44 * crown)
        return true
      if (crown && o.type === 'citadel' && dy > 0 && dy < 37 + 108 * crown && dx < 97 + 36 * crown)
        return true
      if (dx > width + (crown ? 22 : 5)) continue
      if (dy > -16 && dy < (crown ? 85 : o.forecourt ? 60 : 12)) return true
    }
    return false
  }

  const votive = new Set()
  function treeAt(i, j, near) {
    const { x, y } = sapling(i, j)
    if (!dominant(i, j, x, y)) return
    const t = sample(x, y)
    const size = 0.7 + hash2(i, j, stands + 3) * 0.46 + t.wet * 0.16
    if (t.river < 13 || t.chasm < 18 || t.path < 13 || reserved(x, y, size, near)) return
    // Each canopy responds differently to exposure. No forest survives a
    // salt flat. At the tree line isolated pines find shelter in the joints.
    // In the cedar stand, leave the light well and the approach open.
    let newcomer
    if (t.district && t.influence > 0.28 + hash2(i, j, stands + 43) * 0.61) {
      const cluster = hash2(i, j, stands + 49)
      if (t.district === 'bower' && cluster < 0.39 && basinAt(x, y, places.watch1, 224, 186) > 1)
        newcomer = 'stilt'
      else if (
        t.district === 'basalt' &&
        cluster < 0.27 &&
        t.chasm > 33 &&
        basinAt(x, y, places.watch2, 166, 116) > 1
      )
        newcomer = 'pine'
      else return
    }
    if (hart && abs(x - hart.end.x) < 53 * size + 16 && y > hart.end.y && y - hart.end.y < 128 * size) return
    if (cascades.some((c) => abs(x - c.x) < 47 * size && y > c.y + 16 && y - c.y < 93 * size)) return
    const screenY = y - size * 62
    if (basinAt(x, screenY, verge, 149, 91) < 1 || basinAt(x, y, verge, 131, 73) < 1) return
    if (y > spawn.y && abs(x - spawn.x) < 80 * size + 10 && y - spawn.y < 130 * size) return
    if (road(x, screenY) < 18 || road(x, y - size * 34) < 8) return
    if (hash2(i, j, stands + 4) > 0.48 + 0.69 * t.shade - 0.18 * t.ridge - 0.56 * t.grotto + 0.25 * t.magic)
      return
    const species = t.grotto > 0.5 ? 'fungus' : t.ridge > 0.5 ? 'pine' : t.wet > 0.585 ? 'willow' : 'oak'

    const id = 'tree:' + i + ':' + j
    if (newcomer) return entity(id, 'tree', x, y, 0.32 + 0.29 * size, { species: newcomer })
    return entity(id, 'tree', x, y, size, { species, votive: votive.has(id) })
  }

  // Tie offerings on visible trunks near the spring and the drowned shrine.
  // Evaluate the surrounding stand before selecting an exposed bough.
  const head = cascades[0]
  for (const p of [bank(head.y, 51, -1), bank(head.y, 51, 1), shrine]) {
    const trees = []
    for (let i = floor(p.x / 40) - 4; i <= floor(p.x / 40) + 4; i++) {
      for (let j = floor(p.y / 34) - 3; j <= floor(p.y / 34) + 3; j++) {
        const o = treeAt(i, j, sites)
        if (o) trees.push(o)
      }
    }
    let best,
      score = Infinity
    for (const o of trees) {
      if (o.biome !== 'forest' || o.size < 0.8 || votive.has(o.id)) continue
      const hidden =
        trees.some((t) => abs(t.x - o.x) < 37 * t.size && t.y - o.y > 12 && t.y - o.y < 92 * t.size) ||
        sites.some(
          (t) =>
            abs(t.x - o.x) < (t.type === 'gate' ? 65 : t.type === 'shrine' ? 30 : 12) &&
            t.y > o.y &&
            t.y < o.y + 80
        )
      const d = (o.x - p.x) ** 2 + (o.y - p.y) ** 2 + (hidden ? 15000 : 0)
      if (d < score) {
        best = o
        score = d
      }
    }
    if (best) votive.add(best.id)
  }

  const cache = new Map()
  function chunk(cx, cy) {
    const key = cx + ',' + cy
    if (cache.has(key)) return cache.get(key)
    const x0 = cx * SIZE,
      y0 = cy * SIZE
    const owns = (x, y) => x >= x0 && x < x0 + SIZE && y >= y0 && y < y0 + SIZE
    const objects = sites.filter((o) => owns(o.x, o.y))
    const near = sites.filter(
      (o) => abs(o.x - x0 - SIZE / 2) < SIZE / 2 + 148 && abs(o.y - y0 - SIZE / 2) < SIZE / 2 + 180
    )
    for (let j = floor(y0 / 34) - 1; j <= floor((y0 + SIZE) / 34); j++) {
      for (let i = floor(x0 / 40) - 1; i <= floor((x0 + SIZE) / 40); i++) {
        const o = treeAt(i, j, near)
        if (o && owns(o.x, o.y)) objects.push(o)
      }
    }
    for (let j = 0; j < 10; j++)
      for (let i = 0; i < 10; i++) {
        const u = cx * 10 + i,
          v = cy * 10 + j
        const x = floor(((u + hash2(u, v, ground)) * SIZE) / 10)
        const y = floor(((v + hash2(u, v, ground + 1)) * SIZE) / 10)
        const t = sample(x, y)
        if (basinAt(x, y, verge, 112, 64) < 1) continue
        if (hart && abs(x - hart.bud.x) < 37 && abs(y - hart.bud.y) < 75) continue
        if (abs(x - spawn.x) < 35 && abs(y - spawn.y) < 24) continue
        if (t.path < 15 || t.river < -3 || t.chasm < 5 || reserved(x, y, false, near)) continue
        if (t.district && t.influence > 0.72 && hash2(u, v, ground + 10) < 0.8) continue
        const isRock =
          hash2(u, v, ground + 2) < 0.26 + 0.49 * t.ridge + 0.24 * t.grotto + 0.22 * (t.river < 12)
        const chance = isRock ? 0.32 + t.height * 0.24 : 0.11 + 0.55 * t.wet + t.shade * 0.21
        if (hash2(u, v, ground + 3) > chance) continue
        objects.push(
          entity(`ground:${u}:${v}`, isRock ? 'rock' : 'bush', x, y, 0.63 + hash2(u, v, ground + 4) * 0.6)
        )
      }
    const result = objects.filter((o) => !removed.has(o.id))
    if (cache.size >= 64) cache.delete(cache.keys().next().value)
    cache.set(key, result)
    return result
  }

  const step = {}
  function canWalk(x, y) {
    if (x < bounds.left || x > bounds.right || y < bounds.top || y > bounds.bottom) return false
    const r = row(y)
    if (hart && (x - hart.bud.x) ** 2 + 2.2 * (y - hart.bud.y) ** 2 < 10 ** 2) return false
    if (shore(r, x) < 3) {
      if (!bridges.some((b) => !removed.has(b.id) && abs(x - b.x) < b.width / 2 + 4 && abs(y - b.y) <= 13))
        return false
    } else if (districts.reach(x, y)) {
      sample(x, y, step)
      if (step.chasm < 3 || step.river < 3) return false
    }
    // Include neighbors even if only the edge of a wall crosses this chunk.
    for (let j = floor((y - 23) / SIZE); j <= floor((y + 23) / SIZE); j++) {
      for (let i = floor((x - 135) / SIZE); i <= floor((x + 135) / SIZE); i++) {
        for (const o of chunk(i, j)) {
          const dx = abs(o.x - x),
            dy = abs(o.y - y)
          if (dy > 23 || o.type === 'bush' || o.type === 'bridge') continue
          if (o.type === 'gate') {
            if (dy < 12 && dx >= 16 && dx <= 65) return false
          } else if (o.type === 'mouth') {
            if (dy < 12 && dx > o.gap && dx < o.width / 2 + 3) return false
          } else if (o.type === 'fruit') {
            if (dx * dx + 2.2 * dy * dy < (5 * o.size + 4) ** 2) return false
          } else if (o.type === 'cliff' || o.type === 'citadel' || o.type === 'house') {
            if (dy < 14 && dx < o.width / 2 + 4) return false
          } else {
            const base = o.type === 'shrine' ? 26 : o.type === 'torch' ? 4 : o.type === 'pillar' ? 11 : 9
            const radius = base * o.size + 4
            if (dx * dx + 2.2 * dy * dy < radius * radius) return false
          }
        }
      }
    }
    return true
  }
  const relics = sites.filter((o) => (o.type === 'gate' || o.type === 'shrine') && !removed.has(o.id))
  return {
    seed,
    relics,
    landmarks: sites.filter(o => !removed.has(o.id) && (o.formation || o.ancient || o.type === 'house')),
    version: VERSION,
    bounds,
    spawn,
    startCam,
    places,
    route,
    trails,
    era,
    journey,
    hart,
    expeditions,
    waterAt: row,
    bridges: bridges.filter((b) => !removed.has(b.id)),
    cascades,
    sample,
    chunk,
    canWalk,
  }
}
