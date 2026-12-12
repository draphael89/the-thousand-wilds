import { Brush } from './brush.js'
import { hashString, hash2, valueNoise as noise } from './vendor/rng.js'
import { flora } from './flora.js'
import { precipice, watchful } from './precipice.js'
import { knot } from './art/court.js'

export const land = {
  forest: [0x133e40, 0x1b604c, 0x307a49, 0x509443, 0x79b44d, 0xb0ca55, 0xecd86d],
  ridge: [0x462f47, 0x6b4248, 0x855644, 0xa56e4a, 0xb28954, 0xd3a860, 0xf0c883],
  grotto: [0x141832, 0x1c2344, 0x26305a, 0x343d6d, 0x405a80, 0x467c93, 0x5cb0ac],
}
export const road = {
  forest: [0x684546, 0x896053, 0xb18a63, 0xd3ac77, 0xe8c48c, 0xf8daa1, 0xffefbb],
  ridge: [0x65384a, 0x815350, 0xad7562, 0xcd977c, 0xe3b799, 0xfaced0, 0xffddbb],
  grotto: [0x212342, 0x323761, 0x41507a, 0x566389, 0x6a809d, 0x95b0ba, 0xadccd0],
}
const pools = {
  forest: [0x122e4b, 0x154a61, 0x07657f, 0x0e96a0, 0x2eb5a9, 0x68d4b6, 0xaeebbc],
  ridge: [0x2b2947, 0x363c5e, 0x384f73, 0x446f86, 0x5b9fa9, 0x8ecfc5, 0xb0efda],
  grotto: [0x0a112b, 0x10183c, 0x0f295a, 0x0e426c, 0x12618a, 0x168ca0, 0x39b4be],
}
// A beach has three tide marks. The wet band grows sedge, the dry one
// saltgrass and the open, pink crust near the water supports neither.
const soils = {
  ...land,
  salt: [0x534658, 0x806373, 0xb57970, 0xd69478, 0xebb880, 0xf2d398, 0xffeab1],
  bower: [0x101e38, 0x162f49, 0x174548, 0x1b564c, 0x316f50, 0x5e8853, 0x9fbf6a],
  basalt: [0x302433, 0x523042, 0x773b40, 0x9c4a3c, 0xc56a42, 0xe69249, 0xffbf5d],
  abyss: [0x0f122a, 0x1c1834, 0x2b1c46, 0x402658, 0x553469, 0x745084, 0xa678a8],
}
const paths = {
  ...road,
  salt: [0x9a6b67, 0xb78470, 0xcda184, 0xe0b999, 0xfcd7af, 0xffebce, 0xfff7e6],
  bower: [0x42243a, 0x593543, 0x7e5044, 0xa3734f, 0xc09365, 0xe8ad78, 0xffd891],
  basalt: [0x36293d, 0x563a49, 0x895149, 0xb47557, 0xe29760, 0xffc879, 0xffdfac],
  abyss: [0x262441, 0x33335d, 0x5c426a, 0x805574, 0xab6c87, 0xd29092, 0xffbe9b],
}
const water = {
  ...pools,
  salt: [0x142e55, 0x125778, 0x0d83a3, 0x08a0b0, 0x29c4be, 0x87dbce, 0xfff7d0],
  bower: [0x141637, 0x172945, 0x213857, 0x225668, 0x2f8079, 0x5ca989, 0x8ecc9d],
  basalt: pools.ridge,
  abyss: pools.grotto,
}
const { min, max, round, floor } = Math
const step = (a, k) => a[min(6, max(0, round(k)))]
const region = (t, v) =>
  t.influence > v ? t.district : t.grotto > v ? 'grotto' : t.ridge > v ? 'ridge' : 'forest'
export const TILE = 96

