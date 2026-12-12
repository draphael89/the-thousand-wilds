// A cliff is a contact span with a projected face. Here that face may be a
// broken colonnade of basalt, a crystal throat, or bone exposed by the tide.
import { makeRng } from './vendor/rng.js'
import { crown, limb, larch } from './flora.js'

const { sin, abs, min, max, round } = Math
const ivory = [0x2a3241, 0x55576a, 0x927975, 0xcc9a79, 0xf1c58d, 0xffebbf, 0xfff9d3]
const pearl = [0x224352, 0x41606c, 0x7f8a86, 0xada694, 0xe5d1ab, 0xfef4c4]
const tide = [0x143a53, 0x116276, 0x229499, 0x63c2b8, 0xacf0d4, 0xfff8d1]
const pyroxene = [0x151a2a, 0x292237, 0x453047, 0x66414a, 0x93534e, 0xc47750, 0xed9459]
const glass = [0x0d1230, 0x242349, 0x3d2d61, 0x614381, 0x9762a0, 0xd172aa, 0xffadb8]
const colors = [0x151b38, 0x253362, 0x284e89, 0x347dad, 0x43b5d0, 0x88f2e3, 0xf9ffc0]

function rib(p, r, o) {
  const d = o.dir,
    h = o.height
  // On the inside of the curve the faded salt crust remains in successive
  // tide lines. The full convex outer face catches more of the sky.
  const phase = r.range(-0.24, 0.17),
    s = min(12, h * 0.125)
  const end = o.fracture ? r.range(0.62, 0.91) : 1
  const spine = (t) => [
    d * h * (0.4 * t ** 3 - 0.25 * sin(t * 3.4) + t * phase),
    -h * (t + 0.08 * sin(t * 3)),
  ]
  const span = (t) => max(0.9, s * (1 - t * 0.93 + 0.24 * max(0, 1 - t * 6)))
  let prev = null
  const normals = [-1, -0.76, -0.52, 0.03, 0.29, 0.71, 1]
  const steps = d > 0 ? [2, 4, 5, 4, 3, 2] : [2, 3, 4, 5, 4, 2]
  for (let i = 0; i <= Math.ceil(h * end); i++) {
    const t = min(end, i / h)
    const [x, y] = spine(t),
      [a, b] = spine(t + 0.01)
    const k = span(t) / (Math.hypot(x - a, y - b) || 1)
    const next = normals.map((u) => [x + (y - b) * k * u, y + (a - x) * k * u])
    if (prev)
      for (let j = 1; j < next.length; j++) {
        const rank = steps[j - 1] - (i < h * 0.12 ? 1 : 0)
        p.ink(ivory[rank], 'stone', normals[j] - 0.18, -0.19 - 0.42 * t, 0.83 + 0.14 * t)
        p.poly([prev[j - 1], prev[j], next[j], next[j - 1]])
        p.line(...prev[j], ...next[j])
      }
    prev = next
  }
  if (o.fracture) {
    const [u, v] = spine(end)
    const k = span(end)
    p.ink(ivory[1], 'stone', 0.47, 0.15).oval(u, v, k + 1, k * 0.64)
    p.ink(ivory[5], 'stone', -0.39, -0.66).line(u - k, v, u + 2, v - k, 2)
    p.ink(ivory[3], 'stone', 0.25, -0.52).line(u, v, u + 2, v - k)
  }
  for (let j = 0; j < 4; j++) {
    const t = r.range(0.12, 0.43)
    const [u, v] = spine(t)
    p.ink(r.pick([ivory[3], pearl[3]]), 'stone', 0.32, 0.06).line(u - s * 0.8, v, u + s * 0.61, v - 3)
    p.ink(ivory[5], 'stone', -0.37, -0.6).line(u - s * 0.8, v - 1, u - 2, v - 3)
  }
  for (let i = 0; i < 6; i++) {
    const x = r.signed() * s,
      y = r.int(-8, 1)
    p.ink(pearl[r.int(1, 3)], 'moss', 0.3, 0.2).oval(x, y, 3, 2)
    p.ink(pearl[4], 'moss', -0.35, -0.7).oval(x - 1, y - 2, 2, 1)
  }
  if (o.submerged) {
    p.ink(tide[3], 'water', 0, -0.7).oval(0, 1, s + 6, 2)
    p.ink(tide[5], 'foam', -0.24, -0.65).line(-s, 0, s * 0.37, 0)
  }
}

