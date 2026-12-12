// The survey lives in the same projected feet as the game. Compress the
// margins of the sheet to give the three central crossings room to breathe.
import { Brush, colorWord, MAT } from '../brush.js'
import { hashString, makeRng, valueNoise as noise } from '../vendor/rng.js'

export const W = 480,
  H = 288
const { abs, floor, min, max, round, sin, cos } = Math
const size = W * H
const ink = (rgb) => colorWord(rgb, MAT.magic)
const constrain = (n, lo, hi) => max(lo, min(hi, n))

function axis(feet, px) {
  return (v) => {
    let i = 1
    while (v > feet[i] && i < feet.length - 1) i++
    const t = (v - feet[i - 1]) / (feet[i] - feet[i - 1])
    return px[i - 1] + t * (px[i] - px[i - 1])
  }
}

function projection({ left, top, right, bottom }) {
  const horizontal = [left, -1120, -560, 560, 1120, right]
  const vertical = [top, -1220, -950, 500, 900, bottom]
  const across = [11, 35, 114, 366, 445, 468],
    down = [10, 31, 54, 227, 261, 278]
  const east = axis(horizontal, across),
    south = axis(vertical, down)
  const x = axis(across, horizontal),
    y = axis(down, vertical)
  return {
    X: Float32Array.from({ length: W }, (_, i) => constrain(x(i), left, right)),
    Y: Float32Array.from({ length: H }, (_, j) => constrain(y(j), top, bottom)),
    project: (p) => ({ x: round(east(p.x)), y: round(south(p.y)) }),
  }
}

// Keep the bands broad on paper. The blue edge of a spruce is also the
// darkest shore. Preserve the very light inks for the gilding above this.
const meadow = [0x164652, 0x1b5354, 0x266458, 0x367457, 0x558754, 0x769850, 0x9aa851, 0xb9ba65, 0xd0c979]
const high = [0x223858, 0x25435b, 0x2d515e, 0x406360, 0x537561, 0x69886a, 0x8c9d75, 0xa6b780, 0xbec594]
const rust = [0x392b47, 0x5e3c4c, 0x76454a, 0x955749, 0xb16b47, 0xc78550, 0xdba458, 0xe7bd76, 0xedd78e]
const cave = [0x111934, 0x142044, 0x1f2953, 0x263663, 0x294970, 0x336188, 0x5286a2, 0x70a5bd, 0x87c8c8]
const pink = [0x162e47, 0x193e48, 0x1b5052, 0x206258, 0x2d7561, 0x408762, 0x629a67, 0x89b46d, 0xc2d087]
const shell = [0x684953, 0x8f6253, 0xaf7955, 0xc3945b, 0xd7b06c, 0xe3c77a, 0xead78e, 0xeee0a3, 0xf2eab8]
const stars = [0x0d112c, 0x16193e, 0x1e244f, 0x2d305e, 0x404371, 0x50598a, 0x6371a3, 0x848cc6, 0x949ace]
const grass = 1,
  pine = 2,
  copper = 3,
  under = 4,
  salt = 5,
  cedar = 6,
  basalt = 7,
  sky = 8
const sea = 9,
  cloud = 10,
  voids = 11
const ramps = [null, meadow, high, rust, cave, shell, pink, rust, stars]
const region = { salt, bower: cedar, basalt, abyss: sky }

function biome(t, r) {
  if (t.river < 2) return sea
  const kind = region[t.district]
  if (t.chasm < 2) return kind === sky ? voids : cloud
  if (kind && t.influence > 0.26 + r * 0.29) return kind
  if (t.grotto > 0.21 + r * 0.27) return under
  if (t.ridge > 0.16 + r * 0.42) return copper
  return t.height > 0.54 + r * 0.065 ? pine : grass
}

