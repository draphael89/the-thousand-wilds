import { makeRng } from './vendor/rng.js'

// Clustered fans and moss drapes adapt the supplied Missing Hour study.
// Old leaves occupy the interior of each spray. New growth takes the end
// of the shoot. The normal of the spray and the folds in it carry the light.
const jade = [0x0d2638, 0x103948, 0x105052, 0x106b61, 0x178775, 0x25a77a, 0x60bf66, 0x9bd957, 0xd8e850]
const ginkgo = [0x17313c, 0x17483e, 0x20583e, 0x377641, 0x659244, 0x9ab940, 0xbbd849, 0xe5e85b, 0xfff891]
const sea = [0x0c2637, 0x103949, 0x0e4c56, 0x106169, 0x0a7b78, 0x16968a, 0x39b697, 0x79d891, 0xd1eb85]
const larch = [0x382036, 0x5c2739, 0x89383d, 0xab4639, 0xcf5930, 0xeb782f, 0xf79839, 0xffbd45, 0xffde71]
const grotto = [0x101732, 0x172148, 0x222e66, 0x294785, 0x26659a, 0x2286b0, 0x22b1c6, 0x49e5da, 0xaffff1]
const heartwood = [0x171c2c, 0x352335, 0x512e31, 0x734234, 0x9c6141, 0xc58950]
const patina = [0x11202d, 0x1d3038, 0x294448, 0x39605b, 0x508775, 0x77ac85]
const moss = [0x17443c, 0x34703d, 0x74a534, 0xb5da38, 0xe3ed61]
const { cos, sin, PI, abs, round, min, max } = Math
const at = (ramp, i) => ramp[max(0, min(ramp.length - 1, round(i)))]
const mix = (a, b, t) => a + (b - a) * t

// Bark alone can contribute over a thousand narrow facets per tree.
// Their two sides bound a single span, so avoid a sort for every row.
function facet(p, points) {
  let top = Infinity,
    bottom = -Infinity
  for (const v of points) {
    top = min(top, v[1])
    bottom = max(bottom, v[1])
  }
  for (let y = Math.ceil(top); y < bottom; y++) {
    let l = Infinity,
      h = -Infinity,
      a = points[3]
    for (const b of points) {
      if (a[1] > y !== b[1] > y) {
        const x = round(a[0] + ((b[0] - a[0]) * (y - a[1])) / (b[1] - a[1]))
        l = min(l, x)
        h = max(h, x)
      }
      a = b
    }
    if (l === h) p.dot(l, y)
    else if (h > l) p.rect(l, y, h - l + 1, 1)
  }
}

// Sweep a series of fluted bands along a cubic spine. Grain, furrows and
// epiphytes follow the taper through the elbow, including horizontal roots.
function limb(p, r, points, R, end, wet = 0, ramp = heartwood) {
  const [x0, y0, x1, y1, x2, y2, x3, y3] = points
  const segments = max(5, round((abs(x3 - x0) + abs(y3 - y0)) * 0.3))
  const bands = R > 17 ? 19 : R >= 6 ? 11 : R >= 3 ? 6 : 3
  let prev
  const ridges = Array.from({ length: bands }, (_, i) => (i % 3 === 1 ? -1 : r.int(0, 1)))
  const phase = r() * 6
  for (let j = 0; j <= segments; j++) {
    const t = j / segments,
      u = 1 - t
    const x = u * u * u * x0 + 3 * u * u * t * x1 + 3 * u * t * t * x2 + t * t * t * x3
    const y = u * u * u * y0 + 3 * u * u * t * y1 + 3 * u * t * t * y2 + t * t * t * y3
    const dx = u * u * (x1 - x0) + 2 * t * u * (x2 - x1) + t * t * (x3 - x2)
    const dy = u * u * (y1 - y0) + 2 * t * u * (y2 - y1) + t * t * (y3 - y2)
    const radius = mix(R, end, t) * (1 + 0.08 * sin(14 * t + phase))
    const scale = radius / (Math.hypot(dx, dy) || 1)
    const row = []
    for (let i = 0; i <= bands; i++) {
      const k = (i / bands) * 2 - 1
      const v = k + (1 - k * k) * (0.13 * sin(t * 7 + phase) + 0.055 * sin(t * 15 + phase + i))
      row.push([x + v * dy * scale, y - v * dx * scale])
      if (!prev || !i) continue
      const n = k - 1 / bands,
        side = abs(n)
      const damp = wet > 0 && (n > 0.36 || sin(phase + n * 1.5 + t * 4) > 0.72 - wet * 0.56)
      const col = damp && ramp === heartwood ? patina : ramp
      const level = 3.35 - 2 * side + ridges[i - 1] * 0.8 + 0.45 * cos(phase + i + t * 8)
      const turn = ((n + 0.13 * ridges[i - 1]) * scale) / radius
      p.ink(at(col, level), 'bark', dy * turn, -dx * turn, 0.98 - 0.2 * side)
      facet(p, [prev[i - 1], prev[i], row[i], row[i - 1]])
    }
    prev = row
  }
}

// Short tapered sprays stand in for several leaves at this pixel density.
// A blade bends down as it grows out from its attachment.
function leaf(p, x, y, dx, dy, w) {
  const vertical = abs(dy) >= abs(dx),
    n = max(1, round(max(abs(dx), abs(dy))))
  for (let i = 0; i <= n; i++) {
    const t = i / n,
      breadth = max(1, round(w * 6 * t * (1 - t)))
    const a = x + t * dx,
      b = y + dy * t - t * (1 - t) * abs(dx) * 0.48
    if (breadth === 1) p.dot(a, b)
    else if (vertical) p.rect(a - breadth * 0.5, b, breadth, 1)
    else p.rect(a, b - breadth * 0.5, 1, breadth)
  }
}