function flutedSkull(p, r, o) {
  const d = o.dir
  const poly = (tone, nx, ny, pts) => {
    p.ink(ivory[tone], 'stone', nx * d, ny)
    p.poly(pts.map(([u, v]) => [u * d, v]))
  }
  const stroke = (k, x, y, a, b, w = 1) =>
    p.ink(ivory[k], 'stone', -0.23 * d, -0.38).line(d * x, y, d * a, b, w)
  // Baleen and the lower jaw. The gaps between the two jaws stay open.
  poly(1, 0.2, 0.41, [
    [-41, -31],
    [59, -16],
    [78, -9],
    [69, 0],
    [-31, 1],
    [-66, -16],
  ])
  for (let j = 0; j < 13; j++) {
    const u = 10 + 5 * j
    const rise = -21 + j * 0.72
    stroke(3, u, rise, u - 2, rise + r.int(5, 11), 3)
    stroke(5, u - 1, rise + 1, u - 3, rise + 7)
  }
  poly(3, 0.29, -0.08, [
    [-39, -29],
    [-8, -14],
    [34, -7],
    [71, -8],
    [83, -12],
    [78, -4],
    [36, 1],
    [-25, -3],
    [-66, -16],
  ])
  stroke(5, -34, -19, -5, -9, 3)
  stroke(4, -4, -9, 38, -4, 3)
  stroke(5, 38, -4, 77, -7, 2)
  // Temporal fins are half buried and ragged on the side facing the inlet.
  for (let j = 0; j < 4; j++) {
    const x = -66 + j * 14,
      y = -41 - j * 7
    const u = x - r.int(15, 31),
      v = y - r.int(19, 39)
    const edge = [d * x, y, d * (x + 2), y - 11, d * (u + 4), v + 17, d * u, v]
    limb(p, r, edge, 9 - j, 1, 0, pearl)
    stroke(4, x - 4, y + 2, u, v, 2)
  }
  // What happened to the last horn is legible from the opposite bank.
  // The emigrants used the tall tip as a mast. Where it washed away
  // branching fans took hold in the broken folds.
  const relic = r.fork(139)
  if (o.cause === 'exodus') {
    limb(p, relic, [-42 * d, -63, -49 * d, -75, -33 * d, -94, -58 * d, -111], 9, 1, 0, pearl)
    for (let j = 0; j < 4; j++) {
      const x = d * (-49 + j),
        y = -98 + j
      p.ink(j === 1 ? 0xffb151 : 0x8b3940, 'silk', 0.3, -0.1).line(x - 5 * d, y, x + 4 * d, y - 2)
    }
    for (let j = 0; j < 39; j++) {
      const x = (-51 - j) * d,
        y = -97 + round(3 * sin(j * 0.167)) + 0.43 * j
      const w = j > 29 ? relic.int(2, 8) : 8
      p.ink(0x792444, 'silk', 0.44, 0.19).rect(x, y, 1, w + 2)
      p.ink(j % 22 < 13 ? 0xb83242 : 0xe44c40, 'silk', -0.2, -0.26).rect(x, y, 1, w)
      if (j < 26) p.ink(0xffb261, 'gold', -0.23, -0.5).dot(x, y + 1)
    }
  } else if (o.cause === 'landslide') {
    for (let j = 0; j < 3; j++) {
      const u = -8 + j * 7,
        v = -100 + 6 * j
      limb(p, relic, [(u - 14) * d, -62, (u - 9) * d, -73, u * d, v + 21, d * (u + 7), v], 8, 1, 0, pearl)
      stroke(4, u - 3, -77, u + 6, v + 2)
    }
  } else {
    for (let j = 0; j < 5; j++) {
      const x = -39 + j * 4,
        y = -68 - (j % 3) * 6
      const tip = y - relic.int(15, 33),
        bend = relic.int(-6, 7)
      p.ink(0x8b3550, 'bark', 0.3, 0.27).line(x * d, y, (x + bend) * d, tip, 4)
      p.ink(0xf27257, 'petal', -0.3, -0.44).line((x - 1) * d, y, (x + bend - 1) * d, tip, 2)
      for (const k of [-1, 1, 2]) {
        const u = x + bend + k * 4,
          v = tip + relic.int(-7, 5)
        p.ink(0xcb4c4f, 'petal', 0.37, -0.1).line((x + bend) * d, tip + 7, u * d, v, 3)
        p.ink(0xffca73, 'petal', -0.38, -0.69).oval(u * d, v, 2, 2)
      }
    }
  }
  poly(1, 0.25, 0.34, [
    [-72, -23],
    [-56, -64],
    [-36, -79],
    [-10, -81],
    [15, -58],
    [21, -45],
    [75, -29],
    [85, -14],
    [52, -11],
    [5, -22],
    [-21, -12],
    [-53, -14],
  ])
  poly(3, 0.25, 0.01, [
    [-72, -29],
    [-54, -66],
    [-34, -79],
    [-8, -78],
    [9, -61],
    [15, -38],
    [30, -27],
    [9, -24],
    [-23, -15],
    [-53, -17],
  ])
  poly(4, -0.41, -0.46, [
    [-60, -62],
    [-38, -79],
    [-14, -83],
    [6, -68],
    [9, -59],
    [-14, -67],
    [-33, -66],
    [-53, -47],
  ])
  poly(5, -0.26, -0.74, [
    [-57, -62],
    [-36, -82],
    [-18, -84],
    [1, -73],
    [-20, -75],
    [-42, -68],
  ])
  stroke(6, -36, -82, -19, -84, 2)
  for (let j = 0; j < 5; j++) {
    const u = -39 + j * 6,
      v = -71 - relic.int(2, 7)
    stroke(j % 2 ? 2 : 3, u - 3, v + 6, u, v)
    stroke(5, u, v, u + 4, v - 2)
  }
  poly(2, 0.54, 0.04, [
    [-63, -49],
    [-52, -47],
    [-46, -26],
    [-29, -19],
    [-60, -19],
    [-75, -31],
  ])
  poly(4, -0.5, -0.27, [
    [-69, -49],
    [-64, -61],
    [-48, -51],
    [-53, -41],
    [-67, -23],
    [-75, -33],
  ])
  // One deep, empty socket. Its lower edge is ringed with coral.
  const cx = d * -26
  p.ink(ivory[2], 'stone', 0.17, 0.3).oval(cx, -48, 22, 18)
  p.ink(ivory[0], 'stone', -0.07, 0.2, 0.56).oval(cx, -49, 18, 15)
  p.ink(0x151b2e, 'stone', 0.23, 0.34, 0.46).oval(cx + d, -53, 15, 10)
  poly(2, 0.33, 0.35, [
    [-47, -48],
    [-38, -58],
    [-27, -63],
    [-35, -52],
    [-40, -48],
  ])
  poly(1, 0.28, 0.23, [
    [-34, -38],
    [-18, -39],
    [-8, -48],
    [-13, -37],
    [-23, -32],
  ])
  stroke(3, -39, -34, -28, -38, 2)
  poly(5, -0.44, -0.6, [
    [-50, -47],
    [-42, -63],
    [-22, -70],
    [-7, -59],
    [-25, -63],
    [-37, -57],
  ])
  poly(4, -0.37, -0.34, [
    [-48, -38],
    [-32, -32],
    [-15, -34],
    [-7, -40],
    [-12, -29],
    [-38, -25],
  ])
  stroke(6, -40, -32, -21, -31, 2)
  stroke(2, -45, -44, -43, -38, 2)
  // Long separated maxilla and the expanse of air where its nose was.
  poly(3, 0.19, 0.12, [
    [-2, -61],
    [13, -56],
    [23, -45],
    [74, -30],
    [84, -17],
    [64, -15],
    [15, -23],
    [6, -36],
  ])
  poly(4, -0.42, -0.4, [
    [0, -58],
    [12, -53],
    [28, -43],
    [71, -29],
    [74, -25],
    [26, -33],
    [4, -44],
  ])
  poly(5, -0.27, -0.78, [
    [6, -57],
    [17, -52],
    [29, -44],
    [70, -30],
    [31, -38],
    [17, -43],
  ])
  poly(1, 0.3, 0.46, [
    [18, -36],
    [30, -33],
    [53, -27],
    [45, -24],
    [23, -26],
  ])
  stroke(5, 21, -27, 55, -21, 2)
  stroke(3, 56, -21, 78, -22, 2)
  stroke(2, -12, -76, -9, -67, 2)
  stroke(2, -9, -67, -1, -63)
  stroke(2, -1, -63, -6, -54)
  const weather = r.fork(333)
  for (let j = 0; j < 14; j++) {
    const x = weather.int(4, 57),
      y = -42 + round(x * 0.38) + weather.int(-3, 2)
    const span = weather.int(2, 8)
    stroke(j % 3 ? 3 : 2, x, y, x + span, y + round(span * 0.32))
    if (j % 2 === 0) stroke(5, x, y - 1, x + span - 1, y + round(span * 0.32) - 1)
  }
  for (const [x, y] of [
    [-61, -48],
    [-46, -30],
    [7, -40],
    [54, -23],
  ]) {
    const dx = weather.int(-6, 4)
    stroke(1, x, y, x + dx, y + 7, 2)
    stroke(2, x + dx, y + 7, x + dx - 5, y + 11)
    stroke(4, x + 2, y, x + dx + 2, y + 7)
  }
  for (let j = 0; j < 18; j++) {
    const x = d * r.int(-61, -11),
      y = r.int(-24, -11)
    p.ink(r.pick([0x942f4c, 0x60324c]), 'moss', 0.29, 0.26).oval(x, y, 4, 3)
    p.ink(r.pick([0xff7656, 0xef5939]), 'petal', -0.45, -0.51).oval(x - 1, y - 2, 3, 2)
    p.ink(0xffcf7a, 'petal', -0.24, -0.62).rect(x - 2, y - 4, 3, 1)
  }
  for (let i = 0; i < 19; i++) {
    const x = r.signed() * 69,
      y = r.int(-4, 6)
    p.ink(o.submerged ? tide[4] : ivory[2], o.submerged ? 'water' : 'stone', 0.26, 0.19).oval(
      x,
      y,
      r.int(3, 12),
      2
    )
    p.ink(o.submerged ? tide[5] : ivory[4], o.submerged ? 'foam' : 'stone', -0.32, -0.72).rect(
      x - 5,
      y - 1,
      7,
      1
    )
  }
  if (o.submerged) {
    for (let j = 0; j < 14; j++) {
      const u = weather.int(-59, 75),
        v = weather.int(-10, 3),
        w = weather.int(7, 21)
      p.ink(tide[2], 'water', 0.14, -0.57).oval(u, v, w, 2)
      p.ink(tide[4], 'foam', -0.24, -0.56).rect(u - w, v - 1, w + 3, 1)
      if (j % 2 === 1) p.ink(tide[5], 'foam', -0.24, -0.67).rect(u - w + 2, v - 2, 5, 1)
    }
  }
}