// Before a district is in sight, a few things have escaped it. The sparse
// patches stop at water and occupy the verges, leaving the road itself quiet.
function leavings(p, id, x, y, d, s) {
  const side = d < 0.5 ? -1 : 1
  if (id === 'watch:0') {
    p.ink(0x653f41, 'soil', 0.2, 0.37, 0.68).oval(x, y + 1, 4, 2)
    p.ink(0xd08a6a, 'stone', 0.38, 0.17).oval(x, y, 4, 2)
    p.ink(0xffdfaa, 'stone', -0.31, -0.73).oval(x - 1, y - 1, 3, 2)
    p.ink(0xbd7962, 'stone', 0.38, 0.1).line(x, y, x - 2 * side, y - 2)
    p.ink(0xfff4cb, 'stone', -0.23, -0.75).line(x - 2, y - 2, x, y - 3)
    return
  }
  if (id === 'watch:1') {
    for (const offset of [0, 6, 9]) {
      const u = x + side * offset,
        v = y - round(offset * (s - 0.4))
      p.ink(0xa43a61, 'petal', 0.3, 0.18).oval(u, v, 2, 1)
      p.ink(0xff8c99, 'petal', -0.26, -0.56).line(u - 1, v - 1, u + 1, v - 2)
      if (offset === 6) p.ink(0xffddb5, 'petal', -0.32, -0.61).rect(u - 2, v - 1, 2, 1)
    }
    return
  }
  if (id === 'watch:2') {
    p.ink(0x2c243b, 'stone', 0.27, 0.23, 0.71).oval(x, y, 5, 3)
    p.ink(0x754047, 'stone', -0.21, -0.69).oval(x - 1, y - 2, 4, 2)
    p.ink(0xf4793e, 'gold', -0.29, -0.69).line(x - 5, y - 2, x, y - 4)
    p.ink(0xffba59, 'gold', -0.27, -0.64).line(x, y - 4, x + 3, y - 3)
    return
  }
  const h = 5 + round(6 * s)
  p.ink(0x21254e, 'crystal', 0.3, 0.23, 0.76).poly([
    [x - 3, y],
    [x + side * 2, y - h],
    [x + 3, y],
  ])
  p.ink(0x389cc5, 'crystal', -0.37, -0.64).line(x - 2, y - 1, x + side * 2, y - h)
  p.ink(0x9cfff0, 'glow', -0.29, -0.53, 1, 0.47).line(x + side * 2, y - h, x + side, y - h + 2)
}

// Long, paired plough marks widen into splinters on impact. The two roots
// use the very same poses and materials as the unbroken and spent ones in
// the court. Pass feet in world space so the bark seed survives every pan.
function antlerScar(p, mark, ox, oy, t, restored) {
  const { start: a, end: b, bud } = mark
  if (Math.abs(b.x - ox - p.w / 2) > p.w / 2 + 109 || Math.abs(b.y - oy - p.h / 2) > p.h / 2 + 110) return
  p.ax = -ox
  p.ay = -oy
  const along = (t, u) => [
    round(a.x + (b.x - a.x) * t + u + 2 * Math.sin(t * 6)),
    round(a.y + (b.y - a.y - 5) * t),
  ]
  if (!restored)
    for (const d of [-1, 1]) {
      for (let j = 0; j < 11; j++) {
        const t = (j + (d < 0 ? 0.25 : 0)) / 11,
          left = d * (3 + 4 * t + Math.sin(j * 0.81))
        const from = along(t, left),
          end = along(t + 0.066, left + 0.5 * d)
        if (j < 6) {
          if (j % 2 === 1) continue
          p.ink(0x84462c, 'soil', 0.13, 0.32, 0.82).oval(...from, 3, 2)
          p.ink(0x552935, 'soil', 0.1, 0.27, 0.74).line(from[0] + 1, from[1], from[0] + 2, from[1] - 3, 2)
          p.ink(0x77402f, 'soil', 0.21, 0.18).line(from[0] - 1, from[1], from[0] - 2, from[1] - 2, 2)
          p.ink(0xd49250, 'soil', -0.24, -0.56).rect(from[0] - 1, from[1] + 2, 3, 1)
          continue
        }
        p.ink(0xbe7642, 'soil', -0.28, -0.63).line(...from, ...end, j > 7 ? 6 : 4)
        p.ink(0x673434, 'soil', 0.36, 0.18, 0.72).line(
          from[0] - 1,
          from[1],
          end[0] - 1,
          end[1],
          j > 7 ? 4 : 2
        )
        p.ink(0xebbe61, 'soil', -0.24, -0.61).line(end[0] + 2 * d, end[1] + 1, end[0] + 5 * d, end[1] - 1, 2)
        if (j % 2 === 1)
          p.ink(0x844529, 'bark', 0.2, -0.32).line(end[0] + 3 * d, end[1], end[0] + 7 * d, end[1] - 4, 2)
      }
    }
  knot(p, { ...b, cracked: true, born: -500 }, 0, false)
  knot(p, { ...bud, cracked: false, born: -500 }, 0, false)
  if (restored) {
    // Keep this change in the playthrough, never in the baked ground.
    // A pale border of spring flowers follows the original split earth.
    for (let j = 0; j < 58; j++) {
      const [x, y] = along(j / 58, (hash2(j, b.x, b.y) - 0.5) * 22)
      const h = round(5 + hash2(j, a.x, a.y) * 10)
      const u = x + round(2 * Math.sin(t * 1.6 + y * 0.012 - x * 0.028))
      p.ink(0x356941, 'grass', 0.24, 0.06).line(x, y, u, y - h)
      p.ink(0xa6db54, 'leaf', -0.33, -0.68).line(x - 2, y - 1, u, y - 5, 2)
      p.ink(0xcc744f, 'petal', -0.15, 0.14).oval(u, y - h, 3, 2)
      p.ink(j % 4 ? 0xffebc3 : 0xffaf82, 'petal', -0.21, -0.42).oval(u - 1, y - h - 1, 2, 2)
      p.ink(0xfff4b6, 'glow', -0.4, -0.57, 1, 0.4).rect(u - 2, y - h - 3, 3, 1)
    }
  }
  for (const d of [-1, 1]) {
    if (!restored) {
      p.ink(0xce6c35, 'bark', -0.54, -0.41).line(b.x + 9 * d, b.y - 9, b.x + 16 * d, b.y - 16, 3)
      p.ink(0xffc261, 'bark', -0.44, -0.66).line(b.x + 8 * d, b.y - 11, b.x + 15 * d, b.y - 17, 1)
    }
    for (const [u, v] of [
      [8, 8],
      [20, -4],
      [27, 4],
    ]) {
      p.ink(0xd54a69, 'petal').oval(b.x + d * u, b.y + v, 2, 1)
      p.ink(0xffb7ac, 'petal', -0.28, -0.57).dot(b.x + d * u - 1, b.y + v - 1)
    }
  }
  p.ax = p.ay = 0
}