function survey(world, { X, Y }, seed) {
  const elevation = new Float32Array(size),
    shade = new Float32Array(size)
  const land = new Uint8Array(size)
  const distance = new Float32Array(size)
  const t = {}
  // Use a coarser lattice for light and forest cover. Resolve shores and
  // the narrow sky bridges individually or the stepping-stones disappear.
  for (let y = 0; y < H; y += 2)
    for (let x = 0; x < W; x += 2) {
      const i = x + y * W
      world.sample(X[x], Y[y], t)
      elevation[i] = t.height
      shade[i] = t.shade
      const nearer = abs(t.river) < 38 || t.chasm < 35
      for (const k of [0, 1, W, W + 1]) {
        const u = x + (k & 1),
          v = y + (k >= W ? 1 : 0)
        if (k && nearer) world.sample(X[u], Y[v], t)
        const r = noise(u / 9, v / 7, seed)
        land[i + k] = biome(t, r)
        distance[i + k] = min(t.river, t.chasm)
      }
    }
  for (let y = 0; y < H; y++)
    for (let x = 0; x < W; x++) {
      if (!(x & 1) && !(y & 1)) continue
      const o = (y & ~1) * W + (x & ~1),
        i = y * W + x
      const a = x & 1 && x < W - 1 ? 2 : 0,
        b = y & 1 && y < H - 1 ? W * 2 : 0
      elevation[i] = (elevation[o] + elevation[o + a] + elevation[o + b] + elevation[o + a + b]) * 0.25
      shade[i] = (shade[o] + shade[o + a] + shade[o + b] + shade[o + a + b]) * 0.25
    }
  return { elevation, shade, land, distance }
}

function water(depth, ripple) {
  if (depth > -5) return 0x89dbc3
  if (depth > -14) return 0x3fada6
  if (depth > -26) return 0x238c98
  if (depth > -47) return 0x186987
  return ripple > 0.7 ? 0x185e7a : ripple < 0.39 ? 0x173a64 : 0x164c72
}

function ground(p, field, seed) {
  const { land, distance, elevation, shade } = field
  for (let y = 0; y < H; y++)
    for (let x = 0; x < W; x++) {
      const i = x + y * W,
        l = land[i]
      let c
      const ripple = noise(x / 13, y / 3, seed + 2)
      if (l === sea) {
        const depth =
          distance[i] -
          (y > 220
            ? 1.8 *
              max(0, y - 246 + 7 * (ripple - 0.5) + 5 * sin(x * 0.035)) *
              max(0, min(1, -distance[i] / 20))
            : 0)
        c = water(depth, ripple)
      } else if (l === cloud || l === voids) {
        if (y > 3 && land[i - W] !== l) c = 0x292040
        else if (y > 4 && land[i - W * 4] !== l) c = 0x493451
        else if (l === voids) c = 0x0a1030
        else c = ripple > 0.7 ? 0xe7a376 : ripple > 0.37 ? 0xc2736d : 0xb0646b
      } else {
        const facing =
          y > 3 && y < H - 3 && x > 3 && x < W - 3
            ? (elevation[i + W * 2] - elevation[i - W * 2]) * 0.85 + elevation[i + 3] - elevation[i - 3]
            : 0
        const rough = noise(x / 6, y / 4, seed + 1)
        const level = 4.9 - (shade[i] - 0.45) * 4.1 + facing * 13 + (ripple + rough - 1) * 1.26
        const edge = distance[i] < 11
        c = edge ? (l === salt ? 0xe6cd8c : 0x213b42) : ramps[l][constrain(round(level), 1, 8)]
        if (!edge && y < H - 2 && land[i + W * 2] >= sea) c = ramps[l][7]
      }
      p.color[i] = ink(c)
    }
}