// Cooling fissures continue down through adjacent rock masses. A younger
// cap of oxidized stone breaks into lichen on the exposed shoulders.
function colonnade(p, r, o) {
  const width = o.width,
    h = o.height
  const hanging = o.hanging,
    side = o.dir
  const faces = r.fork(722)
  const poly = (tone, nx, ny, pts) => p.ink(pyroxene[tone], 'stone', nx, ny).poly(pts)
  const count = r.int(4, 6)
  let highest = 1,
    stem
  for (let i = 0; i < count; i++) {
    const u = i / (count - 1),
      x = round((u - 0.5) * width),
      half = round((width / (count - 1)) * 0.58) + 1
    const top = -round(h * (0.48 + 0.52 * sin(u * 2.68) + r.signed() * 0.09))
    const drop = hanging ? round((1 - abs(u - 0.5)) * r.range(18, 39)) : r.int(-5, 1)
    const split = x + round(half * r.range(-0.35, 0.54))
    const drift = r.int(-5, 4)
    const light = r.int(2, 3)
    poly(1, 0.66, 0.04, [
      [x - half, top],
      [x + half, top],
      [x + half + drift, drop - 4],
      [x + drift, drop + 3],
      [x - half + drift, drop - 2],
    ])
    poly(light, -0.52, 0.1, [
      [x - half, top],
      [split, top + 3],
      [split + drift, drop - 1],
      [x - half + drift, drop - 2],
    ])
    poly(light - 1, 0.2, 0.07, [
      [split, top + 3],
      [x + half - 2, top],
      [x + half - 4 + drift, drop - 6],
      [split + drift, drop],
    ])
    p.ink(pyroxene[0], 'stone', 0.44, 0.36, 0.66).line(x - half, top + 1, x - half + drift, drop - 2, 2)
    p.ink(pyroxene[4], 'stone', -0.57, 0.07).line(x - half + 1, top, x - half + 1 + drift * 0.4, top * 0.6, 2)
    for (let j = top + 12; j < drop - 3; j += faces.int(13, 27)) {
      const left = x - half + (drift * (j - top)) / (drop - top)
      const v = faces.int(-3, 3)
      p.ink(pyroxene[0], 'stone', 0.2, 0.41, 0.64).line(left, j, left + half * 2 - 3, j + v, 2)
      p.ink(pyroxene[3], 'stone', -0.19, -0.79).line(left + 1, j - 1, left + half - 1, j + v * 0.5 - 1)
      if (faces.chance(0.51))
        p.ink(pyroxene[1], 'stone', 0.5, 0.27).line(left + half, j, left + half + 2, j + 7)
    }
    poly(light + 2, -0.17, -0.76, [
      [x - half, top - 3],
      [x, top - 6],
      [x + half, top - 3],
      [x + half, top + 1],
      [split, top + 4],
      [x - half, top + 1],
    ])
    p.ink(pyroxene[6], 'stone', -0.43, -0.75).line(x - half, top, split, top + 3, 2)
    for (let j = 0; j < 7; j++) {
      const u = x + faces.signed() * half * 0.83,
        y = top + faces.int(-5, 0)
      p.ink(pyroxene[faces.int(2, 4)], 'moss', 0.17, -0.36).oval(u, y, 3, 1)
      p.ink(pyroxene[faces.int(5, 6)], 'moss', -0.37, -0.69).rect(u - 2, y - 1, 3, 1)
    }
    if (i === 1 && o.falls) {
      for (let n = 0; n < 7; n++) {
        const a = x - 3 + n,
          k = r.int(2, 4)
        p.ink(tide[k], 'foam', 0.2, 0.12).line(a, top + 3, a + drift, drop + 10, 2)
        p.ink(tide[k + 1], 'foam', -0.35, -0.53).line(a, top + 3, a + round(drift * 0.3), top + r.int(11, 26))
        p.ink(tide[4], 'foam', 0.17, 0.14).line(a + drift, drop + 11, a + drift, drop + r.int(11, 18))
      }
      p.ink(tide[5], 'foam', 0, -0.76).oval(x, top + 3, 4, 1)
    }
    if (top < highest) {
      highest = top
      stem = x
    }
  }
  if (h > 68 && h < 110) {
    const lean = r.int(13, 22) * side
    limb(
      p,
      r,
      [
        stem,
        highest,
        stem - lean * 0.13,
        highest - 21,
        stem + lean * 0.84,
        highest - 12,
        stem + lean,
        highest - 29,
      ],
      3,
      1
    )
    crown(p, r, stem + lean * 0.34, highest - 16, 13, 5, larch, 0.47, true)
    crown(p, r, stem + lean, highest - 29, 16, 7, larch, 0.85, true)
    crown(p, r, stem + lean * 1.43, highest - 24, 9, 4, larch, 0.9, true)
  }
}