// Bake just the ground. Sample an apron of plant / stone origins so a blade
// whose root is in another patch is rasterized identically from either side.
export function ground(world, ox, oy) {
  const seed = hashString('silt/' + world.seed)
  const p = new Brush(TILE, TILE),
    q = {}
  let voidKind
  p.eco = new Uint32Array(TILE * TILE)
  for (let j = 0, i = 0; j < TILE; j++)
    for (let k = 0; k < TILE; k++, i++) {
      const x = ox + k,
        y = oy + j
      const t = world.sample(x, y, q)
      const grain = noise(x / 5, y / 3, seed)
      const patch = noise(x / 28, y / 18, seed + 1)
      const v = 0.82 * patch + 0.18 * grain,
        b = region(t, 0.25 + 0.5 * v)
      const bank = t.river + (grain - 0.5) * 3 + (v - 0.5) * 2
      const path = t.path + (v - 0.5) * 11 + (grain - 0.5) * 3
      const m = (t.shade * 255) | 0,
        g = (max(t.grotto, t.district === 'abyss' ? t.influence : 0) * 255) | 0,
        e = (t.height * 255) | 0
      p.eco[i] = (m | (g << 8) | (e << 16) | ((t.wet * 255) << 24)) >>> 0
      if (t.chasm < 0) {
        voidKind = t.district
        continue
      } else if (bank < -0.5) {
        const wave = noise(x / 15, y / 2.7, seed + 12)
        const depth = min(1, -bank / 19)
        const u = bank > -3 ? 1.4 : 5.4 - depth * 2.6 + (wave - 0.5) * 1.6 + (patch - 0.5) * 1.4
        if (b === 'salt' && bank > -4 && wave > 0.39)
          p.ink(water.salt[wave > 0.58 ? 6 : 5], 'foam', -0.1, -0.57)
        else p.ink(step(water[b], u), 'water', 0, -0.78, bank > -3 ? 0.8 : 1)
      } else if (bank < 4) {
        if (b === 'salt') p.ink(step(paths.salt, 3 + v * 2.6), 'soil', -0.12, -0.72)
        else p.ink(step(paths[b], bank < 2 ? 0 : 1 + grain * 1.5), 'soil', 0, 0.15, 0.78)
      } else if (path < 0 && (!t.spur || path < -4 || v > 0.41)) {
        const worn = min(1, -path / 10)
        const cut = t.spur ? 1.48 + 1.65 * worn + 1.03 * v : 1.65 + 1.35 * worn + 1.5 * v
        p.ink(step(paths[b], cut), 'road', 0, -0.79)
      } else {
        const u =
          3.0 + (v - 0.5) * 2.4 + (noise(x / 69, y / 54, seed + 3) - 0.5) * 2.7 + (0.52 - t.shade) * 2.4
        if (b === 'salt') p.ink(step(soils[b], u + smoothSalt(bank)), 'soil', 0, -0.8)
        else p.ink(step(soils[b], t.chasm < 4 ? u + 1 : u), 'grass', 0, -0.78)
      }
      p.color[i] = p.c
      p.form[i] = p.f
    }
  if (voidKind) precipice(p, world, ox, oy, voidKind === 'abyss')
  for (let j = oy - 16; j < oy + TILE + 24; j += 4)
    for (let i = ox - 24; i < ox + TILE + 24; i += 6) {
      const a = hash2(i, j, seed + 3),
        d = hash2(i, j, seed + 4),
        s = hash2(i, j, seed + 9)
      const X = i + floor(d * 6),
        Y = j + floor(s * 4),
        x = X - ox,
        y = Y - oy
      const t = world.sample(X, Y, q),
        b = region(t, 0.23 + a * 0.54)
      const g = soils[b],
        r = paths[b]
      if (t.chasm < 3) continue
      if (
        t.spur &&
        t.path > 1 &&
        t.path < 19 &&
        t.river > 7 &&
        a < (t.spur === 'watch:3' ? 0.054 : 0.136) &&
        noise(X / 29, Y / 19, seed + 147) > 0.42
      ) {
        leavings(p, t.spur, x, y, d, s)
        continue
      }
      if (t.river < -4) {
        if (b === 'salt') continue
        // Colonies only form at the shallow edges of slack pools.
        if (t.river > -29 && a < 0.3 && noise(X / 30, Y / 37, seed + 7) > 0.64) {
          const lily = d < 0.32
          p.ink(water[b][1], 'water').oval(x, y + 1, 4, 2)
          p.ink(g[2], 'moss', 0, -0.82).oval(x, y, 4, 2)
          p.ink(g[5], 'moss', -0.3, -0.87).line(x - 3, y - 1, x, y - 1)
          if (lily) {
            p.ink(0xd25265, 'petal', 0, -0.22).oval(x, y - 2, 2, 1)
            p.ink(0xffd8a5, 'petal').oval(x, y - 3, 1, 1)
          }
        }
      } else if (t.river < 5 || t.path < 0) {
        if (b === 'salt' && t.river < 6 && a > 0.09) continue
        if (a < (t.river < 5 ? 0.45 : 0.14)) {
          const w = round(2 + 4 * s),
            h = round(1 + d * 2)
          p.ink(r[1], 'soil', 0, 0.45, 0.65).oval(x, y + 1, w, h)
          p.ink(r[d < 0.34 ? 3 : 4], 'stone', 0.14, -0.72).oval(x, y, w, h)
          p.ink(r[5], 'stone', -0.2, -0.8).rect(x - w + 1, y - h, w, 1)
        } else if (a < 0.35) p.ink(r[2], 'soil').rect(x, y, 2 + d * 3, 1)
      } else {
        const group = noise(X / 24, Y / 17, seed + 101)
        if (a > 0.07 + group * group * 0.89) continue
        if (b === 'salt') {
          if (group < 0.57) continue
          const edges = (group > 0.81 && d < 0.63) || t.river < 12
          const r = edges ? [0x932644, 0xd2433a, 0xff8554] : [0x615639, 0xafa04b, 0xffda6e]
          const len = round((3 + s * (edges ? 7 : 13)) * min(1, t.river / 15 + 0.41))
          for (let k = -1; k <= 1; k++) {
            const rise = len * (0.7 + 0.3 * (1 - Math.abs(k)))
            p.ink(r[k > 0 ? 0 : 1], 'grass', 0.3 * k, -0.36).line(x + k, y, x + k * 2 + 2, y - rise, 2)
            p.ink(r[2], 'petal', -0.44, -0.64).line(x + k * 2 + 1, y - rise, x + k * 2 + 2, y - rise - 2)
          }
          continue
        }
        if (b === 'ridge' && group < 0.58) {
          // Bare windward shelves interrupt the bright grass on the heights.
          if (a < 0.12) p.ink(g[3], 'soil', -0.26, -0.56).rect(x, y, 3 + round(4 * s), 1)
          continue
        }
        const c = (0.53 - t.shade) * 2.3 + 3 + 2 * (noise(X / 28, Y / 18, seed + 1) - 0.5)
        p.ink(step(g, c - 1.25), 'grass', 0.3, 0.15, 0.85).oval(x, y, 2 + d * 2, 1)
        for (let k = -1; k <= 1; k++) {
          p.ink(step(g, c + d * 2 + k * 0.56), 'grass', -0.3 + k * 0.46, -s * 0.75)
          p.line(x + k, y, x + 2 * k + 1, y - round(1 + s * 3 - k * 0.55))
        }
        if (group > 0.57 && a < 0.081) {
          const plant = {
            seed: floor(s * 4294967296),
            type: group > 0.72 ? 'flower' : 'fern',
            biome: b,
            size: 0.52 + 0.41 * d,
            wet: t.wet,
          }
          p.ax = x
          p.ay = y
          flora(p, plant)
          p.ax = p.ay = 0
        } else if (group < 0.25 && d < 0.15) {
          p.ink(b === 'grotto' ? 0x4cead8 : 0xffec9e, 'petal', 0, -1, 1, b === 'grotto' ? 0.7 : 0)
          p.rect(x - 1, y - 3, 3, 1)
          p.rect(x, y - 4, 1, 3)
        }
      }
    }
  return p
}
const smoothSalt = (x) => 1.1 - min(1.58, x / 24)