// Layer a skirt, body and growing tips of leaf fans around a common centre.
// Curved rows break the silhouette at the lobe, fan and leaf scales.
function crown(p, r, x, y, w, h, ramp, growth = 0, needle = false) {
  const rows = max(2, round(h * 0.21)),
    tilt = r.signed() * 0.23
  p.ink(ramp[0], 'leaf', 0, 0.55, 0.8)
  p.oval(x, y, w * 0.84, h * 0.81)
  for (let row = 0; row <= rows; row++) {
    const t = row / rows,
      v = 0.67 - 1.45 * t
    const reach = w * Math.sqrt(1 - v * v)
    const count = max(3, round(reach * 0.23))
    for (let j = 0; j < count; j++) {
      const u = (2 * (j + 0.5 + r.signed() * 0.2)) / count - 1
      const dx = u * reach
      const cx = x + dx,
        cy = y + v * h + h * (0.23 * u * u + tilt * u + r.signed() * 0.09)
      const size = (reach / count) * r.range(1.15, 1.66)
      const nx = 0.48 * u + r.signed() * 0.175,
        ny = v * 0.82 - 0.05
      const rank = t * 3.7 + r.range(-0.45, 0.54) + growth - 0.28 * u
      const length = needle ? size * 1.55 : size * 1.2
      const ao = 0.78 + t * 0.22
      if (row === 0)
        p.ink(ramp[0], 'leaf', nx, 0.52, 0.78).oval(x + dx * 0.69, y + (cy - y) * 0.69, size, size)
      p.ink(at(ramp, rank), 'leaf', nx, ny, ao)
      p.oval(cx, cy, size, size * (needle ? 0.44 : 0.7))
      const tips = needle ? 6 : 5
      for (let i = 0; i < tips; i++) {
        const a = mix(-1.22, 1.22, i / (tips - 1)) + u * 0.65 + r.signed() * 0.16
        const len = length * r.range(0.78, 1.22)
        const vx = sin(a) * len,
          vy = cos(a) * len * (needle ? 0.46 : 0.74)
        const change = i === 1 ? 0.97 : i === 2 ? 0.56 : i === 4 ? -0.33 : 0
        p.ink(at(ramp, rank + change), 'leaf', nx + 0.16 * sin(a), ny + 0.09 * cos(a), ao)
        leaf(p, cx, cy - 0.6, vx, vy, size * (needle ? 0.27 : 0.46))
      }
      if (r() < 0.25 + t * 0.5) {
        const shoots = r.int(2, 3),
          newGrowth = rank + r.range(0.73, 1.88)
        for (let i = 0; i < shoots; i++) {
          const dir = mix(-1, 1, i / (shoots - 1))
          const sx = dir * size * 0.74
          p.ink(at(ramp, newGrowth - 0.43 * dir), 'leaf', nx + 0.12 * dir, ny - 0.18, ao)
          const run = sx + u * 1.3,
            drop = r.range(0.45, 1) * size * 0.72
          leaf(p, cx + sx * 0.53, cy - size * 0.36, run, drop, size * (needle ? 0.235 : 0.33))
          if (i === 0 && t > 0.43 && abs(u) < 0.83) {
            p.ink(at(ramp, newGrowth + 0.75), 'leaf', nx - 0.25, ny - 0.25, ao)
            leaf(p, cx + sx * 0.53, cy - size * 0.36 - 1, run * 0.63, -1.05, 1.17)
          }
        }
      }
    }
  }
}

// The same branch carries a dark skein, then a few trailing tips.
// Each skein tapers to its own length. Glowing gills use another rhythm.
function drapeMoss(p, r, x, y, length, ramp) {
  if (length < 3) return
  const bias = r.range(-0.08, 0.08),
    phase = r() * 4,
    shorten = r.range(0.43, 0.81)
  const hide = r() < 0.45
  for (let i = -1; i <= 1; i++) {
    if (i === 1 && hide) continue
    const h = round(length * (i === 0 ? 1 : i === -1 ? shorten : r.range(0.26, 0.73)))
    const tone = i === -1 ? r.int(3, 4) : r.int(1, 3)
    for (let j = 0; j < h; j++) {
      const t = j / h,
        dx = round(i * 2 + bias * j + sin(t * 5 + phase) * (1.8 - t))
      const c = t > 0.29 ? tone + 1 : tone
      p.ink(at(ramp, c), 'leaf', 0.21 * i, 0.18 - t * 0.52, 0.8)
      p.rect(x + dx, y + j, t > 0.82 ? 1 : 2, 1)
      if ((j + 2 * i) % 5 === 0) {
        p.ink(at(ramp, c + 1), 'leaf', 0.27 * i, -0.36, 0.87)
        leaf(p, x + dx, y + j, i * 1.5 - 1, 2.9, 1.5)
      }
    }
  }
}

function luminousThread(p, r, x, y, length) {
  const dir = r.pick([-1, 1])
  for (let j = 0; j < length; j++) {
    const dx = dir * round(1.4 * sin(j * 0.22))
    p.ink(grotto[2], 'leaf')
    p.dot(x + dx, y + j)
    if (j % 4 === 0 || j >= length - 1) {
      const s = j % 8 ? 1 : -1
      p.ink(grotto[7], 'glow', s * 0.3, -0.5, 1, 0.48)
      leaf(p, x + dx, y + j, 0, 3.4, 1)
    }
  }
}