// On the printed chart, an entire stand becomes two or three strokes.
// The shoulder of the hill carries the farthest boughs in a cooler ink.
const conifer = [0x193342, 0x214d51, 0x2c6761, 0x577f67, 0x8fa871, 0xb8c779]
const oak = [0x123848, 0x16514d, 0x267052, 0x4e8b50, 0x8db449, 0xc0d766]
const blossom = [0x35273f, 0x66374a, 0x97445c, 0xbd5573, 0xe1818a, 0xf2a68f]
const fir = [0x3d2b40, 0x603643, 0x934641, 0xad5c39, 0xd78442, 0xe9b863]
const fungi = [0x131737, 0x272a57, 0x394380, 0x226f91, 0x4899ae, 0x86cfcc]
const spire = [0x1b1535, 0x35224b, 0x473076, 0x5b55a3, 0x6188c4, 0x83c3d0]
const forestInk = { [copper]: fir, [basalt]: fir, [pine]: conifer, [under]: fungi, [sky]: spire }
const print = (p, c) => p.ink(c, 'magic')
function stand(p, x, y, scale, type, tones, r) {
  const h = scale,
    leaning = r.int(-1, 1)
  const [k, d, a, b, c, l] = tones
  print(p, k).rect(x - 1, y, 3 + (h >> 1), 1)
  if (type === under) {
    print(p, c).line(x, y - 1, x + leaning, y - h + 2, 2)
    print(p, k).oval(x + leaning, y - h + 2, h >> 1, 2)
    print(p, b).oval(x + leaning, y - h + 1, h >> 1, 1)
    print(p, l).rect(x + leaning - (h >> 1) + 1, y - h, h >> 1, 1)
    return
  }
  if (type === sky) {
    print(p, d).poly([
      [x - 1, y],
      [x - 2, y - h + 3],
      [x + leaning, y - h],
      [x + 2, y - h + 3],
      [x + 1, y],
    ])
    print(p, b).line(x - 2, y - h + 3, x + leaning, y - h)
    print(p, c).line(x + leaning, y - h, x + leaning, y - 2)
    return
  }
  print(p, k).line(x, y, x + leaning, y - h + 1)
  if (type === pine || type === copper || type === basalt) {
    for (let i = h - 2; i >= 0; i--) {
      const v = y - h + i,
        u = x + round(leaning * (1 - i / h))
      const w = max(0, floor((i + 0.3) * 0.32 + (i % 3 === 0 ? -0.4 : 0.4)))
      print(p, d).rect(u - w, v, 2 * w + 1, 1)
      print(p, i < 3 ? c : i < h * 0.65 ? b : a).rect(u - w, v, w + 1, 1)
      if (w && i % 3 === 1) print(p, i < 6 ? l : c).dot(u - w, v)
    }
    return
  }
  const radius = round(h * 0.39)
  const v = y - h + radius
  print(p, d).oval(x + leaning, v + 1, radius, radius - 1)
  print(p, a).oval(x + leaning - 1, v, radius - 1, radius - 1)
  print(p, b).oval(x + leaning - 1, v - 1, radius - 1, radius - 2)
  print(p, c).rect(x + leaning - radius + 1, v - radius + 1, radius, 1)
  if (h >= 7) {
    const u = x - 1,
      f = y - 3
    print(p, d).oval(u + 3, f, 2, 1)
    print(p, a).rect(u + 1, f - 1, 3, 1)
    print(p, c).rect(u + 1, f - 2, 2, 1)
    print(p, k).rect(u - radius, f + 1, 3, 1)
    print(p, a).rect(u - radius, f, 4, 1)
    print(p, b).rect(u - radius, f - 1, 4, 1)
    print(p, c).rect(u - radius + 1, f - 2, 2, 1)
    if (r.chance(0.47)) print(p, l).rect(u + leaning, v - radius, 2, 1)
  }
}

const rock = [0x273953, 0x334d61, 0x466171, 0x5f7a81, 0x84948c, 0xabb59f, 0xd4d5b6, 0xefe7c4]
const ochre = [0x442d46, 0x5e3949, 0x82474a, 0xac6049, 0xd2814c, 0xe8a960, 0xf0c783, 0xf0db9a]
// Broken ridgelines instead of repeated mountain glyphs. Each layer leaves
// part of the one behind showing, like a handful of cuts into a woodblock.
function summit(p, x, y, h, tones, r) {
  const left = round(h * r.range(0.75, 1.26)),
    right = round(h * r.range(0.7, 1.22))
  const peak = r.int(-3, 3),
    lean = r.range(-0.37, 0.37),
    snow = r.range(0.15, 0.34)
  const [k, d, a, b, c, l, f, z] = tones
  const shoulder = r.int(2, 5)
  for (let j = 0; j <= h; j++) {
    const t = j / h
    const ridge = x + round(peak + lean * j + sin(t * 9) * 1.3)
    const v = y - h + j
    const u = x + round(peak * (1 - t) - left * t + sin(t * 12) * 1.35)
    const w = x + round(peak * (1 - t) + right * t - sin(t * 11) * 0.96)
    const flank = max(u, min(w, ridge))
    const lower = t > 0.65
    const edge = round((flank - u) * 0.58)
    print(p, d).rect(u, v, w - u + 1, 1)
    print(p, lower ? b : c).rect(u, v, flank - u + 1, 1)
    if (t > 0.18) print(p, b).rect(u + edge, v, max(1, floor((flank - u) * (t - 0.15) * 0.4)), 1)
    if (t > 0.32 && j % shoulder < 1) print(p, a).rect(flank + 1, v, round((w - flank) * 0.56), 1)
    if (t < 0.89) print(p, k).dot(w, v)
    if (t < 0.6) print(p, l).rect(u, v, min(2, flank - u + 1), 1)
    if (t < snow) {
      print(p, z).rect(u, v, flank - u + 1, 1)
      print(p, b).rect(flank + 1, v, w - flank - 1, 1)
    } else if (t < snow + 0.22) {
      print(p, f).rect(u, v, round((snow + 0.22 - t) * h), 1)
      print(p, f).dot(flank, v)
    }
    if (j > h - 2) {
      for (let i = 0; i < 4; i++) {
        const a = r.int(u, w)
        print(p, r.pick([d, b, c])).rect(a, v, r.int(2, 5), 1)
      }
    }
  }
}