// Floodplain poppies, buttercups and pale blossoms grow in colonies. A
// sheltered verge carries a few stems. Open groves support whole drifts.
const flowers = [
  [0x99213a, 0xff4424, 0xffb74c],
  [0xc77629, 0xffbb32, 0xffef8e],
  [0x85577d, 0xff96a8, 0xffdfb3],
  [0x95848d, 0xffe7c9, 0xffffed],
]
const woodBloom = [0x852958, 0xff7589, 0xffdfb8]
const starBloom = [0x44347a, 0x5a90ee, 0xb4fff3]
const strips = new WeakMap()
function flowering(world, x0, y0, seed) {
  const { grove, shrine, orchard } = world.places
  const stands = [],
    q = {}
  function clearing(x, y, place) {
    return place ? max(0, 1 - ((x - place.x) / 140) ** 2 - ((y - place.y) / 83) ** 2) : 0
  }
  for (let y = y0; y < y0 + TILE; y += 4)
    for (let x = x0; x < x0 + TILE; x += 6) {
      const a = hash2(x, y, seed),
        d = hash2(x, y, seed + 1)
      const X = x + floor(a * 6),
        Y = y + floor(d * 4)
      const open = max(clearing(X, Y, grove), clearing(X, Y, orchard), clearing(X, Y, shrine) * 0.48)
      const group = noise(X / 42, Y / 22, seed + 2)
      const choice = hash2(X, Y, seed + 3)
      if (choice > 0.68 * open + (0.31 * max(0, group - 0.66)) / 0.34) continue
      world.sample(X, Y, q)
      if (world.hart && open > 0) {
        const { start, end, bud } = world.hart
        const t = max(0, min(1, (Y - start.y) / (end.y - start.y)))
        if (
          (Y >= start.y && Y < end.y && Math.abs(X - (start.x + (end.x - start.x) * t)) < 13) ||
          (Math.abs(X - bud.x) < 24 && Math.abs(Y - bud.y) < 15) ||
          (Math.abs(X - end.x) < 24 && Math.abs(Y - end.y) < 13)
        )
          continue
      }
      if (
        q.path < 5 ||
        q.river < 6 ||
        q.chasm < 5 ||
        (q.district === 'salt' && q.influence > 0.5) ||
        q.grotto > 0.22 ||
        (q.ridge > 0.44 && open === 0) ||
        q.shade > 0.7 + open * 0.17
      )
        continue
      const species = noise(X / 48, Y / 27, seed + 5) + 0.17 * (a - 0.5)
      const palette =
        q.district === 'bower' || q.spur === 'watch:1'
          ? woodBloom
          : q.district === 'abyss'
            ? starBloom
            : flowers[species < 0.47 ? 0 : species < 0.62 ? 1 : species < 0.76 ? 2 : 3]
      const h = round(4 + 6 * hash2(X, Y, seed + 6) + open * 2)
      stands.push({
        x: X,
        y: Y,
        h,
        palette,
        lean: round(4 * a - 2),
        side: d < 0.5 ? 1 : -1,
        phase: Y * 0.012 - X * 0.028,
      })
    }
  return stands
}