// The roots take off on the actual trunk centreline. The secondary
// forks spread further into alluvial soil close to water.
function roots(p, r, s, wet, spine, ramp) {
  const [x0, y0, x1, y1, x2, y2, x3, y3] = spine
  const reach = s * (20 + 10 * wet)
  for (let i = 0; i < 6; i++) {
    const sign = i % 2 ? -1 : 1,
      fraction = 1 - i * 0.139
    const t = (s * r.range(10, 21)) / abs(y3),
      u = 1 - t
    const start = u * u * u * x0 + 3 * u * u * t * x1 + 3 * u * t * t * x2 + t * t * t * x3
    const rise = u * u * u * y0 + 3 * u * u * t * y1 + 3 * u * t * t * y2 + t * t * t * y3
    const x = sign * reach * fraction * r.range(0.85, 1.2),
      y = s * (i * 1.6 + r.signed() * 2)
    const elbow = x * r.range(0.47, 0.91)
    limb(p, r, [start, rise, start, -s * 4, elbow, -s * 12, x, y], s * (6.2 - i * 0.52), 0.54, wet, ramp)
    const tip = mix(x, elbow, 0.3)
    limb(
      p,
      r,
      [tip, y * 0.64 - 2, tip, y + 2, x + sign * 3, y - 3, x + sign * r.int(5, 11), y + 2],
      s * 1.5,
      0.35,
      wet,
      ramp
    )
    if (wet > 0.19 && r() < 0.35 + wet) {
      const spread = r.range(0.15, 0.5)
      for (let j = 0; j < 7; j++) {
        const f = spread + 0.071 * j,
          g = 1 - f
        const sx = start * g * g * (1 + 2 * f) + 3 * g * f * f * elbow + f * f * f * x + r.signed()
        const sy = g * g * g * rise - 3 * g * f * s * (4 * g + 12 * f) + f * f * f * y + r.signed() * 0.84
        p.ink(moss[r.int(1, 3)], 'moss', -0.3, -0.65)
        p.oval(sx, sy, s * r.range(0.85, 2.4), s)
      }
    }
  }
}

// A pilgrim has tied a pair of madder ribbons below the first fork.
// They share the tree's wind field and the gate's red silk and gold.
function votive(p, r, s, spine, thick, side) {
  const [, , x1, y1, x2, y2, x3, y3] = spine
  const t = 0.27,
    u = 1 - t,
    w = thick * (1 - t * 0.7)
  const x = 3 * t * u * u * x1 + 3 * t * t * u * x2 + t * t * t * x3,
    y = 3 * t * u * u * y1 + 3 * t * t * u * y2 + t * t * t * y3
  for (let i = -round(w); i <= w; i++) {
    const v = i / w,
      j = y + side * 2 * v - 1.8 * v * v
    p.ink(0x851933, 'silk', v, 0.2, 0.78).rect(x + i, j, 1, 4)
    p.ink(0xe82328, 'silk', v, -0.46).rect(x + i, j, 1, 2)
  }
  const knot = x + w * side * 0.69
  for (let k = 0; k < 2; k++) {
    const h = s * (k ? 13 : 18),
      dx = side * s * (k ? -2 : 12),
      bend = r.range(0.18, 0.4) / s
    for (let j = 0; j < h; j++) {
      const f = j / h,
        a = knot + dx * f + side * s * sin(j * bend) * 1.7
      p.ink(0x881331, 'silk', 0.52, 0).rect(a - 1, y + 2 + j, 4, 1)
      p.ink(j > h - 3 ? 0xffb33c : k ? 0xe6222c : 0xff3725, 'silk', -0.46, -0.4).rect(a - 1, y + 2 + j, 2, 1)
    }
  }
  p.ink(0xab1d34, 'silk', 0.36, 0.24).oval(knot, y + 2, 3, 3)
  p.ink(0xff5731, 'silk', -0.41, -0.6).oval(knot, y + 1, 2, 2)
  p.ink(0xffdd54, 'gold', -0.45, -0.69).rect(knot - 1, y, 2, 2)
}

// Old forks collect soil and seed. Each shelf has its own sheltered
// hanging garden, fed by runoff along the limb above it.
function garden(p, r, x, y, span, wet, ramp) {
  const w = span * r.range(0.6, 0.87)
  for (let j = 0; j < 5; j++) {
    const ax = x + w * r.signed() * 0.84
    const drop = r.range(12, 35) * (wet + 0.5)
    drapeMoss(p, r, ax, y, min(-y - 4, drop), sea)
  }
  crown(p, r, x, y, w, w * 0.35, ramp, 0.8)
  const { ax, ay } = p
  const n = round(w * 0.28)
  for (let i = 0; i < n; i++) {
    const t = (2 * i + 1) / n - 1
    p.ax = ax + round(x + w * t * 0.8)
    p.ay = ay + round(y - w * 0.16 * (1 - t * t))
    herb(p, r, { type: i % 3 ? 'fern' : 'flower', size: r.range(0.7, 1.14), biome: 'forest' }, jade)
  }
  p.ax = ax
  p.ay = ay
}

// Buttresses spread sideways as the old trunk hollows out. They grow
// first, so their lower openings reveal the ground through the arch.
function buttress(p, r, s, wet, bend) {
  for (const d of [-1, 1]) {
    const reach = s * r.range(32, 43)
    const knee = d * reach * 0.63
    limb(p, r, [bend * 0.25, -s * 23, knee * 0.63, -s * 10, knee, -s * 18, d * reach, 0], s * 7.1, 1, wet)
    limb(
      p,
      r,
      [knee * 0.8, -s * 13, knee, -s * 10, knee - d * 16, -s * 5, knee + d * 5, 7],
      s * 3.3,
      0.85,
      wet
    )
    for (let i = 0; i < 3; i++) {
      const x = knee + d * (0.07 + i * 0.078) * reach
      limb(
        p,
        r,
        [
          knee,
          -s * 12,
          x + d * r.range(3, 13),
          -s * 11,
          x - d * r.range(3, 9),
          r.range(-7, 3),
          x + d * r.range(5, 18),
          r.range(5, 16),
        ],
        r.range(4, 8),
        0.45,
        wet
      )
    }
    garden(p, r, knee, -s * 12, s * 10, wet, ginkgo)
  }
}