function engrave(p, field, seed, roads) {
  const { land, elevation, shade, distance } = field
  const r = makeRng(seed + 21),
    art = []
  // A few parallel strokes follow the current. Keep the meadows calm.
  for (let j = 0; j < 3200; j++) {
    const x = r.int(0, W - 1),
      y = r.int(1, H - 1),
      i = y * W + x,
      type = land[i]
    if (type === sea) {
      if (noise(x / 25, y / 10, seed + 44) < 0.47) continue
      const color = distance[i] > -24 && y < 245 ? 0x87d7c1 : r.pick([0x297893, 0x42a6a8, 0x20547c])
      print(p, color).rect(x - 1, y, r.int(1, 5), 1)
      if (r.chance(0.27)) print(p, 0x87cfbf).rect(x + 1, y + 1, 2, 1)
    } else if (type === cloud || type === voids) {
      if (type === cloud) print(p, 0xf7c387).rect(x - 3, y, r.int(2, 11), 1)
      else if (r.chance(0.36)) print(p, 0xb1adec).dot(x, y)
    } else if (distance[i] > 18 && r.chance(0.59)) {
      const ramp = ramps[type]
      const dark = r.chance(0.4)
      print(p, ramp[dark ? 3 : 6]).rect(x, y, r.int(1, 4), 1)
      if (r.chance(0.29)) print(p, ramp[dark ? 2 : 7]).rect(x + 2, y - 1, 2, 1)
    }
  }
  for (let y = 9; y < 160; y += 7)
    for (let x = 0; x < W; x += 11) {
      const u = x + r.int(-4, 4),
        v = y + r.int(-3, 3),
        i = u + v * W
      const t = land[i],
        high = t === pine || t === copper
      if (roads[i] < 13 || !high || distance[i] < 59 || elevation[i] < 0.617) continue
      const grade = (elevation[i] - 0.6) * 3.65
      if (!r.chance(0.12 + 0.42 * grade)) continue
      art.push([v, () => summit(p, u, v, round(6 + grade * r.int(9, 18)), t === pine ? rock : ochre, r)])
    }
  for (let y = 5; y < H + 3; y += 4)
    for (let x = 0; x < W; x += 5) {
      const u = x + r.int(-2, 2),
        v = y + r.int(-2, 2),
        i = u + v * W
      if (i < 0 || i >= size) continue
      const t = land[i]
      if (roads[i] < 5 || t >= sea || t === salt || distance[i] < 17) continue
      const cover = shade[i] * 0.86 + noise(u / 14, v / 9, seed + 12) * 0.4
      const thin = t === copper || t === basalt || t === under || t === sky
      if (cover < (thin ? 0.81 : 0.65) || r.chance(thin ? 0.41 : 0.22)) continue
      const tones = forestInk[t] || (t === cedar && noise(u / 32, v / 16, seed + 13) > 0.42 ? blossom : oak)
      const h = r.int(4, 8) + (t === pine || t === copper ? 2 : 0) + (t === cedar ? 1 : 0)
      art.push([v, () => stand(p, u, v, h, t, tones, r)])
    }
  art.sort((a, b) => a[0] - b[0])
  for (const [, paint] of art) paint()
}

