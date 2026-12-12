import { makeRng } from './vendor/rng.js'
import { flora } from './flora.js'

const { sin, cos, PI, abs, round } = Math
const bronze = [0x422234, 0x73332f, 0xb4562a, 0xe47b30, 0xffba46, 0xffe88c]
const timber = [0x192033, 0x402431, 0x673333, 0x8b4933, 0xbb6e3b, 0xe6a04e]
const tide = [0x0d3752, 0x126379, 0x128e9d, 0x36b8bd, 0x6be4d9, 0xd6fff0]
const crystal = [0x181435, 0x1f295b, 0x2c4882, 0x2676ad, 0x33bbc6, 0x9affed]
const shell = [0x19374a, 0x496773, 0x9e8282, 0xdaab83, 0xffdeaa, 0xfff1ce]
const blossom = [0x341c36, 0x632044, 0xa73157, 0xe45269, 0xff9d89, 0xffedd1]
const sides = [-1, 1]

// Each keeper has a different duty. All use the dynasty's broken dial,
// even after the river, rockfall or departure has changed their house.
export function watch(p, o, { arc, ivy, flag, steps, chipped, disk, stone, gold = bronze }) {
  const r = makeRng(o.seed),
    sign = r.pick(sides),
    wear = r.fork(819)
  const flood = o.cause === 'flood',
    fall = o.cause === 'landslide',
    gone = o.cause === 'exodus'
  const site = o.watchIndex ?? Number(o.id.split(':')[1])
  const leaf = (x, y, type, size, seed, biome = o.biome) => {
    const { ax, ay } = p
    p.ax += round(x)
    p.ay += round(y)
    flora(p, { ...o, type, biome, size, seed: o.seed + seed })
    p.ax = ax
    p.ay = ay
  }
  function sun(radius) {
    const y = -40
    p.ink(0x161a2d, 'stone', 0, 0.28, 0.55).oval(0, y, radius + 4, radius + 4)
    if (site === 2) {
      disk(0, y, radius)
      return
    }
    const glass = site === 3,
      wood = site === 1
    const trim = glass ? crystal : wood ? blossom : shell
    const material = glass ? 'crystal' : wood ? 'bark' : 'stone'
    const angle = o.breakAngle ?? -1.2
    const pt = (a, d) => [d * cos(a), y + sin(a) * d]
    // One lost hour, three other materials. A shell, a seed and an eclipse
    // each leave room for the same break in the outer dial.
    for (let i = 0; i < 16; i++) {
      const a = angle + 0.37 + 0.345 * i,
        b = a + 0.345
      const tip = radius + (i % 4 === 1 ? 6 : 2)
      p.ink(trim[2], material, cos(a) * 0.61, sin(a) * 0.76).poly([
        pt(a, radius - 2),
        pt((a + b) / 2, tip),
        pt(b, radius - 2),
        pt(b, radius - 5),
        pt(a, radius - 5),
      ])
      p.ink(trim[4], material, -0.38, -0.6).line(...pt(a, radius - 2), ...pt(a + 0.17, tip))
      p.ink(gold[5], 'gold', -0.46, -0.61).line(...pt(a, radius), ...pt(b, radius))
      p.ink(trim[5], material, -0.28, -0.49).line(...pt(a, radius - 3), ...pt(b, radius - 3))
    }
    if (glass) {
      p.ink(crystal[4], 'glow', -0.2, -0.35, 1, 0.65).oval(0, y, 8, 8)
      p.ink(0x0d102e, 'crystal', 0.17, 0.28).oval(2, y - 2, 7, 7)
      p.ink(0xf9ffd8, 'glow', 0, 0, 1, 1).line(-4, y + 2, 2, y + 2)
      p.line(-1, y - 2, -1, y + 6)
      for (const [u, v] of [
        [4, -4],
        [4, 1],
        [-4, -4],
      ])
        p.dot(u, y + v)
    } else if (wood) {
      p.ink(0x381d36, 'bark', 0.46, 0.21).oval(0, y, 7, 9)
      p.ink(blossom[3], 'petal', -0.27, -0.43).oval(0, y + 1, 5, 7)
      p.ink(0xff9d42, 'gold', -0.16, -0.28, 1, 0.26).oval(0, y + 1, 3, 6)
      p.ink(0xffefab, 'glow', -0.27, -0.34, 1, 0.89).rect(-1, y - 3, 2, 7)
      for (const d of sides) {
        p.ink(0x824236, 'bark', 0.3 * d, 0.12).line(d * 2, y + 12, d * 8, y + 14, 3)
        p.ink(blossom[4], 'petal', -0.52, -0.45).oval(d * 9, y + 12, 3, 2)
        p.ink(blossom[5], 'petal', -0.53, -0.57).rect(d * 9 - 2, y + 10, 3, 1)
      }
    } else {
      p.ink(tide[2], 'crystal', 0, -0.31, 0.89).oval(0, y, 6, 6)
      for (let i = 1; i <= 46; i++) {
        const a = 0.21 * i,
          d = i * 0.139
        p.ink(tide[5], 'glow', cos(a) * 0.39, sin(a) * 0.5, 1, 0.59).line(
          ...pt(a, d),
          ...pt(a + 0.2, d + 0.15)
        )
      }
      p.ink(0xffffd1, 'glow', -0.41, -0.39, 1, 0.94).oval(0, y, 2, 2)
    }
  }
  function pour(x, y, h, w) {
    for (let j = 0; j < w; j++) {
      const k = r.int(1, 3)
      p.ink(tide[k], 'foam', j / w - 0.5, 0.16).rect(x + j, y, 1, h)
      p.ink(tide[k + 2], 'foam', -0.4, -0.33).rect(x + j, y, 1, r.int(2, h))
    }
    p.ink(tide[4], 'foam').oval(x + w * 0.5, y + h, w, 2)
    p.ink(tide[5], 'foam').oval(x + w * 0.5 - 1, y + h - 1, w * 0.68, 1)
  }
  if (site === 0) {
    // The sluice. An old high water stain cuts through the fluted shell.
    const h = r.int(56, 63),
      n = 13
    steps(4, 47, 3)
    chipped(-14, -h + 3, 29, h - 7, 2, 3)
    for (let i = 0; i < n; i++) {
      const a = PI + ((i + 0.5) * PI) / n,
        radius = 43 - 13 * abs(cos(a))
      const reach = radius * (fall && cos(a) * sign > 0.3 ? r.range(0.32, 0.65) : r.range(0.89, 1.04))
      const x = cos(a) * reach * 1.45,
        y = -h + 4 + sin(a) * reach
      const dx = sin(a) * 5,
        dy = -cos(a) * 5
      p.ink(shell[1], 'stone', 0.12, 0.42, 0.78).poly([
        [0, -48],
        [x - dx, y - dy],
        [x + dx, y + dy],
      ])
      p.ink(shell[i % 2 ? 3 : 4], 'stone', cos(a) * 0.78, sin(a) * 0.63).poly([
        [0, -48],
        [x - dx * 0.72, y - dy * 0.72],
        [x + dx * 0.62, y + dy * 0.62],
      ])
      const tx = x * 0.72,
        ty = -48 + (y + 48) * 0.72
      p.ink(stone[2], 'stone', cos(a) * 0.8, 0.17).line(
        tx - dx * 0.53,
        ty - dy * 0.53,
        tx + dx * 0.61,
        ty + dy * 0.61
      )
      p.ink(stone[5], 'stone', -0.48, -0.74).line(
        tx - dx * 0.53,
        ty - dy * 0.53 - 1,
        tx + dx * 0.61,
        ty + dy * 0.61 - 1
      )
      p.ink(shell[5], 'stone', -0.3, -0.65).line(x - dx * 0.83, y - dy * 0.83, x + dx * 0.62, y + dy * 0.62)
      if (i % 2 === 0) p.ink(tide[2], 'crystal', 0, -0.5).oval(x * 0.93, -48 + (y + 48) * 0.93, 2, 2)
    }
    chipped(-39, -h, 79, 9, 3, 3)
    arc(0, -48, 13, 16, 4, 13)
    for (const d of sides) {
      p.ink(stone[1], 'stone', d * 0.43, 0.12).poly([
        [d * 10, -18],
        [d * 37, -h + 4],
        [d * 14, -h + 4],
      ])
      arc(d * 20, -41, 8, 10, 4, 8)
      ivy(d * 30 - 8, -h, 14, r.int(8, 17))
      ivy(d * 24 - 4, -20, 8, 6)
    }
    if (flood)
      for (let x = -25; x < 27; x += r.int(4, 6)) {
        p.ink(tide[1], 'moss', 0, 0.4).oval(x, -h - 1, 3, 2)
        p.ink(0xffdead, 'stone', -0.4, -0.6).oval(x, -h - 2, 2, 2)
        p.ink(0xc56f59, 'stone', 0.45, 0).line(x, -h - 2, x + 1, -h)
      }
    // A hanging stone cistern narrows to the collision footprint.
    for (let j = 0; j < 4; j++) {
      const w = 12 + j * 5
      chipped(-w, -8 - j * 4, w * 2, 5, 2 + (j % 2), 2)
    }
    p.ink(tide[1], 'water').oval(0, -22, 27, 5)
    p.ink(tide[3], 'water', -0.2, -0.81).oval(0, -22, 23, 3)
    for (const d of sides) {
      const x = d * r.int(17, 21)
      chipped(x - 4, -h + 7, 9, 6, 3, 2, gold)
      if (!fall || d !== sign) pour(x - 2, -h + 13, h - 34, r.int(3, 6))
      leaf(d * 15, 1, 'fern', 0.92, d + 45)
    }
    if (flood) pour(-6, -19, 20, 10)
    else chipped(-8, -15, 17, 6, 3, 1, gold)
    sun(9)
  } else if (site === 1) {
    // The living lintel. One of the cedar doors became a raft.
    leaf(0, -12, 'tree', 0.92, 11, 'forest')
    const peak = r.int(68, 77)
    p.ink(timber[0], 'bark', 0, 0.1, 0.6).rect(-19, -55, 39, 54)
    for (const d of sides) {
      const lost = flood && sign === d
      for (let i = 0; i < 6; i++) {
        const x = d * (2 + 3 * i)
        const y = lost ? -r.int(3, 9) : -50
        p.ink(timber[r.int(2, 4)], 'bark', 0.1 * d, 0).rect(x - 1, y, 3, -y)
        p.ink(timber[1], 'bark', 0.59, 0).line(x + 1, y, x + 1, -1)
      }
      if (!lost)
        for (const y of [-28, -11]) {
          p.ink(timber[0], 'bark', 0, 0.25).rect(d * 9 - 8, y, 17, 4)
          p.ink(gold[2], 'gold', -0.27, -0.4).rect(d * 9 - 7, y, 15, 2)
          for (const k of [3, 14]) p.ink(gold[5], 'gold', -0.5, -0.4).dot(d * k, y + 1)
        }
      for (let j = 0; j < 6; j++) {
        const x = d * wear.int(3, 17),
          y = wear.int(-34, -9)
        if (!lost) p.ink(timber[wear.int(2, 4)], 'bark', 0.3, 0).line(x, y, x + 1, y + wear.int(2, 7))
      }
      chipped(d * 19 - 3, -49, 7, 43, 2, 2)
      ivy(d * 19 - 4, -17, 7, 8)
      const kick = fall && d === sign ? 12 : 0
      const eave = -49 + kick
      p.ink(timber[1], 'bark', d * 0.33, 0.15).poly([
        [0, -peak],
        [d * 35, eave],
        [0, -48],
      ])
      for (let i = 0; i < 5; i++) {
        const x = d * i * 7,
          y = -peak + (i * (peak + eave)) / 5
        const X = x + d * 8,
          Y = y + (peak + eave) / 5
        p.ink(timber[1], 'bark', 0, 0.3, 0.73).line(x, y, X, Y, 8)
        p.ink(timber[r.int(3, 4)], 'bark', d * 0.52, -0.42).line(x, y - 1, X, Y - 1, 5)
        p.ink(gold[4], 'gold', d * 0.4, -0.72).line(x, y - 4, X, Y - 4)
      }
      p.ink(timber[5], 'bark', -0.47, -0.3).line(d * 3, -peak + 10, d * 17, -52, 2)
      p.ink(timber[3], 'bark', 0.25, 0.08).line(d * 2, -peak + 12, d * 15, -52, 2)
      if (d !== sign || !fall) flag(d * 26, eave - 1, r.int(18, 25), 7)
      ivy(d * 28 - 6, eave - 6, 12, 17)
      leaf(d * 17, 1, 'fern', 0.92, 39 + d)
    }
    chipped(-20, -54, 41, 5, 3, 2)
    leaf(-sign * 12, -peak + 8, 'bush', 1.15, 29, 'forest')
    ivy(-14, -54, 19, 16)
    const bud = r.fork(901)
    for (const side of sides) {
      for (let i = 0; i < 13; i++) {
        const x = side * bud.int(6, 34)
        const y = -peak + abs(x) * 0.57 + bud.int(-7, 2)
        p.ink(blossom[1], 'leaf', 0.13, 0.17).oval(x, y, 6, 4)
        p.ink(blossom[bud.int(2, 4)], 'petal', -0.23, -0.27).oval(x - 1, y - 2, 5, 3)
        p.ink(blossom[bud.int(4, 5)], 'petal', -0.39, -0.7).line(x - 3, y - 4, x + 1, y - 5, 2)
      }
    }
    steps(4, 45, 2)
    if (gone) flag(0, -24, 17, 9)
    sun(11)
  } else if (site === 2) {
    // Copper vanes, layered like flight feathers. The shorter set marks
    // the collapsed side of the ridge. The last watch furled its standards.
    const tilt = r.signed() * 7
    steps(4, 45, 4)
    for (let j = 0; j < 7; j++) chipped(-9, -77 + j * 10, 19, 11, wear.int(2, 3), 2)
    for (let i = -1; i <= 1; i++) {
      p.ink(bronze[1], 'gold', -0.2, 0).rect(i * 3 - 1, -66, 3, 11)
      p.ink(bronze[4], 'gold', -0.4, -0.3).rect(i * 3, -66, 1, 8)
    }
    for (const d of sides) {
      chipped(d * 8 - 2, -73, 5, 62, 4, 1, gold)
      const broken = fall && d === sign
      const n = broken ? 3 : r.int(5, 7)
      for (let j = n - 1; j >= 0; j--) {
        const x = d * (r.int(39, 49) - j * 4) * (broken ? 0.6 : 1),
          y = -82 + tilt * d + j * 10 + (broken ? 33 : 0)
        const root = -51 + j * 4
        p.ink(bronze[0], 'gold', d * 0.52, 0.11, 0.75).poly([
          [d * 6, root - 6],
          [x, y - 3],
          [x - d * 4, y + 8],
          [d * 5, root + 8],
        ])
        p.ink(bronze[j % 2 ? 2 : 3], 'gold', d * 0.48, -0.4).poly([
          [d * 6, root - 5],
          [x, y - 2],
          [x - d * 5, y + 6],
          [d * 6, root + 5],
        ])
        p.ink(bronze[5], 'gold', -0.26, -0.74).line(d * 7, root - 5, x, y - 2)
        p.ink(bronze[1], 'gold', 0.5, 0.3).line(d * 10, root, x - d * 6, y + 3)
      }
      if (!broken) {
        p.ink(gold[2], 'gold', 0, -0.63).line(d * 8, -48, d * 22, -38, 3)
        if (gone) chipped(d * 22 - 6, -41, 12, 5, 3, 1, gold)
        else flag(d * 22, -38, r.int(20, 28), 10)
      }
      ivy(d * 15 - 5, -7, 9, 5)
    }
    const top = r.int(-105, -96)
    p.ink(bronze[1], 'gold', 0.42, -0.24).poly([
      [-9, -72],
      [0, top],
      [9, -72],
    ])
    p.ink(bronze[4], 'gold', -0.48, -0.55).poly([
      [-8, -72],
      [0, top],
      [1, -72],
    ])
    chipped(-11, -76, 23, 5, 3, 1, gold)
    for (const d of sides) {
      chipped(d * 10 - 4, -20, 9, 9, 3, 2)
      leaf(d * 14, -4, 'bush', 0.62, d + 34, 'ridge')
    }
    sun(13)
  } else {
    // Eight spires shelter eight tiny flames. The central bed still
    // carries the seeds left by the emigrants beneath a shattered slab.
    p.ink(crystal[0], 'stone', 0, 0.3, 0.72).poly([
      [-19, 0],
      [-33, -54],
      [0, -71],
      [33, -54],
      [19, 0],
    ])
    for (const d of sides) {
      for (let j = 3; j >= 0; j--) {
        const x = d * (8 + 8 * j),
          base = -13 - 6 * j,
          top = -r.int(90, 104) + j * 8
        const lean = d * (4 + 5 * j),
          tip = x + lean
        p.ink(crystal[1], 'crystal', 0.6, 0.16).poly([
          [x - 6, base],
          [tip - 8, top + 14],
          [tip, top],
          [tip + 7, top + 14],
          [x + 6, base],
        ])
        p.ink(crystal[3], 'crystal', -0.66, -0.24, 0.93, 0.1).poly([
          [x - 5, base],
          [tip - 7, top + 14],
          [tip, top],
          [x, base],
        ])
        p.ink(crystal[5], 'glow', -0.41, -0.72, 1, 0.52).line(tip - 7, top + 14, tip, top)
        p.ink(crystal[4], 'crystal', -0.5, -0.1, 0.84, 0.18).line(tip - 7, top + 14, x - 3, base)
        const seam = top + wear.int(10, 17)
        p.ink(crystal[4], 'crystal', -0.42, -0.45, 0.92, 0.35).poly([
          [tip - 7, top + 14],
          [tip, top],
          [tip + 1, seam],
        ])
        p.ink(crystal[2], 'crystal', 0.45, -0.41).poly([
          [tip, top],
          [tip + 7, top + 14],
          [tip + 1, seam],
        ])
        p.ink(crystal[5], 'crystal', -0.2, -0.68, 1, 0.32).line(tip - 7, top + 14, tip + 1, seam)
        p.ink(crystal[4], 'crystal', -0.34, 0.19, 0.85, 0.15).line(tip - 1, seam, x - 2, base - 4)
        const y = top + 17 + r.int(0, 4) + (fall ? j * 2 : 0)
        const tie = round(tip - (lean * (y - top - 14)) / (base - top - 14))
        const lamp = round((tie + tip) * 0.5)
        p.ink(crystal[2], 'stone', d * 0.6, 0.37).line(tie, y - 1, lamp, y + 6, 5)
        chipped(lamp - 6, y, 13, 6, 2, 2)
        p.ink(gold[3], 'gold', -0.2, -0.56).rect(lamp - 5, y + 3, 10, 2)
        p.ink(crystal[1], 'stone', 0, 0, 0.6).oval(lamp, y + 9, 4, 4)
        p.ink(gone ? 0x64ffe0 : 0xffb53d, 'glow', -0.3, -0.5, 1, 0.83).oval(lamp, y + 9, 2, 3)
        p.ink(0xfff7ba, 'glow', 0, 0, 1, 1).rect(lamp - 1, y + 8, 2, 2)
      }
      leaf(16 * d, 0, 'bush', 0.66, 80 + d, 'grotto')
    }
    steps(4, 48, 5)
    if (flood) pour(-6, -9, 11, 11)
    if (gone) for (let i = -2; i <= 2; i++) leaf(i * 4, -9 - abs(i) * 2, 'flower', 0.6, 43 + i, 'grotto')
    sun(12)
  }
}