// In the sheltered side of old bark, rain follows the furrows and feeds a
// second scale of life. The small shelves remain at the usual pixel scale.
function oldBark(p, r, spine, radius, wet) {
  const [, , x1, y1, x2, y2, x3, y3] = spine
  for (let band = 0; band < 6; band++) {
    const k = (band / 5) * 1.74 - 0.87,
      t0 = r.range(0.08, 0.32)
    const length = r.range(0.13, 0.26)
    for (let j = 0; j < 18; j++) {
      const t = t0 + (length * j) / 18,
        u = 1 - t
      const x =
        3 * u * u * t * x1 +
        3 * u * t * t * x2 +
        t * t * t * x3 +
        radius * (1 - 0.77 * t) * (k + 0.08 * sin(18 * t + band))
      const y = 3 * u * u * t * y1 + 3 * u * t * t * y2 + t * t * t * y3
      if (r() < 0.63)
        p.ink(at(patina, 1.5 + sin(j * 0.22 + band)), 'bark', k, 0.12, 0.83).line(x, y, x + 1, y + 4)
      if (r() < 0.46 + wet * 0.29) {
        const c = r.int(1, 4),
          dx = r.signed() * 3
        p.ink(sea[c], 'moss', k, -0.2).oval(x + dx, y, 2.8, 1.7)
        p.ink(sea[c + 1], 'leaf', k, -0.52).line(x + dx - 1, y - 1, x + dx + 1, y - 1)
      }
      if (j === 5 && band % 3 === 0)
        for (let i = 0; i < 4; i++) {
          const a = x + r.signed() * 4,
            b = y + i * 3,
            w = r.int(3, 6)
          p.ink(0x932942, 'bark', k, 0.38, 0.81).oval(a, b + 1, w, 2)
          p.ink(0xf37941, 'petal', k, -0.44).oval(a, b, w, 1)
          p.ink(0xffcb77, 'petal', -0.3, -0.7).rect(a - w + 1, b - 1, w, 1)
        }
    }
  }
  // Where root and soil meet, small undergrowth breaks up the hard foot.
  for (let j = 0; j < 6; j++) {
    const x = (j - 2.5) * radius * 0.41,
      y = 5 + r.signed() * 3
    const n = r.int(6, 10)
    for (let i = 0; i < n; i++) {
      p.ink(jade[r.int(1, 6)], 'grass', r.signed() * 0.53, -0.63)
      leaf(p, x, y, r.signed() * 9, -r.range(3, 9), r.range(1.2, 2.1))
    }
  }
}

function broadleaf(p, r, s, wet, willow, marked, ancient) {
  const swept = r() < 0.43,
    sideWind = r.pick([-1, 1])
  const lean = swept ? sideWind * r.range(20, 32) * s : r.signed() * 18 * s
  const bend = swept ? -lean * 0.67 : r.signed() * 14 * s
  const high = s * r.range(70, 86),
    spread = s * (willow ? 34 : r.range(25, 34))
  const arm = swept ? -sideWind : r.pick([-1, 1]),
    lush = r() < 0.28
  const top = lean + bend * 0.35,
    ramp = willow || lush ? sea : !swept && r.fork(991)() < 0.11 ? ginkgo : jade
  const thick = s * (ancient ? 13 : willow ? 8.5 : r.range(8, 12))
  const wood = r.fork(1),
    leaves = r.fork(2),
    drape = r.fork(11)
  const fork = lean * 0.46 + bend * 0.52
  const tips = []
  const epiphytes = r.fork(35)
  if (ancient) buttress(p, epiphytes, s, wet, bend)
  for (let i = 0; i < 4; i++) {
    const side = i % 2 ? -arm : arm
    const length = spread * (i < 2 ? r.range(0.65, 1.03) : r.range(0.43, 0.8))
    const x =
      swept && i === 0
        ? -sideWind * min(ancient ? 118 : 54, s * r.range(35, 51))
        : side * min(43 * s, side * top * 0.71 + length)
    const y = -high * ((swept ? 0.48 : 0.62) + i * (swept ? 0.155 : 0.102) + r.signed() * 0.077)
    limb(
      p,
      wood,
      [fork, y * 0.48, fork + side * 7 * s, y * 0.87, x, y * 0.55, x, y],
      s * (7 - 0.57 * i),
      1.1,
      wet
    )
    limb(
      p,
      wood,
      [mix(fork, x, 0.75), y * 0.78, x, y * 0.74, x + side * 6, y * 0.9, x + side * 9, y + 1],
      s * 2.3,
      0.4,
      wet
    )
    const step = swept && i === 0
    tips.push([x, y, s * r.range(16, 24) * (step ? 1.08 : 1), s * r.range(11, 17) * (step ? 0.7 : 1)])
    // A graft of moss hangs from the shaded elbow of the lower bough.
    if (((i === 0 && wet > 0.32) || (ancient && i < 3)) && abs(x - fork) > 23) {
      const f = 0.56,
        u = 1 - f
      const bx = fork * u * u * u + 3 * u * u * f * (fork + side * 7 * s) + (3 * u * f * f + f * f * f) * x
      const by = y * (0.48 * u * u * u + 3 * u * u * f * 0.87 + 3 * u * f * f * 0.55 + f * f * f)
      if (ancient) garden(p, epiphytes, bx, by - 4, 11 * s, wet, jade)
      for (let n = 0; n <= 1; n++) {
        const l = (n === 0 ? 1 : drape.range(0.4, 0.83)) * min(drape.range(17, 27) * s, -by - 4)
        drapeMoss(p, drape, bx + n * 5, by, l, ramp)
      }
      crown(p, drape, bx, by - 2, 7 * s, 3 * s, ramp, -0.6)
    }
  }
  const spine = [0, 1, bend, -high * 0.4, lean, -high * 0.5, top, -high]
  limb(p, wood, spine, thick, 3 * s, wet)
  roots(p, wood, s, wet, spine, heartwood)
  if (ancient) oldBark(p, epiphytes.fork(110), spine, thick, wet)
  if (marked) votive(p, wood.fork(3), s, spine, thick, arm)
  if (ancient) {
    const t = 0.23,
      u = 1 - t
    const x = 3 * u * u * t * bend + 3 * u * t * t * lean + t * t * t * top
    const y = -high * (1.2 * u * u * t + 1.5 * u * t * t + t * t * t)
    garden(p, epiphytes, x - arm * thick * 0.62, y, s * 11, wet, jade)
  }
  const growth = r.range(-0.27, 1.14)
  crown(p, leaves, top, -high * 0.75, 26 * s, high * 0.25, ramp, -0.5)
  for (const [x, y, w, h] of tips) {
    if (willow || wet > 0.52) {
      for (let i = 0; i < (willow ? 5 : 2); i++) {
        const u = willow ? (i - 2) * 0.46 + leaves.signed() * 0.17 : leaves.signed()
        const drop = h * (willow ? 2.8 : 1.65) * leaves.range(0.56, 1.13)
        drapeMoss(p, leaves, x + w * u * 0.88, y + h * 0.15, min(drop, -y - h * 0.15 - 5), ramp)
      }
    }
    crown(p, leaves, x, y, w, h, ramp, growth + leaves.range(-0.6, 0.86) + (-y / high - 0.67) * 1.4)
  }
  crown(p, leaves, top, -high, s * r.range(20, 29), s * r.range(14, 22), ramp, growth + 1.07)
  if (r() < 0.8)
    crown(
      p,
      leaves,
      top + arm * r.range(-15, 15) * s,
      -high * r.range(0.63, 0.84),
      s * r.range(11, 19),
      s * r.range(9, 13),
      ramp,
      growth + 0.13
    )
}