// Leave breathing room around public roads in the cloud engraving. Derive
// distance from the actual public centerlines, never the unmarked spurs.
function approaches(world, project) {
  const wash = new Brush(W, H)
  wash.ink(1, 'magic')
  for (const trail of world.trails) {
    if (trail.hidden) continue
    let last
    for (const pt of trail.points) {
      const next = project(pt)
      if (last) wash.line(last.x, last.y, next.x, next.y)
      last = next
    }
  }
  const d = new Uint16Array(size)
  d.fill(240)
  for (let i = 0; i < size; i++) {
    if (wash.color[i]) d[i] = 0
    else if (i > W) d[i] = min(d[i], d[i - W] + 3, d[i - 1] + 3, d[i - W - 1] + 4, d[i - W + 1] + 4)
  }
  for (let i = size - W - 2; i >= 0; i--)
    d[i] = min(d[i], d[i + 1] + 3, d[i + W] + 3, d[i + W + 1] + 4, d[i + W - 1] + 4)
  for (let i = 0; i < size; i++) d[i] = round(d[i] / 3)
  return d
}

// In the blank paper, a sea of cloud scrolls. Work in whole clusters along
// a wind line. Darker trails make the bright edge read as the top of a curl.
function vapour(p, x, y, r, wind) {
  const u = wind * r
  const night = 0x161c3c,
    dim = 0x232d51,
    dusk = 0x344063,
    light = 0x525a77
  for (const [scale, tone] of [
    [1, dusk],
    [0.9, dim],
    [0.65, night],
  ]) {
    print(p, tone).oval(x, y, r * scale, r * 0.74 * scale)
    p.oval(x - u * 0.9, y + 0.18 * r, r * 0.73 * scale, r * 0.46 * scale)
    p.oval(x + u * 0.9, y + 0.28 * r, r * 0.54 * scale, r * 0.35 * scale)
  }
  for (let j = 0; j < 9 * r; j++) {
    const f = j / (9 * r),
      angle = f * 8.4 + 2.6,
      a = 1 - f * 0.93
    const dx = u * a * cos(angle),
      dy = r * a * sin(angle) * 0.74
    print(p, f < 0.16 ? dusk : f < 0.62 ? light : dusk).dot(x + dx, y + dy)
  }
  print(p, dim).line(x - u * 2.7, y + 0.72 * r, x + u * 1.85, y + 0.72 * r)
  print(p, dusk).line(x - u * 1.69, y + 0.91 * r, x + u * 0.55, y + 0.91 * r)
  print(p, light).line(x - u * 0.13, y + 0.91 * r, x + u * 0.38, y + 0.91 * r)
  print(p, dusk).line(x - u * 2.2, y + 0.5 * r, x - u * 0.7, y + 0.5 * r)
  print(p, dim).line(x + u * 1.15, y + 0.36 * r, x + u * 2.3, y + 0.36 * r)
}
function heaven(p, mask, seed) {
  const r = makeRng(seed + 91)
  const sky = 0x525476,
    ring = 0x35365a,
    star = 0xada798
  // An interrupted celestial meridian follows the whole sheet under
  // the paint. Only the pieces in the four uncharted margins remain.
  for (const [ax, ay, rx, ry] of [
    [237, 146, 194, 130],
    [237, 146, 187, 126],
    [246, 142, 248, 106],
  ]) {
    for (let i = 0; i < 1500; i++) {
      const a = (i * Math.PI) / 750
      const x = round(ax + rx * cos(a)),
        y = round(ay + ry * sin(a))
      if (!mask[x + y * W]) continue
      if (i % 30 !== 0) print(p, i % 15 ? ring : sky).dot(x, y)
      else if (i % 120 === 0) {
        print(p, sky).oval(x, y, 2, 2)
        print(p, star).rect(x - 1, y, 3, 1)
        print(p, star).rect(x, y - 1, 1, 3)
      } else print(p, sky).rect(x, y, 1, 2)
    }
  }
  for (let j = 0; j < 7; j++) {
    let x = r.int(-17, 20)
    while (x < W + 15) {
      const y = r.int(-9, 9) + j * 45 + 10
      if (mask[x + y * W]) {
        const d = r.chance(0.5) ? 1 : -1,
          radius = r.int(6, 14)
        vapour(p, x, y, radius, d)
        if (r.chance(0.82)) vapour(p, x + d * radius * 1.3, y + radius * 0.45, round(radius * 0.57), d)
      }
      x += r.int(53, 89)
    }
  }
}