// Draw once per stem rather than per tile fringe. The margin catches tall
// heads rooted below the canvas and tips swaying across a chunk boundary.
export function bloom(frame, world, X, Y, t = 0, sim) {
  watchful(frame, world, X, Y, t, sim)
  if (world.hart) antlerScar(frame, world.hart, X, Y, t, sim?.hunt?.run.victories.includes('grove'))
  const wood = world.expeditions?.[1]
  if (
    wood &&
    Math.abs(X + frame.w / 2 - wood.x) < frame.w / 2 + 455 &&
    Math.abs(Y + frame.h / 2 - wood.y) < frame.h / 2 + 252
  ) {
    // The grove sheds blossom on the same breeze that bends the stems.
    // Stagger short falls, then let the petals bed into the leaf litter.
    for (let j = -6; j <= 5; j++)
      for (let i = -10; i <= 10; i++) {
        const drift = hash2(i, j, wood.seed)
        if (drift < 0.44) continue
        const u = i * 37 + floor(29 * drift),
          v = j * 31 + floor(25 * hash2(i, j, wood.seed + 7))
        const phase = (t * 0.23 + hash2(i, j, wood.seed + 8)) % 1
        if (phase > 0.8) continue
        const x = wood.x + u - X + round(28 * phase + 5 * Math.sin(9 * phase + drift * 6))
        const y = wood.y + v - Y + round(89 * phase)
        if (x < -4 || y < -4 || x > frame.w + 4 || y > frame.h + 4) continue
        const wing = round(Math.sin(phase * 17 + drift * 6))
        frame
          .ink(phase < 0.66 ? woodBloom[1] : woodBloom[0], 'petal', -0.3, -0.32)
          .line(x - 1, y, x + 1, y + wing)
        if (phase < 0.52 && wing !== 0) frame.ink(woodBloom[2], 'petal', -0.4, -0.66).dot(x + 1, y + wing - 1)
      }
  }
  if (!strips.has(world)) strips.set(world, new Map())
  const cache = strips.get(world),
    seed = hashString('flowers/' + world.seed)
  for (let y = floor((Y - 4) / TILE) * TILE; y < Y + frame.h + 18; y += TILE)
    for (let x = floor((X - 8) / TILE) * TILE; x < X + frame.w + 8; x += TILE) {
      const key = x + ',' + y
      let strip = cache.get(key)
      if (!strip) {
        strip = flowering(world, x, y, seed)
        if (cache.size >= 128) cache.delete(cache.keys().next().value)
        cache.set(key, strip)
      }
      for (const f of strip) {
        const u = f.x - X,
          v = f.y - Y
        if (u < -8 || u > frame.w + 8 || v < 0 || v > frame.h + 18) continue
        const bend = f.lean + round(Math.sin(t * 1.6 + f.phase) * f.h * 0.18)
        const top = v - f.h,
          left = u + bend
        const [base, petal, tip] = f.palette
        frame.ink(0x2f7039, 'grass', 0.23, -0.27, 0.89).line(u, v, left, top)
        frame.ink(0x93ba40, 'leaf', -0.4, -0.6).line(u - 2 * f.side, v - 3, u, v - 2)
        if (f.h < 7) {
          frame.ink(base, 'petal', 0.22, 0.19).rect(left - 1, top, 3, 2)
          frame.ink(petal, 'petal', -0.2, -0.63).rect(left - 1, top - 1, 2, 2)
          continue
        }
        frame.ink(base, 'petal', 0.2, 0.24).oval(left, top + 1, 2, 1)
        frame.ink(petal, 'petal', bend * 0.12, -0.63).rect(left - 1, top - 1, 3, 2)
        frame.rect(left + f.side - 1, top - 1 - (f.h % 2), 2, 2)
        if (f.h > 9) {
          frame.rect(left - 2 * f.side, top - 1, 2, 2)
          frame.ink(0x498b40, 'leaf', 0.27, -0.53).line(u, v - 4, u + 3 * f.side, v - 6)
        }
        frame.ink(tip, 'petal', -0.32, -0.79).rect(left - 1, top, 2, 1)
      }
    }
}