function pine(p, r, s) {
  // An exposed leader turns along the wind. Its leeward branches keep
  // growing, while the shorter windward tips shed their needles.
  const exposed = r() < 0.5,
    dir = r.pick([-1, 1])
  const lean = dir * s * (exposed ? r.range(26, 38) : r.range(4, 19))
  const h = s * (exposed ? r.range(56, 75) : r.range(76, 97))
  const spine = [0, 0, -lean * 0.28, -h * 0.58, lean * 1.26, -h * 0.57, lean, -h]
  limb(p, r, spine, 6 * s, 1)
  roots(p, r, s * 0.64, 0, spine, heartwood)
  const growth = r.range(-0.66, 1.13),
    count = exposed ? 6 : r.int(7, 10)
  for (let i = 0; i < count; i++) {
    const t = i / count,
      y = -h * (0.35 + 0.62 * t),
      side = dir * (i % 2 ? -1 : 1)
    const size = s * (1 - t * 0.55),
      x = lean * t
    const reach = exposed ? (side === dir ? r.range(24, 37) : r.range(8, 14)) : r.range(13, 21)
    const tip = x + side * size * reach,
      rise = exposed ? r.range(1, 6) : 0
    limb(p, r, [x, y, x + side * 8, y + 8 * size, tip, y + size * 7, tip, y - rise], size * 3, 0.7)
    if (exposed && side !== dir && i === 1) continue
    crown(
      p,
      r,
      tip,
      y - rise - 3,
      size * (exposed ? 20 : 18),
      size * (exposed ? 8 : 12),
      larch,
      growth + t + 0.2,
      true
    )
  }
  crown(p, r, lean, -h, (exposed ? 17 : 11) * s, (exposed ? 10 : 15) * s, larch, growth + 1, true)
}

// Each rib runs from the lip of the cap down to the flared crown of
// the stipe. The amber tissue thins towards the edge of the gills.
function cap(p, r, x, y, w, h, slope) {
  const lip = (u) => y + u * w * slope + 0.055 * w * sin(4 * u)
  const flare = w * 0.31
  for (let j = -round(w); j <= round(w); j++) {
    const u = j / w,
      d = Math.sqrt(max(0, 1 - u * u))
    p.ink(at(grotto, 1.5 + abs(u) * 2), 'leaf', u, 0.72, 0.83)
    p.rect(x + j, lip(u) - d * flare * 0.53, 1, d * flare * 1.5 + 1)
  }
  p.ink(0x61374f, 'bark', 0, 0.46, 0.94, 0.1)
  p.oval(x, y + flare * 0.59, w * 0.49, flare * 0.54)
  p.ink(0xdf6b34, 'glow', 0, 0.3, 1, 0.54)
  p.oval(x, y + flare * 0.73, w * 0.26, flare * 0.47)
  for (let j = 0; j <= 30; j++) {
    const a = PI * (0.52 + (j / 30) * 1.96),
      u = cos(a),
      v = sin(a)
    const X = x + u * w,
      Y = lip(u) + v * flare * (v < 0 ? 0.53 : 0.9)
    const cy = y + flare * (1.19 + 0.14 * v),
      n = r.range(0.27, 0.63) * (1 - 0.22 * v)
    const base = x + u * w * 0.099
    const rib = (t, c, m, e, k) => {
      p.ink(c, m, u, 0.37, 1, e)
      p.line(
        mix(base, X, k),
        mix(cy, Y, k) - (1 - k) * k * flare,
        mix(base, X, t),
        mix(cy, Y, t) - (1 - t) * t * flare
      )
    }
    rib(1, at(grotto, 4 + v), 'leaf', 0, n + 0.06)
    rib(n + 0.13, 0xc46445, 'bark', 0.21, n * 0.55)
    rib(n, j % 3 ? 0xffaf37 : 0xffea94, 'glow', 0.9, 0)
  }
  const phase = r() * 4
  for (let j = -round(w); j <= round(w); j++) {
    const u = j / w,
      d = Math.sqrt(max(0, 1 - u * u))
    const base = lip(u) - flare * d * 0.55,
      height = h * d * (1 - 0.17 * u * u + 0.036 * cos(u * 14 + phase))
    for (let k = 0; k <= height; k++) {
      const v = k / h,
        t = k / (height || 1)
      const rib = sin((u * 16) / Math.sqrt(max(0.14, 1 - v * 0.73)) + phase)
      const index = 3.45 + d * 1.5 + 1.14 * cos(PI * (t - 0.16)) + 0.72 * rib
      p.ink(at(grotto, index), 'leaf', u * 0.79 + rib * 0.12, -v * 0.7)
      p.dot(x + j, base - k)
    }
    p.ink(grotto[7], 'glow', u, 0, 1, 0.55)
    p.rect(x + j, base, 1, w > 20 ? 2 : 1)
    if (w > 22 && sin(u * 33 + phase) > 0.6) {
      p.ink(grotto[8], 'glow', u, -0.3, 1, 0.59)
      p.rect(x + j, base - 1, 1, 2)
    }
  }
  for (let j = 0; j < w * 0.35; j++) {
    const u = r.signed() * 0.76
    p.ink(grotto[r.int(6, 8)], 'glow', u, -0.61, 1, 0.28)
    p.oval(x + w * u, lip(u) - h * r.range(0.26, 0.64) * (1 - u * u), w * r.range(0.021, 0.061), w * 0.023)
  }
}