// A midnight layer of the manuscript conceals four districts. The weather
// bends around known roads. No gap betrays a secret trail or its endpoint.
function haze(world, p, { X, Y, project }, seed, approaches) {
  const mask = new Uint8Array(size)
  const [strand, grove, step, well] = world.expeditions
  const coast = project(strand)
  const low = world.places.ford.y
  const sky = [
    0x82989c, 0x68798e, 0x475f7b, 0x354669, 0x303859, 0x263452, 0x1f2a4d, 0x1a2344, 0x161d3a, 0x111733,
  ]
  const stars = makeRng(seed + 28)
  for (let y = 0; y < H; y++)
    for (let x = 0; x < W; x++) {
      const i = y * W + x,
        u = X[x],
        v = Y[y]
      const r = noise(x / 46, y / 21, seed + 9),
        k = noise(x / 22, y / 10, seed + 10)
      const wisps = noise(x / 12, y / 4, seed + 11)
      const warp = (r - 0.5) * 25 + (k - 0.5) * 9 + (wisps - 0.5) * 2
      let body = (v - low - 124) / 8 + 8 * sin(x / 49),
        layer = 1
      for (const place of [grove, step, well]) {
        const h = abs(place.y - v) / 345
        const boundary = max(abs(place.x) - 462, 374)
        const d = (1.12 - h * h) * 53 - 54 * max(0, 1 - (u * place.dir - boundary) / 530) ** 2
        if (d > body) {
          body = d
          layer = place === well ? 8 : place === grove ? 2 : 4
        }
      }
      // On the shortest coast the breakers can reach the shrine. Even
      // then leave the salt flats underneath one continuous cloud bank.
      const tidal = 18 - (x - coast.x) ** 2 / 120 + (y - coast.y) * 1.1
      const reach = max(layer === 1 ? tidal : -1, min(body + warp, approaches[i] * 2.2 - 35 + warp * 0.8))
      if (reach < 0) continue
      mask[i] = layer
      const bank = reach * 0.24 + (k - 0.5) * 2 + (wisps - 0.5) * 2
      let band = round(bank)
      if (band > 7) band = round(7.7 + (r + k + wisps - 1.5) * 2)
      p.color[i] = ink(sky[constrain(band, 0, 9)])
    }
  for (let i = 0; i < 450; i++) {
    const x = stars.int(1, W - 2),
      y = stars.int(1, H - 2),
      index = x + y * W
    if (!mask[index]) continue
    if (stars.chance(0.1)) {
      print(p, 0x70829a).rect(x - 1, y, 3, 1)
      print(p, 0x8490a0).rect(x, y - 1, 1, 3)
      print(p, 0xb1ac99).dot(x, y)
    } else print(p, stars.pick([0x697a9a, 0x636d90, 0x87698c, 0x464d70])).dot(x, y)
  }
  heaven(p, mask, seed)
  return mask
}