function fault(p, r, o) {
  const h = o.height
  for (const k of [-2, 2, -1, 1, 0]) {
    const x = k * 7
    const y = -round(h * (1 - abs(k) * r.range(0.18, 0.29)))
    const w = k === 0 ? 8 : r.int(4, 6),
      a = x + k * r.int(2, 8) + r.int(-5, 5)
    const ramp = k > 0 ? glass : colors
    const base = o.hanging ? r.int(9, 26) : r.int(0, 3)
    p.ink(ramp[1], 'crystal', 0.31, 0.24).poly([
      [x - w, 1],
      [a - w, y + 14],
      [a, y],
      [a + w, y + 14],
      [x + w, 1],
      [x, base],
    ])
    p.ink(ramp[3], 'crystal', -0.65, 0.03).poly([
      [x - w, 1],
      [a - w, y + 14],
      [a, y],
      [a - 2, y + 18],
      [x, base],
    ])
    p.ink(ramp[2], 'crystal', 0.38, 0.17).poly([
      [a - 1, y + 18],
      [a + w, y + 13],
      [x + w, -1],
      [x, base],
    ])
    p.ink(ramp[4], 'crystal', -0.6, -0.38).poly([
      [a - w, y + 14],
      [a, y],
      [a + w, y + 13],
      [a + 1, y + 20],
    ])
    p.ink(ramp[6], 'glow', -0.6, -0.7, 1, 0.62).line(a - w, y + 14, a, y)
    p.ink(ramp[5], 'glow', 0.24, -0.22, 1, 0.39).line(a - w, y + 14, x - w, -3)
    const u = round(y * 0.57)
    p.ink(ramp[4], 'crystal', -0.23, -0.25).line((x + a) / 2 - w + 1, u, (x + a) / 2 + 1, u + 7)
  }
}

export function landform(p, o) {
  const r = makeRng(o.seed)
  if (o.formation === 'rib') rib(p, r, o)
  if (o.formation === 'skull') flutedSkull(p, r, o)
  if (o.formation === 'basalt') colonnade(p, r, o)
  if (o.formation === 'crystal') fault(p, r, o)
}