function fungus(p, r, s) {
  const x = r.signed() * s * 19,
    y = -s * r.range(48, 72),
    w = s * r.range(24, 40),
    h = w * r.range(0.45, 0.9)
  const spine = [0, 0, -x, -27 * s, x, y * 0.56, x, y]
  const stalk = r.fork(4)
  limb(p, stalk, spine, s * 7, s * 4, 0, grotto)
  roots(p, stalk, s * 0.7, 0.1, spine, grotto)
  for (let i = 0; i < 7; i++) {
    const side = i % 2 ? -1 : 1,
      px = x + side * w * r.range(0.42, 0.93)
    luminousThread(p, r, px, y - w * 0.04, w * r.range(0.38, 1.07))
  }
  cap(p, r, x, y, w, h, r.signed() * 0.18)
  const count = r.int(1, 3)
  for (let i = 0; i < count; i++) {
    const X = s * (i % 2 ? 1 : -1) * r.range(10, 22),
      Y = y * r.range(0.21, 0.55)
    const width = s * r.range(7, 14)
    limb(p, r, [0, Y * 0.23, 0, Y * 0.53, X, Y * 0.47, X, Y], s * 2.5, s * 1.1, 0, grotto)
    cap(p, r, X, Y, width, width * r.range(0.46, 0.87), r.signed() * 0.2)
  }
}

function herb(p, r, o, ramp) {
  const s = o.size,
    flower = o.type === 'flower',
    cave = o.biome === 'grotto',
    ridge = o.biome === 'ridge'
  if (o.type === 'bush') {
    if (cave && r() < 0.52) {
      for (let i = -1; i <= 1; i++) {
        const x = i * s * 5,
          y = -s * r.range(6, 12)
        p.ink(grotto[4], 'bark').line(0, 0, x, y, 2)
        cap(p, r, x, y, r.range(3, 6) * s, r.range(2, 5) * s, 0.15 * i)
      }
    } else crown(p, r, 0, -s * 7, s * 11, s * 7, ramp, r.range(0.25, 1.4), ridge)
    return
  }
  const w = s * (flower ? 6 : 8)
  for (let i = 0; i < 9; i++) {
    const u = i / 4 - 1,
      x = u * w * r.range(0.75, 1.12),
      y = -w * r.range(0.68, 1.38) * (1 - 0.75 * u * u)
    p.ink(ramp[r.int(2, 6)], 'grass', u * 0.6, -0.5)
    leaf(p, 0, 0, x, y, 1.6 * s)
  }
  if (flower)
    for (let i = 0; i < 3; i++) {
      const x = w * (i - 1) * 0.86 + r.signed(),
        y = r.range(-9, -6) * s
      p.ink(ramp[2], 'grass').line(x / 2, 0, x, y)
      p.ink(cave ? 0xf97325 : ridge ? 0x794358 : 0xa9223c, 'petal', 0, 0.1)
      p.oval(x, y, 2 * s, 1.65 * s)
      p.ink(
        cave ? 0xffba30 : ridge ? 0xffcf81 : 0xff4932,
        cave ? 'glow' : 'petal',
        0,
        -0.6,
        1,
        cave ? 0.8 : 0
      )
      for (let j = -1; j <= 1; j++) leaf(p, x, y, j * 2 * s, -s * (2.1 - abs(j) * 0.53), 1.4 * s)
      p.ink(ridge ? 0xfffdde : 0xffdf43, 'gold').dot(x, y - 1)
    }
}