export function surveyValley(world) {
  const seed = hashString('survey/' + world.seed)
  const p = new Brush(W, H),
    veil = new Brush(W, H)
  const coords = projection(world.bounds)
  const field = survey(world, coords, seed)
  ground(p, field, seed)
  const roads = approaches(world, coords.project)
  engrave(p, field, seed, roads)
  const { project } = coords
  for (const waterfall of world.cascades) {
    const { x, y } = project(waterfall),
      u = project({ x: waterfall.x + waterfall.width * 0.46, y: waterfall.y }).x
    const r = makeRng(waterfall.seed)
    for (let i = 2 * x - u; i <= u; i++) {
      const h = r.int(2, 4)
      print(p, 0x14486b).rect(i, y - 1, 1, h)
      print(p, r.pick([0x5dbfca, 0x47b1b6, 0x87d6d0])).rect(i, y, 1, h - 1)
      if (r.chance(0.86)) print(p, 0xb4e4cf).dot(i, y - 1)
      print(p, 0x8ed5c0).dot(i, y + h)
    }
  }
  const mask = haze(world, veil, coords, seed, roads)
  return { ground: p.color, veil: veil.color, mask, project }
}
// The lettering on a map this small is really in the buildings and trees.
// The world gives us the survivor list, including the missing ribs, leaning
// elders and tall pieces of basalt. Never plant a second, fictitious town.
function elder(p, x, y, o, r) {
  const high = o.species === 'stilt'
  const h = round(o.size * (high ? 21 : 8))
  const crowns = high
    ? [0x381d37, 0x63243f, 0xb93d5c, 0xd75271, 0xf58387, 0xffc590]
    : [0x112f40, 0x114447, 0x146052, 0x248060, 0x72b658, 0xd6db71]
  const lean = o.lean || r.pick([-1, 1])
  const U = x + lean * 3,
    V = y - h + 4
  const dark = 0x241b33,
    bark = high ? 0x482541 : 0x442e3c,
    lit = high ? 0x994758 : 0x885439
  for (const d of [-1, 1]) {
    const end = x + d * (high ? 9 : 7)
    print(p, dark).line(x, y - 6, end - d * 3, y - 4, 3)
    p.line(end - d * 3, y - 4, end, y, 2)
    print(p, lit).line(x, y - 6, end - d * 3, y - 5)
    p.line(end - d * 3, y - 5, end, y)
  }
  print(p, dark).line(x, y - 1, U, V, 5)
  print(p, bark).line(x - 1, y - 2, U - 1, V, 3)
  print(p, lit).line(x - 2, y - 4, U - 2, V)
  for (const d of [1, -1]) {
    const h = high ? -2 * d : d
    print(p, dark).line(x, y - 8, U + 8 * d, V + h, 3)
    print(p, lit).line(x - 1, y - 9, U + 8 * d, V + h - 1)
    if (high) print(p, blossom[2]).rect(U + 8 * d, V + h, 1, r.int(5, 10))
  }
  for (const [u, v, width] of [
    [-6, 1, 5],
    [6, -1, 6],
    [0, -4, 6],
    [-1, -1, 5],
    [-10, 3, 4],
    [8, 3, 4],
    [3, -4, 4],
  ]) {
    const x = U + u * lean,
      y = V + v + r.int(-1, 1)
    print(p, crowns[0]).oval(x, y + 1, width, 3)
    print(p, crowns[1]).oval(x, y, width, 3)
    print(p, crowns[2]).oval(x - 1, y - 1, width - 1, 2)
    print(p, crowns[3]).oval(x - 2, y - 2, width - 2, 2)
    print(p, crowns[4]).rect(x - 3, y - 3, 3, 1)
    if (r.chance(0.7)) print(p, crowns[5]).rect(x - 1, y - 4, 2, 1)
  }
  print(p, 0x71323b).line(x + 1, y - 6, x + 4, y - 3, 2)
  print(p, 0xd2644b).rect(x - 1, y - 7, 4, 1)
  print(p, 0xf6c473).rect(x - 1, y - 7, 1, 2)
}
function relic(p, x, y, o, r) {
  const h = round(o.height * 0.15)
  if (o.formation === 'rib') {
    const d = o.dir
    const reach = o.fracture ? 0.54 : 1.02
    for (let j = 0; j < h; j++) {
      const t = j / h,
        u = x + round(d * h * reach * t * (t - 0.47))
      print(p, 0x463144).rect(u - 1, y - j, 3, 1)
      print(p, 0xb19072).rect(u - 1, y - j, 2, 1)
      print(p, 0xefd492).dot(u - 1, y - j)
    }
    if (o.submerged) print(p, 0xa2d8c9).rect(x - 2, y + 1, 6, 1)
    return
  }
  if (o.formation === 'skull') {
    const d = o.dir
    print(p, 0x453347).oval(x, y - 5, 6, 5)
    print(p, 0xbda071).oval(x, y - 6, 5, 4)
    print(p, 0xead89a).rect(x - 4, y - 9, 7, 2)
    print(p, 0x302639).oval(x - d, y - 6, 3, 2)
    print(p, 0x7a5350).line(x, y - 3, x + d * 10, y - 1, 4)
    print(p, 0xe2c38c).line(x, y - 4, x + d * 10, y - 2, 2)
    for (let i = 0; i < 4; i++) print(p, 0xedd9a5).dot(x + d * (i * 2 + 2), y - 1)
    return
  }
  if (o.formation === 'basalt') {
    const width = round(o.width * 0.081)
    for (let i = -width; i <= width; i += 3) {
      const end = y - h + abs(i >> 1) + r.int(-1, 1)
      print(p, 0x2f233b).rect(x + i, end, 3, y - end)
      print(p, 0x6a3646).rect(x + i, end, 2, y - end - 2)
      print(p, 0x975149).rect(x + i, end, 1, y - end - 4)
      print(p, 0xd77e43).rect(x + i, end - 1, 3, 3)
      print(p, 0xeebd68).rect(x + i, end - 2, 3, 1)
    }
    if (o.falls) {
      print(p, 0x298ca0).rect(x + 2, y - h + 1, 3, h + 5)
      print(p, 0x9ce8dd).rect(x + 2, y - h, 1, h + 4)
      print(p, 0xf6dab1).rect(x, y + 4, 6, 1)
    }
    return
  }
  if (o.formation === 'crystal') {
    for (const d of [-1, 1]) {
      const u = x + d * 2
      print(p, d < 0 ? 0x4164a7 : 0x382d73).poly([
        [x, y - h - 1],
        [u, y - h + 4],
        [u, y],
        [x, y + 3],
      ])
      print(p, d < 0 ? 0x8fb6de : 0x715ba4).line(x, y - h - 1, u, y - h + 4)
    }
    print(p, 0x9cd0de).line(x, y - h + 2, x, y - 2)
  }
}

export function miniatures(p, world, project, known, sites) {
  crown(
    p,
    world,
    sites.find((m) => m.key === 'citadel'),
  )
  const found = new Set(world.expeditions.filter((_, i) => known & (1 << i)).map((e) => e.kind))
  for (const o of world.landmarks) {
    const { x, y } = project(o)
    const r = makeRng(o.seed)
    if (o.formation) {
      if (found.has(o.id.split(':')[0])) relic(p, x, y, o, r)
    } else if (o.ancient) {
      if (o.species !== 'stilt' || found.has('bower')) elder(p, x, y, o, r)
    } else if (o.type === 'house') {
      print(p, 0x32273a).rect(x - 3, y - 4, 7, 5)
      print(p, 0xbf9664).rect(x - 2, y - 4, 5, 4)
      print(p, 0x834443).rect(x - 3, y - 5, 7, 2)
      print(p, 0xd07a44).rect(x - 2, y - 6, 5, 1)
      print(p, 0xe4ac5d).rect(x - 1, y - 7, 3, 1)
      print(p, 0x32273a).rect(x, y - 2, 1, 2)
    }
  }
}
// A ringed dome with two falling ribbons of water, the same silhouette
// you can see from the hatchling's ledge. The three lamp niches survive a
// missing wing. They light in the order of the returns, whichever came first.
function crown(p, world, at) {
  const { x, y } = at
  const shadow = 0x211d38,
    gilt = 0xd4a466
  for (const side of [-1, 1]) {
    for (const [d, h, w] of [
      [18, 6, 2],
      [14, 11, 3],
      [9, 14, 2],
    ]) {
      const rise = world.era.cause === 'landslide' && side < 0 && d === 14 ? 6 : h
      const u = x + side * d,
        v = y - rise
      print(p, shadow).rect(u - w, v - 1, w * 2 + 1, rise + 6)
      print(p, 0x746275).rect(u - w + 1, v, w * 2 - 1, rise + 3)
      print(p, 0xba9e8c).rect(u - w + 1, v + 1, w - 1, rise)
      print(p, 0x533043).poly([
        [u - w - 1, v],
        [u, v - w - 4],
        [u + w + 1, v + 1],
      ])
      print(p, gilt).line(u - w, v - 1, u, v - w - 4)
      print(p, 0xeece88).dot(u, v - w - 4)
      print(p, shadow).rect(u, v + 3, 1, 3)
      print(p, gilt).dot(u, v + 2)
    }
    const u = x + side * 14
    print(p, 0x2c5669).rect(u - 1, y + 2, 3, 10)
    print(p, 0x75c7c9).rect(u - 1, y + 2, 1, 8)
    print(p, 0xa2dcda).rect(u - 1, y + 2, 1, 3)
  }
  print(p, shadow).oval(x, y - 11, 7, 6)
  print(p, 0xb08363).oval(x, y - 11, 6, 5)
  print(p, gilt).oval(x - 2, y - 12, 3, 4)
  print(p, 0xf1d38c).rect(x - 3, y - 16, 3, 2)
  print(p, shadow).rect(x - 1, y - 21, 3, 6)
  print(p, gilt).rect(x, y - 21, 1, 5)
  print(p, 0xf9dc9a).rect(x - 1, y - 20, 3, 1)
}