// Pollarding leaves the abandoned orchard low and wide. Fruit hangs
// below each spray on its own stem. The ground catches fallen windfalls.
function orchard(p, r) {
  const h = r.int(18, 25),
    u = r.int(-4, 4)
  const stem = [0, 0, 5, -h * 0.3, -6, -h * 0.56, u, -h]
  limb(p, r, stem, 4, 1.2, 0.14, heartwood)
  for (let j = -1; j <= 1; j++) {
    const x = u + j * r.int(8, 11),
      y = -h - r.int(0, 4) - (j === 0 ? 8 : 0)
    limb(p, r, [0, -h * 0.42, 3 * j, -h * 0.77, x, y + 8, x, y], 2.4, 1, 0.3)
    crown(p, r, x, y, r.int(7, 10), r.int(6, 8), j === 0 ? ginkgo : jade, 0.35)
    for (let k = 0; k < 3; k++) {
      const a = x + (k - 1) * 5 + r.int(-1, 1),
        b = y + r.int(2, 7)
      p.ink(0x493338, 'bark').line(a - 1, b - 4, a, b)
      p.ink(0x831f3b, 'petal', 0.4, 0.24).oval(a, b, 2, 2)
      p.ink(0xee5127, 'petal', -0.2, -0.43).oval(a, b - 1, 2, 1)
      p.ink(0xffc648, 'gold', -0.36, -0.64).rect(a - 1, b - 2, 2, 1)
    }
  }
  for (let i = 0; i < 4; i++) {
    const x = r.signed() * 11,
      y = r.range(-3, 3)
    p.ink(0x9a3030, 'petal').oval(x, y, 2, 1)
    p.ink(0xff8342, 'petal').rect(x - 1, y - 1, 2, 1)
  }
}

export function flora(p, o) {
  const r = makeRng(o.seed)
  const ridge = o.biome === 'ridge',
    cave = o.biome === 'grotto'
  if (o.type === 'fruit') orchard(p, r)
  else if (o.type !== 'tree') herb(p, r, o, cave ? grotto : ridge ? larch : jade)
  else if (o.species === 'stilt') walkingCedar(p, r, o)
  else if (o.species === 'fungus' || cave) fungus(p, r, o.size)
  else if (o.species === 'pine' || ridge) pine(p, r, o.size)
  else broadleaf(p, r, o.size, o.wet, o.species === 'willow' || o.wet > 0.78, o.votive, o.ancient)
}

// Larger, related forms in the sanctuary use the exact same growth grammar.
export { limb, crown, drapeMoss, leaf, jade, ginkgo, sea, larch, grotto }

// A rainforest nurse log can outlive its trunk as a line of high, hollow
// roots. Here the descendants carry its last fruit like the broken sun.
// Scale the span of a branch, not its blossom or the moss on its bark.
const cedarWood = [0x121529, 0x201b32, 0x36283c, 0x623447, 0x9b5451, 0xcb855e]
const blossom = [0x221a38, 0x462448, 0x753054, 0xa93a5a, 0xd94b66, 0xf5707e, 0xff9f9c, 0xffd2b3, 0xffefd0]
const rainFlower = [0x131c3b, 0x252451, 0x46326c, 0x744482, 0xa0549c, 0xd478b5, 0xf5a2ce, 0xffc7d2, 0xffefd3]
const paleFlower = [0x29203a, 0x55314c, 0x93435c, 0xc25768, 0xe77d75, 0xffa788, 0xffc697, 0xffe4ae, 0xfff3cf]
function raceme(p, r, x, y, len, petals) {
  const lean = r.signed() * 4,
    phase = r() * PI
  const dx = (j) => x + lean * (j / len) + sin(j * 0.16 + phase) * 1.7
  p.ink(cedarWood[1], 'bark', 0.3, 0.18)
  for (let j = 2; j < len; j += 2) p.line(dx(j - 2), y + j - 2, dx(j), y + j, 2)
  for (let j = 1; j < len; j += r.int(2, 5)) {
    const d = j % 2 === 1 ? -1 : 1
    const u = dx(j) + d,
      v = y + j,
      w = 2.7 - j / len
    p.ink(petals[r.int(2, 4)], 'petal', 0.4, 0.31).oval(u + d, v + 2, w, 3)
    p.ink(petals[r.int(5, 6)], 'petal', -0.3, -0.24).oval(u, v, w, 2)
    p.ink(petals[7], 'petal', -0.31, -0.68).line(u - d, v - 1, u + 1, v - 2)
  }
}
function walkingCedar(p, r, o) {
  const petals = o.cause === 'flood' ? rainFlower : o.cause === 'exodus' ? paleFlower : blossom
  const s = o.size,
    d = o.lean || r.pick([-1, 1])
  const knee = s * r.int(43, 55),
    h = s * r.int(135, 154),
    fork = s * d * r.int(18, 32)
  const stem = [0, -knee, -0.63 * fork, -0.64 * h, 0.87 * fork, -0.88 * h, fork, -h]
  const wood = r.fork(43),
    canopy = r.fork(79),
    gardenSeed = r.fork(51)
  const skirt = (i, front) => {
    const side = i % 2 ? 1 : -1
    const n = front ? i - 2 : i
    const span = s * side * (front ? wood.range(41, 73) : wood.range(23, 59))
    const bottom = front ? wood.int(3, 11) : -wood.int(2, 9)
    const hook = span * wood.range(0.62, 0.91)
    const root = [
      0,
      -knee - 7 * s,
      hook + side * s * 20,
      -knee + s * n,
      hook * 0.56,
      -knee * 0.24,
      span,
      bottom,
    ]
    limb(p, wood, root, (front ? 11 : 9) * s, 1.3 * s, 0.47, front ? cedarWood : patina)
    const v = bottom - knee * 0.39
    for (let j = 0; j < 3; j++) {
      const end = span + wood.range(-16, 22) * s
      limb(
        p,
        wood,
        [span * 0.75, v, span * 0.79, -4 * s, end, -12 * s, end, bottom + wood.int(-1, 3)],
        s * 3,
        0.3,
        0.5
      )
      const m = wood.int(0, 3)
      p.ink(moss[m], 'moss', -0.18, -0.73).oval(end, bottom, 3, 2)
      p.ink(moss[m + 1], 'moss', -0.45, -0.64).rect(end - 2, bottom - 2, 3, 1)
    }
    if (front && o.ancient) {
      garden(p, gardenSeed, span * 0.7, -knee * 0.64, 14, 0.61, sea)
      if (i === 3 || i === 4) raceme(p, gardenSeed, span * 0.72, -knee * 0.61, knee * 0.54, petals)
    }
  }
  for (let i = 0; i < 4; i++) skirt(i, false)
  const sprays = []
  for (let i = 0; i < 6; i++) {
    const side = i % 2 ? d : -d
    const u = s * side * r.range(55, 94) * (1 - 0.068 * i) + fork * 0.38
    const v = -h * (0.56 + 0.071 * i)
    const y = v + s * 21
    limb(
      p,
      wood,
      [fork * 0.12, y, u * 0.6, y - 51 * s, u * 0.76, v + 16 * s, u, v],
      (10 - i * 0.6) * s,
      1.4 * s,
      0.37,
      cedarWood
    )
    if (o.ancient) {
      const reach = s * (i < 3 ? 34 : 27)
      for (let j = 0; j < 6; j++) {
        const x = u + (j - 2.5) * 5,
          len = r.range(13, 47) * s
        if (j % 3 === 0) raceme(p, canopy, x, v, len, petals)
        else drapeMoss(p, canopy, x, v, len, sea)
      }
      garden(p, gardenSeed, u - side * reach * 0.41, v + 7, reach * 0.68, 0.67, jade)
    }
    sprays.push([u, v, (i < 2 ? 32 : 26) * s, r.range(12, 22) * s])
  }
  limb(p, wood, stem, 21 * s, 7 * s, 0.15, cedarWood)
  for (let i = 2; i < 6; i++) skirt(i, true)
  if (o.ancient) {
    const bark = r.fork(415)
    for (let i = 0; i < 31; i++) {
      const n = bark.range(0.14, 0.79),
        a = 1 - n
      const x = 3 * n * a * a * stem[2] + 3 * a * n * n * stem[4] + n * n * n * stem[6]
      const y = a * a * a * stem[1] + 3 * a * a * n * stem[3] + 3 * n * n * a * stem[5] + n * n * n * stem[7]
      const u = x + bark.signed() * (17 - 9 * n) * s
      p.ink(cedarWood[bark.int(1, 3)], 'bark', 0.44, 0.1, 0.75).line(u, y, u + d * 3, y - 9, 2)
      p.ink(cedarWood[bark.int(3, 4)], 'bark', -0.53, -0.25).line(u - 2, y - 1, u + d * 2, y - 6)
      if (i % 8 === 0) {
        garden(p, gardenSeed, u - d * 9, y, 13, 0.55, sea)
        raceme(p, gardenSeed, u - d * 7, y + 4, 19, petals)
      }
    }
    // Concentric lines of gold resin mark a graft in the hollow bole.
    const x = -fork * 0.11,
      y = -knee - 14 * s
    for (const side of [-1, 1]) {
      limb(
        p,
        wood,
        [
          x,
          y + 21 * s,
          x + side * s * 15,
          y + 3 * s,
          x + side * s * 20,
          y - 7 * s,
          x + side * s * 4,
          y - 29 * s,
        ],
        5 * s,
        1.2 * s,
        0.2,
        cedarWood
      )
      drapeMoss(p, gardenSeed, x + side * s * 10, y + 12 * s, 16 * s, sea)
    }
    p.ink(0x11152a, 'bark', 0, 0.25, 0.59).oval(x, y, 8 * s, 14 * s)
    for (let j = 0; j < 47; j++) {
      const angle = o.breakAngle + 0.71 + j * 0.12
      const a = cos(angle),
        b = sin(angle)
      p.ink(j % 7 < 2 ? 0xf49641 : 0xb05038, 'gold', a * 0.6, b * 0.56).rect(
        x + a * 8 * s,
        y + b * 12 * s,
        2,
        2
      )
    }
    p.ink(0x8c3048, 'bark').oval(x, y, 5 * s, 9 * s)
    p.ink(0xff7845, 'gold', -0.27, 0.08, 1, 0.22).oval(x, y + 2, 3 * s, 5 * s)
    p.ink(0xffed96, 'glow', -0.24, -0.5, 1, 0.55).line(x - 1, y - 1, x - 1, y + 4, 2)
    for (let i = 0; i < 4; i++) {
      const u = x - 8 + 4 * i,
        v = y + 14 + s * 5
      const len = r.int(6, 20)
      p.ink(0xc0433a, 'bark', 0.2, 0.12).line(u, v, u, v + len)
      p.ink(0xffb642, 'gold', -0.46, -0.54).oval(u, v + len, 1, 2)
    }
  }
  for (const [x, y, w, k] of sprays) {
    const rose = canopy.chance(0.62)
    crown(p, canopy, x, y, w, k, rose ? petals : sea, rose ? 0.86 : 0.16)
    if (rose && o.ancient) {
      for (let j = 0; j < 9; j++) {
        const u = x + canopy.signed() * w * 0.86,
          v = y + canopy.signed() * k * 0.67
        p.ink(petals[4], 'petal', 0.22, 0.12).oval(u, v, 4, 2)
        p.ink(petals[6], 'petal', -0.3, -0.39).oval(u - 1, v - 2, 3, 2)
        p.ink(petals[8], 'petal', -0.4, -0.67).line(u - 2, v - 3, u, v - 4)
      }
    }
  }
  crown(p, canopy, fork, -h - 5 * s, s * 34, h * 0.21, petals, 1.6)
  crown(p, canopy, fork + d * 21 * s, -h - 11 * s, s * 21, h * 0.12, petals, 1.4)
}
